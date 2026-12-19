import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { seedDemo } from '../scripts/seed-demo.js';
import { mapAiraloPackages, syncAiraloCatalog } from '../scripts/sync-catalog.js';
import { mapYesimPackages, syncYesimCatalog } from '../scripts/sync-yesim.js';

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

const sampleYesimPlans = [
  {
    id: 'plan-pt-1go', name: 'Portugal 1GB_20250318', days: '7', data: '1',
    countries_included: 'Portugal', countryIso2: 'PT', iso3: 'PRT',
    operators: 'MEO Portugal,Vodafone Portugal', apn: 'plus', plan_type: 'country',
    price: '1.20', retail_price: '2.00', currency: 'EUR', data_unit: 'GB',
  },
  {
    id: 'plan-pt-unlim', name: 'Portugal 7 days unlim', days: '7', data: 'Unlimited',
    countries_included: 'Portugal', countryIso2: 'PT', iso3: 'PRT',
    operators: 'MEO Portugal', apn: 'plus', plan_type: 'country',
    price: '8.50', retail_price: '10.00', currency: 'EUR', data_unit: 'GB',
  },
  {
    id: 'plan-eu-3go', name: 'Europe 3GB_20250318', days: '7', data: '3',
    countries_included: 'France,Portugal,Spain', countryIso2: 'FR,PT,ES',
    operators: 'Orange France,Vodafone Portugal', apn: 'plus', plan_type: 'region',
    image: 'https://cdn.yesim.app/flags/region/EUROPE.png',
    price: '2.50', retail_price: '3.50', currency: 'EUR', data_unit: 'GB',
  },
  {
    id: 'plan-eu-unlim', name: 'Europe 7 days unlim', days: '7', data: 'Unlimited',
    countries_included: 'France,Portugal,Spain', plan_type: 'region',
    image: 'https://cdn.yesim.app/flags/region/EUROPE.png',
    price: '8.00', retail_price: '9.00', currency: 'EUR', data_unit: 'GB',
  },
  {
    id: 'plan-global-usd', name: 'Global Package 10GB', days: '30', data: '10',
    countries_included: 'France,United States', plan_type: 'region',
    image: 'https://cdn.yesim.app/flags/region/GLOBAL.png',
    price: '20.00', retail_price: '22.00', currency: 'USD', data_unit: 'GB',
  },
  {
    id: 'plan-sans-prix', name: 'Sans prix', days: '7', data: '1',
    countries_included: 'Portugal', countryIso2: 'PT', plan_type: 'country',
    price: '0', retail_price: '0', currency: 'EUR', data_unit: 'GB',
  },
  {
    id: 'plan-data-invalide', name: 'Data invalide', days: '7', data: 'abc',
    countries_included: 'Portugal', countryIso2: 'PT', plan_type: 'country',
    price: '2', retail_price: '3', currency: 'EUR', data_unit: 'GB',
  },
];

test('mapping Yesim : pays, régions, illimité et conversion USD→EUR', () => {
  const catalog = mapYesimPackages(sampleYesimPlans, { fxUsdEur: 0.9 });
  assert.equal(catalog.destinations.length, 3);
  const portugal = catalog.destinations.find((d) => d.country_code === 'PT');
  assert.equal(portugal.slug, 'portugal');
  assert.equal(portugal.region, 'International');
  assert.deepEqual(portugal.packages, ['plan-pt-1go', 'plan-pt-unlim']);
  const europe = catalog.destinations.find((d) => d.slug === 'europe');
  assert.equal(europe.region, 'Europe');
  assert.equal(europe.title, 'Europe');
  assert.match(europe.coverage_note, /France,Portugal,Spain/);
  const global = catalog.destinations.find((d) => d.slug === 'global');
  assert.equal(global.region, 'International');

  assert.equal(catalog.packages.length, 5);
  const pt = catalog.packages.find((p) => p.id === 'plan-pt-1go');
  assert.equal(pt.unit_cost_eur_cents, 120);
  assert.equal(pt.min_sale_price_eur_cents, 200);
  assert.equal(pt.data_mb, 1024);
  assert.equal(pt.validity_days, 7);
  assert.equal(pt.is_unlimited, 0);
  assert.equal(pt.label, '1 Go — 7 jours');
  assert.match(pt.notes, /APN : plus/);
  assert.match(pt.notes, /Vodafone Portugal/);

  const oneDay = mapYesimPackages([{ ...sampleYesimPlans[0], id: 'plan-pt-1jour', days: '1' }]).packages[0];
  assert.equal(oneDay.label, '1 Go — 1 jour');
  const unlim = catalog.packages.find((p) => p.id === 'plan-pt-unlim');
  assert.equal(unlim.is_unlimited, 1);
  assert.equal(unlim.data_mb, null);
  assert.equal(unlim.label, 'Illimité — 7 jours');

  const usd = catalog.packages.find((p) => p.id === 'plan-global-usd');
  assert.equal(usd.unit_cost_eur_cents, 1800);
  assert.equal(usd.min_sale_price_eur_cents, 1980);
  assert.equal(usd.supplier_retail_currency, 'USD');
  assert.ok(!catalog.packages.some((p) => p.id === 'plan-sans-prix' || p.id === 'plan-data-invalide'));
});

test('synchronisation catalogue Yesim : remplace la démo, mappe les destinations et respecte le plancher', () => {
  const db = openDb(':memory:');
  try {
    seedDemo(db);
    const demoCount = db.prepare("SELECT COUNT(*) AS n FROM packages WHERE supplier = 'fixture' AND is_active = 1").get().n;
    assert.ok(demoCount > 0);

    const first = syncYesimCatalog(db, sampleYesimPlans, { fxUsdEur: 0.9 });
    assert.equal(first.destinations, 3);
    assert.equal(first.inserted, 5);
    assert.equal(first.demoDeactivated, demoCount);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM packages WHERE supplier = 'fixture' AND is_active = 1").get().n, 0);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM destinations WHERE is_demo = 1 AND is_active = 1").get().n, 0);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM packages WHERE supplier = 'yesim' AND is_active = 1").get().n, 5);
    assert.equal(db.prepare("SELECT value FROM settings WHERE key = 'catalog_source'").get().value, 'yesim');

    const portugal = db.prepare("SELECT * FROM destinations WHERE UPPER(country_code) = 'PT'").get();
    assert.equal(portugal.slug, 'portugal');
    assert.equal(portugal.name_fr, 'Portugal');
    assert.equal(portugal.is_demo, 0);
    assert.equal(portugal.is_active, 1);
    const europe = db.prepare("SELECT * FROM destinations WHERE slug = 'europe'").get();
    assert.equal(europe.name_fr, 'Europe');
    assert.equal(europe.region, 'Europe');

    const inserted = db.prepare("SELECT * FROM packages WHERE supplier_package_id = 'plan-pt-1go'").get();
    assert.equal(inserted.supplier, 'yesim');
    assert.equal(inserted.destination_id, portugal.id);
    assert.equal(inserted.sale_price_cents, Math.max(inserted.unit_cost_eur_cents, inserted.min_sale_price_eur_cents));
    assert.equal(inserted.is_demo, 0);
    assert.equal(inserted.supplier_retail_currency, 'EUR');

    // Prix de vente sous le plancher → remonté et audité à la synchro suivante.
    db.prepare('UPDATE packages SET sale_price_cents = 1 WHERE id = ?').run(inserted.id);
    const second = syncYesimCatalog(db, sampleYesimPlans, { fxUsdEur: 0.9 });
    assert.equal(second.updated, 5);
    assert.equal(second.adjustedPrices, 1);
    assert.equal(db.prepare('SELECT sale_price_cents FROM packages WHERE id = ?').get(inserted.id).sale_price_cents, 200);
    assert.ok(db.prepare("SELECT 1 FROM audit_logs WHERE action = 'package.price_adjusted_by_sync' AND entity_id = ?").get(inserted.id));

    // Forfait retiré du flux Yesim → désactivé, jamais supprimé.
    const third = syncYesimCatalog(db, sampleYesimPlans.filter((p) => p.id !== 'plan-eu-unlim'), { fxUsdEur: 0.9 });
    assert.equal(third.deactivated, 1);
    assert.equal(db.prepare("SELECT is_active FROM packages WHERE supplier_package_id = 'plan-eu-unlim'").get().is_active, 0);

    // Dry-run : aucune écriture.
    const before = db.prepare("SELECT SUM(updated_at) AS x, COUNT(*) AS n FROM packages").get();
    const dry = syncYesimCatalog(db, sampleYesimPlans, { dryRun: true, now: '2099-01-01T00:00:00.000Z' });
    assert.equal(dry.dryRun, true);
    assert.equal(dry.packagesAvailable, 5);
    const after = db.prepare("SELECT SUM(updated_at) AS x, COUNT(*) AS n FROM packages").get();
    assert.deepEqual(after, before);
  } finally {
    db.close();
  }
});
