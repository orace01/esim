import { newId, nowIso, openDb, tx, getSetting, setSetting } from '../src/db.js';
import { loadConfig, loadEnvFiles, validateRuntimeConfig } from '../src/config.js';
import { DEMO_DESTINATIONS } from './demo-countries.js';

export { DEMO_DESTINATIONS };

export const DEMO_PACKAGE_BLUEPRINTS = [
  { key: '1go-7j', data_mb: 1024, is_unlimited: 0, validity_days: 7, sale_cents: 490, cost_cents: 210, retail_usd_cents: 400 },
  { key: '3go-15j', data_mb: 3072, is_unlimited: 0, validity_days: 15, sale_cents: 990, cost_cents: 460, retail_usd_cents: 850 },
  { key: '10go-30j', data_mb: 10240, is_unlimited: 0, validity_days: 30, sale_cents: 2190, cost_cents: 1080, retail_usd_cents: 1850 },
  { key: '20go-30j', data_mb: 20480, is_unlimited: 0, validity_days: 30, sale_cents: 3490, cost_cents: 1760, retail_usd_cents: 3000 },
];

function formatDataLabel(data_mb) {
  return data_mb >= 1024 ? `${data_mb / 1024} Go` : `${data_mb} Mo`;
}

export function seedDemo(db) {
  const now = nowIso();
  const fx = Number(getSetting(db, 'fx_usd_eur_micros', '920000')) / 1_000_000;
  const destinationIds = {};
  tx(db, () => {
    DEMO_DESTINATIONS.forEach((dest, index) => {
      const existing = db.prepare('SELECT id FROM destinations WHERE slug = ?').get(dest.slug);
      if (existing) {
        destinationIds[dest.slug] = existing.id;
        return;
      }
      const id = newId();
      destinationIds[dest.slug] = id;
      db.prepare(`
        INSERT INTO destinations (id, slug, name_fr, name_en, country_code, region, summary_fr, summary_en, coverage_note, is_popular, is_active, is_demo, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)
      `).run(
        id, dest.slug, dest.name_fr, dest.name_en, dest.country_code, dest.region, dest.summary_fr,
        `Travel data plan for ${dest.name_en}.`, 'Couverture et réseaux locaux indicatifs — à vérifier avec le fournisseur avant la mise en vente réelle.',
        dest.popular, now, now,
      );
      const factor = index < 12 ? 1 + index * 0.02 : 1 + ((index - 12) % 12) * 0.02;
      for (const bp of DEMO_PACKAGE_BLUEPRINTS) {
        const minSale = Math.round(bp.retail_usd_cents * fx);
        const sale = Math.max(Math.round(bp.sale_cents * factor), minSale + 30);
        const cost = Math.round(bp.cost_cents * factor);
        const sku = `demo-${dest.slug}-${bp.key}`;
        const label = `${formatDataLabel(bp.data_mb)} — ${bp.validity_days} jours`;
        db.prepare(`
          INSERT INTO packages (
            id, destination_id, supplier, supplier_package_id, sku, label, data_mb, is_unlimited, validity_days,
            supplier_retail_price_cents, supplier_retail_currency, unit_cost_eur_cents, min_sale_price_eur_cents,
            sale_price_cents, sale_currency, is_active, is_demo, notes, created_at, updated_at
          ) VALUES (?, ?, 'fixture', ?, ?, ?, ?, ?, ?, ?, 'USD', ?, ?, ?, 'EUR', 1, 1, ?, ?, ?)
        `).run(
          newId(), id, `demo-${dest.slug}-${bp.key}`, sku, label, bp.data_mb, bp.is_unlimited, bp.validity_days,
          bp.retail_usd_cents, cost, minSale, sale, 'Offre de démonstration : prix et coûts synthétiques, aucun forfait réel.', now, now,
        );
      }
    });
    setSetting(db, 'catalog_source', 'demo', 'seed');
    setSetting(db, 'fx_usd_eur_micros', '920000', 'seed');
    setSetting(db, 'catalog_updated_at', now, 'seed');
  });
  return { destinations: Object.keys(destinationIds).length };
}

const isMain = import.meta.url === new URL(`file://${process.argv[1]}`).href && !process.env.VERCEL;
if (isMain) {
  loadEnvFiles();
  const config = loadConfig();
  if (config.production) {
    console.error('Refus : le catalogue de démonstration ne doit pas être chargé en production.');
    process.exit(1);
  }
  const errors = validateRuntimeConfig(config);
  if (errors.length && !errors.every((e) => e.includes('Airalo') || e.includes('Stripe'))) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  const db = openDb(config.databasePath);
  const result = seedDemo(db);
  console.log(JSON.stringify({ event: 'seed.demo.done', ...result }));
  db.close();
}
