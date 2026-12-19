import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db-node.js';
import { seedDemo } from '../scripts/seed-demo.js';
import { mapAiraloPackages, syncAiraloCatalog } from '../scripts/sync-catalog.js';
import { computeEchoRoamSalePriceCents, mapEchoRoamPackages, syncEchoRoamCatalog } from '../scripts/sync-echoroam.js';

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

const sampleEchoRoamPlans = [
  {
    packageCode: 'PT_1_7', slug: 'PT_1_7', name: 'Portugal 1GB 7Days',
    price: 12000, priceUsd: 1.2, retailPrice: 20000, currencyCode: 'USD',
    volume: 1073741824, duration: 7, durationUnit: 'DAY', dataType: 1,
    location: 'Portugal', locationCode: 'PT', speed: '4G/5G', breakoutIp: 'Lisbonne (Local)',
    supportTopUpType: 2, supportTopUpDesc: 'Data Reloadable for same area within validity', topupSupported: true,
    locationNetworkList: [{
      locationName: 'Portugal', locationCode: 'PT',
      operatorList: [{ operatorName: 'MEO Portugal', networkType: '5G' }, { operatorName: 'Vodafone Portugal', networkType: '4G' }],
    }],
  },
  {
    packageCode: 'PT_1_Daily', slug: 'PT_1_Daily', name: 'Portugal 1GB/Day 7Days',
    price: 3000, priceUsd: 0.3, currencyCode: 'USD',
    volume: 1073741824, duration: 7, durationUnit: 'DAY', dataType: 2,
    location: 'Portugal', locationCode: 'PT', speed: '4G/5G', topupSupported: false, supportTopUpType: 1,
    locationNetworkList: [{ locationName: 'Portugal', locationCode: 'PT', operatorList: [{ operatorName: 'MEO Portugal', networkType: '5G' }] }],
  },
  {
    packageCode: 'EU_3_7', slug: 'EU_3_7', name: 'Europe 3GB 7Days',
    price: 25000, priceUsd: 2.5, currencyCode: 'USD',
    volume: 3221225472, duration: 7, durationUnit: 'DAY', dataType: 1,
    location: 'Europe', locationCode: 'EU', speed: '4G/5G', topupSupported: true,
    supportTopUpType: 2, supportTopUpDesc: 'Data Reloadable for same area within validity',
    locationNetworkList: [
      { locationName: 'France', locationCode: 'FR', operatorList: [{ operatorName: 'Orange', networkType: '5G' }] },
      { locationName: 'Portugal', locationCode: 'PT', operatorList: [{ operatorName: 'MEO Portugal', networkType: '5G' }] },
      { locationName: 'Spain', locationCode: 'ES', operatorList: [{ operatorName: 'Movistar', networkType: '4G' }] },
    ],
  },
  {
    packageCode: 'GLOBAL_10_30', slug: 'GLOBAL_10_30', name: 'Global 10GB 30Days',
    price: 200000, priceUsd: 20, currencyCode: 'USD',
    volume: 10737418240, duration: 30, durationUnit: 'DAY', dataType: 1,
    location: 'Global', locationCode: 'GLOBAL', speed: '4G/5G', topupSupported: false, supportTopUpType: 1,
    locationNetworkList: [
      { locationName: 'France', locationCode: 'FR', operatorList: [] },
      { locationName: 'United States', locationCode: 'US', operatorList: [] },
    ],
  },
  {
    packageCode: 'PT_SANS_PRIX', name: 'Sans prix', price: 0, priceUsd: 0, currencyCode: 'USD',
    volume: 1073741824, duration: 7, durationUnit: 'DAY', dataType: 1, location: 'Portugal', locationCode: 'PT',
  },
  {
    packageCode: 'PT_SANS_VOLUME', name: 'Sans volume', price: 10000, priceUsd: 1, currencyCode: 'USD',
    volume: 0, duration: 7, durationUnit: 'DAY', dataType: 1, location: 'Portugal', locationCode: 'PT',
  },
];

test('mapping EchoRoam : pays, régions, journalier et prix 1/10000 USD', () => {
  const catalog = mapEchoRoamPackages(sampleEchoRoamPlans, { fxUsdEur: 0.9 });
  assert.equal(catalog.destinations.length, 3);
  const portugal = catalog.destinations.find((d) => d.country_code === 'PT');
  assert.equal(portugal.slug, 'portugal');
  assert.equal(portugal.region, 'Europe');
  assert.deepEqual(portugal.packages, ['PT_1_7', 'PT_1_Daily']);
  const europe = catalog.destinations.find((d) => d.slug === 'europe');
  assert.equal(europe.country_code, null);
  assert.equal(europe.region, 'Europe');
  assert.match(europe.coverage_note, /France, Portugal, Spain/);
  const global = catalog.destinations.find((d) => d.slug === 'global');
  assert.equal(global.region, 'International');

  assert.equal(catalog.packages.length, 4);
  const pt = catalog.packages.find((p) => p.id === 'PT_1_7');
  assert.equal(pt.unit_cost_eur_cents, 108);
  assert.equal(pt.min_sale_price_eur_cents, 180);
  assert.equal(pt.supplier_retail_price_cents, 200);
  assert.equal(pt.suggested_sale_price_cents, 490);
  assert.equal(pt.data_mb, 1024);
  assert.equal(pt.validity_days, 7);
  assert.equal(pt.is_unlimited, 0);
  assert.equal(pt.label, '1 Go — 7 jours');
  assert.match(pt.notes, /Vodafone Portugal/);
  assert.match(pt.notes, /Recharge/);

  const daily = catalog.packages.find((p) => p.id === 'PT_1_Daily');
  assert.equal(daily.label, '1 Go / jour — 7 jours');
  assert.equal(daily.data_type, 2);
  assert.equal(daily.supplier_retail_price_cents, 210);
  assert.equal(daily.unit_cost_eur_cents, 189);
  assert.equal(daily.suggested_sale_price_cents, 490);
  assert.match(daily.notes, /forfait journalier/);

  assert.ok(!catalog.packages.some((p) => p.id === 'PT_SANS_PRIX' || p.id === 'PT_SANS_VOLUME'));

  // Règle dynamique : petit forfait ×2,3/+3 €, moyen ×1,6, gros ×1,45,
  // toujours arrondi en ,90 € et jamais sous le plancher fournisseur.
  assert.equal(computeEchoRoamSalePriceCents({ unitCostEurCents: 150, minSaleEurCents: 150, dataMb: 1024 }), 490);
  assert.equal(computeEchoRoamSalePriceCents({ unitCostEurCents: 890, minSaleEurCents: 890, dataMb: 10240 }), 1490);
  assert.equal(computeEchoRoamSalePriceCents({ unitCostEurCents: 1600, minSaleEurCents: 1600, dataMb: 51200 }), 2390);
  assert.ok(computeEchoRoamSalePriceCents({ unitCostEurCents: 100, minSaleEurCents: 500, dataMb: 1024 }) >= 500);
});

test('synchronisation catalogue EchoRoam : remplace la démo et les autres fournisseurs, respecte le plancher', () => {
  const db = openDb(':memory:');
  try {
    seedDemo(db);
    const demoCount = db.prepare("SELECT COUNT(*) AS n FROM packages WHERE supplier = 'fixture' AND is_active = 1").get().n;
    assert.ok(demoCount > 0);
    // Une ancienne offre Yesim encore active doit être désactivée par la bascule.
    db.prepare("UPDATE packages SET supplier = 'yesim' WHERE sku = 'demo-portugal-1go-7j'").run();

    const first = syncEchoRoamCatalog(db, sampleEchoRoamPlans, { fxUsdEur: 0.9 });
    assert.equal(first.destinations, 3);
    assert.equal(first.inserted, 4);
    assert.equal(first.demoDeactivated, demoCount - 1);
    assert.equal(first.replacedDeactivated, 1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM packages WHERE supplier = 'fixture' AND is_active = 1").get().n, 0);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM packages WHERE supplier = 'yesim' AND is_active = 1").get().n, 0);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM destinations WHERE is_demo = 1 AND is_active = 1").get().n, 0);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM packages WHERE supplier = 'echoroam' AND is_active = 1").get().n, 4);
    assert.equal(db.prepare("SELECT value FROM settings WHERE key = 'catalog_source'").get().value, 'echoroam');

    const portugal = db.prepare("SELECT * FROM destinations WHERE UPPER(country_code) = 'PT'").get();
    assert.equal(portugal.slug, 'portugal');
    assert.equal(portugal.name_fr, 'Portugal');
    assert.equal(portugal.is_demo, 0);
    assert.equal(portugal.is_active, 1);
    const europe = db.prepare("SELECT * FROM destinations WHERE slug = 'europe'").get();
    assert.equal(europe.name_fr, 'Europe');
    assert.equal(europe.region, 'Europe');

    const inserted = db.prepare("SELECT * FROM packages WHERE supplier_package_id = 'PT_1_7'").get();
    assert.equal(inserted.supplier, 'echoroam');
    assert.equal(inserted.destination_id, portugal.id);
    assert.equal(inserted.sale_price_cents, 490);
    assert.equal(inserted.is_demo, 0);
    assert.equal(inserted.supplier_retail_currency, 'USD');

    // Prix de vente sous le prix conseillé → remonté et audité à la synchro suivante.
    db.prepare('UPDATE packages SET sale_price_cents = 200 WHERE id = ?').run(inserted.id);
    const second = syncEchoRoamCatalog(db, sampleEchoRoamPlans, { fxUsdEur: 0.9 });
    assert.equal(second.updated, 4);
    assert.equal(second.adjustedPrices, 1);
    assert.equal(db.prepare('SELECT sale_price_cents FROM packages WHERE id = ?').get(inserted.id).sale_price_cents, 490);
    assert.ok(db.prepare("SELECT 1 FROM audit_logs WHERE action = 'package.price_adjusted_by_sync' AND entity_id = ?").get(inserted.id));

    // Un prix fixé manuellement au-dessus du conseillé n'est pas abaissé.
    db.prepare('UPDATE packages SET sale_price_cents = 990 WHERE id = ?').run(inserted.id);
    syncEchoRoamCatalog(db, sampleEchoRoamPlans, { fxUsdEur: 0.9 });
    assert.equal(db.prepare('SELECT sale_price_cents FROM packages WHERE id = ?').get(inserted.id).sale_price_cents, 990);

    // Forfait retiré du flux EchoRoam → désactivé, jamais supprimé.
    const third = syncEchoRoamCatalog(db, sampleEchoRoamPlans.filter((p) => p.packageCode !== 'EU_3_7'), { fxUsdEur: 0.9 });
    assert.equal(third.deactivated, 1);
    assert.equal(db.prepare("SELECT is_active FROM packages WHERE supplier_package_id = 'EU_3_7'").get().is_active, 0);

    // Dry-run : aucune écriture.
    const before = db.prepare("SELECT SUM(updated_at) AS x, COUNT(*) AS n FROM packages").get();
    const dry = syncEchoRoamCatalog(db, sampleEchoRoamPlans, { dryRun: true, now: '2099-01-01T00:00:00.000Z' });
    assert.equal(dry.dryRun, true);
    assert.equal(dry.packagesAvailable, 4);
    const after = db.prepare("SELECT SUM(updated_at) AS x, COUNT(*) AS n FROM packages").get();
    assert.deepEqual(after, before);
  } finally {
    db.close();
  }
});
