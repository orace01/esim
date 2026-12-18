import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { seedDemo } from '../scripts/seed-demo.js';
import { mapAiraloPackages, syncAiraloCatalog } from '../scripts/sync-catalog.js';

const samplePages = [
  {
    meta: { last_page: 1, current_page: 1 },
    data: [
      {
        slug: 'portugal', country_code: 'PT', title: 'Portugal',
        operators: [
          {
            id: 1, title: 'Opérateur local', type: 'local', plan_type: 'data',
            packages: [
              {
                id: 'pt-1go-7j', type: 'sim', price: 5.0, net_price: 2.5, amount: 1024, day: 7,
                is_unlimited: false, title: '1 Go — 7 jours', data: '1 GB', voice: null, text: null,
                prices: {
                  net_price: { USD: 2.5, EUR: 2.3 },
                  recommended_retail_price: { USD: 5.0, EUR: 4.6 },
                },
                is_fair_usage_policy: false, fair_usage_policy: null,
              },
              {
                id: 'pt-voice', type: 'sim', price: 9, net_price: 5, amount: 1024, day: 7,
                is_unlimited: false, title: 'Voix', data: '1 GB', voice: 60, text: null,
                prices: { net_price: { USD: 5, EUR: 4.6 }, recommended_retail_price: { USD: 9, EUR: 8.3 } },
                is_fair_usage_policy: false, fair_usage_policy: null,
              },
              {
                id: 'pt-no-price', type: 'sim', price: 0, amount: 1024, day: 7,
                is_unlimited: false, title: 'Sans prix', data: '1 GB', voice: null, text: null,
                prices: {}, is_fair_usage_policy: false, fair_usage_policy: null,
              },
            ],
          },
        ],
      },
      {
        slug: 'europe', country_code: '', title: 'Europe',
        operators: [
          {
            id: 2, title: 'Régional', type: 'regional', plan_type: 'data',
            packages: [
              {
                id: 'eu-3go-15j', type: 'sim', price: 11, net_price: 5.5, amount: 3072, day: 15,
                is_unlimited: false, title: '3 Go — 15 jours', data: '3 GB', voice: null, text: null,
                prices: {
                  net_price: { USD: 5.5 },
                  recommended_retail_price: { USD: 11 },
                },
                is_fair_usage_policy: true, fair_usage_policy: 'Débit réduit après 3 Go.',
              },
            ],
          },
        ],
      },
    ],
  },
];

test('mapping Airalo : filtre data-only, prix EUR et repli USD→EUR', () => {
  const catalog = mapAiraloPackages(samplePages, { fxUsdEur: 0.9 });
  assert.equal(catalog.destinations.length, 2);
  const europe = catalog.destinations.find((d) => d.slug === 'europe');
  assert.equal(europe.country_code, null);
  assert.equal(europe.region, 'Régional');
  assert.deepEqual(europe.packages, ['eu-3go-15j']);

  assert.equal(catalog.packages.length, 2);
  const pt = catalog.packages.find((p) => p.id === 'pt-1go-7j');
  assert.equal(pt.unit_cost_eur_cents, 230);
  assert.equal(pt.min_sale_price_eur_cents, 460);
  assert.equal(pt.destinationSlug, 'portugal');
  assert.equal(pt.is_unlimited, 0);
  assert.equal(pt.validity_days, 7);
  assert.equal(pt.data_mb, 1024);

  const eu = catalog.packages.find((p) => p.id === 'eu-3go-15j');
  assert.equal(eu.unit_cost_eur_cents, 495);
  assert.equal(eu.min_sale_price_eur_cents, 990);
  assert.match(eu.notes, /Usage raisonnable/);
  assert.ok(!catalog.packages.some((p) => p.id === 'pt-voice'));
  assert.ok(!catalog.packages.some((p) => p.id === 'pt-no-price'));
});

test('synchronisation catalogue Airalo : remplace le catalogue démo et respecte le prix plancher', () => {
  const db = openDb(':memory:');
  try {
    seedDemo(db);
    const demoCount = db.prepare("SELECT COUNT(*) AS n FROM packages WHERE supplier = 'fixture'").get().n;
    assert.ok(demoCount > 0);

    const first = syncAiraloCatalog(db, samplePages);
    assert.equal(first.destinations, 2);
    assert.equal(first.inserted, 2);
    assert.equal(first.demoDeactivated, demoCount);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM packages WHERE supplier = 'fixture' AND is_active = 1").get().n, 0);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM packages WHERE supplier = 'airalo' AND is_active = 1").get().n, 2);
    assert.equal(db.prepare("SELECT value FROM settings WHERE key = 'catalog_source'").get().value, 'airalo');

    const inserted = db.prepare("SELECT * FROM packages WHERE supplier_package_id = 'pt-1go-7j'").get();
    assert.equal(inserted.sale_price_cents, Math.max(inserted.unit_cost_eur_cents, inserted.min_sale_price_eur_cents));
    assert.equal(inserted.is_demo, 0);
    assert.equal(inserted.supplier_retail_currency, 'USD');

    // Un prix de vente sous le plancher est remonté et audité à la synchro suivante.
    db.prepare('UPDATE packages SET sale_price_cents = 1 WHERE id = ?').run(inserted.id);
    const second = syncAiraloCatalog(db, samplePages);
    assert.equal(second.updated, 2);
    assert.equal(second.adjustedPrices, 1);
    const adjusted = db.prepare('SELECT sale_price_cents FROM packages WHERE id = ?').get(inserted.id);
    assert.equal(adjusted.sale_price_cents, 460);
    assert.ok(db.prepare("SELECT 1 FROM audit_logs WHERE action = 'package.price_adjusted_by_sync' AND entity_id = ?").get(inserted.id));

    // Forfait disparu de la réponse → désactivé, jamais supprimé.
    const reducedPages = [{ data: [{ ...samplePages[0].data[0], operators: [{ ...samplePages[0].data[0].operators[0], packages: [samplePages[0].data[0].operators[0].packages[0]] }] }] }];
    const third = syncAiraloCatalog(db, reducedPages);
    assert.equal(third.deactivated, 1);
    const euPkg = db.prepare("SELECT is_active FROM packages WHERE supplier_package_id = 'eu-3go-15j'").get();
    assert.equal(euPkg.is_active, 0);

    // Dry-run : aucune écriture.
    const dry = syncAiraloCatalog(db, samplePages, { dryRun: true });
    assert.equal(dry.dryRun, true);
    assert.equal(dry.packagesAvailable, 2);
  } finally {
    db.close();
  }
});
