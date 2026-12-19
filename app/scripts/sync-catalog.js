import { newId, nowIso, setSetting, tx } from '../src/db.js';
import { loadConfig, loadEnvFiles } from '../src/config.js';
import { openDb } from '../src/db-node.js';
import { createAiraloSupplier } from '../src/integrations/supplier/airalo.js';

function ceilCents(value) {
  return Math.ceil(Number(value) * 100 - 1e-6);
}

function regionLabel(countryCode, slug, operators) {
  if (countryCode) return 'Local';
  if (slug === 'world' || slug === 'global') return 'Global';
  if ((operators || []).some((o) => ['global', 'regional'].includes(o.type))) return 'Régional';
  return 'International';
}

/**
 * Transforme les pages de GET /v2/packages en un catalogue normalisé.
 * Les prix de vente minimum (EUR) proviennent de recommended_retail_price.EUR ;
 * à défaut, conversion USD → EUR avec le taux de référence configuré.
 */
export function mapAiraloPackages(pages, { fxUsdEur = 0.92 } = {}) {
  const destinations = new Map();
  const packages = new Map();
  for (const page of pages || []) {
    for (const dest of Array.isArray(page?.data) ? page.data : []) {
      const slug = String(dest?.slug || '').trim().toLowerCase().slice(0, 80);
      const title = String(dest?.title || '').trim().slice(0, 120);
      if (!slug || !title) continue;
      if (!destinations.has(slug)) {
        destinations.set(slug, {
          slug,
          title,
          country_code: dest.country_code ? String(dest.country_code).toUpperCase().slice(0, 2) : null,
          region: regionLabel(dest.country_code, slug, dest.operators),
          packages: [],
        });
      }
      const destEntry = destinations.get(slug);
      for (const operator of Array.isArray(dest.operators) ? dest.operators : []) {
        if (operator?.plan_type && operator.plan_type !== 'data') continue;
        for (const pkg of Array.isArray(operator?.packages) ? operator.packages : []) {
          if (!pkg || !pkg.id) continue;
          if (pkg.type && pkg.type !== 'sim') continue;
          const id = String(pkg.id).trim();
          if (!id || packages.has(id)) continue;
          if (pkg.voice || pkg.text) continue;
          const validityDays = Number(pkg.day);
          const dataMb = Number(pkg.amount);
          if (!Number.isFinite(validityDays) || validityDays <= 0) continue;

          const netEur = Number(pkg.prices?.net_price?.EUR);
          const retailEur = Number(pkg.prices?.recommended_retail_price?.EUR);
          const netUsd = Number(pkg.prices?.net_price?.USD ?? pkg.net_price);
          const retailUsd = Number(pkg.prices?.recommended_retail_price?.USD ?? pkg.price);
          const costEurValue = Number.isFinite(netEur) && netEur > 0 ? netEur : (Number.isFinite(netUsd) && netUsd > 0 ? netUsd * fxUsdEur : NaN);
          const retailEurValue = Number.isFinite(retailEur) && retailEur > 0 ? retailEur : (Number.isFinite(retailUsd) && retailUsd > 0 ? retailUsd * fxUsdEur : NaN);
          if (!Number.isFinite(costEurValue) || costEurValue <= 0 || !Number.isFinite(retailEurValue) || retailEurValue <= 0) continue;

          const costCents = ceilCents(costEurValue);
          const minSaleCents = ceilCents(retailEurValue);
          const unlimited = Boolean(pkg.is_unlimited);
          const label = String(pkg.title || `${unlimited ? 'Illimité' : formatData(dataMb)} — ${validityDays} jours`).trim().slice(0, 120);
          const fairUse = pkg.is_fair_usage_policy && pkg.fair_usage_policy ? `Usage raisonnable : ${String(pkg.fair_usage_policy).slice(0, 400)}` : '';
          packages.set(id, {
            id,
            destinationSlug: slug,
            label,
            data_mb: Number.isFinite(dataMb) && dataMb > 0 ? Math.round(dataMb) : null,
            is_unlimited: unlimited ? 1 : 0,
            validity_days: Math.round(validityDays),
            supplier_retail_price_cents: Number.isFinite(retailUsd) && retailUsd > 0 ? Math.round(retailUsd * 100) : null,
            unit_cost_eur_cents: costCents,
            min_sale_price_eur_cents: minSaleCents,
            notes: fairUse,
          });
          destEntry.packages.push(id);
        }
      }
    }
  }
  return { destinations: [...destinations.values()], packages: [...packages.values()] };
}

function formatData(mb) {
  if (!Number.isFinite(mb) || mb <= 0) return 'Data';
  if (mb >= 1024) return `${Number((mb / 1024).toFixed(2))} Go`;
  return `${Math.round(mb)} Mo`;
}

export function syncAiraloCatalog(db, pages, { fxUsdEur = 0.92, dryRun = false, now = nowIso() } = {}) {
  const catalog = mapAiraloPackages(pages, { fxUsdEur });
  const stats = {
    destinations: catalog.destinations.length,
    packagesAvailable: catalog.packages.length,
    inserted: 0,
    updated: 0,
    adjustedPrices: 0,
    deactivated: 0,
    demoDeactivated: 0,
  };
  if (dryRun) return { ...stats, dryRun: true };

  tx(db, () => {
    const destinationIds = new Map();
    for (const dest of catalog.destinations) {
      const existing = db.prepare('SELECT id FROM destinations WHERE slug = ?').get(dest.slug);
      const summary = `Forfaits data eSIM pour ${dest.title}.`;
      const coverage = 'Couverture, réseaux partenaires et conditions d’usage à vérifier dans le détail de l’offre avant la vente.';
      if (existing) {
        destinationIds.set(dest.slug, existing.id);
        db.prepare(`
          UPDATE destinations SET name_fr = ?, name_en = ?, country_code = ?, region = ?, summary_fr = ?, summary_en = ?,
            coverage_note = ?, is_active = 1, is_demo = 0, updated_at = ? WHERE id = ?
        `).run(dest.title, dest.title, dest.country_code, dest.region, summary, `Travel data plans for ${dest.title}.`, coverage, now, existing.id);
      } else {
        const id = newId();
        destinationIds.set(dest.slug, id);
        db.prepare(`
          INSERT INTO destinations (id, slug, name_fr, name_en, country_code, region, summary_fr, summary_en, coverage_note, is_popular, is_active, is_demo, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 0, ?, ?)
        `).run(id, dest.slug, dest.title, dest.title, dest.country_code, dest.region, summary, `Travel data plans for ${dest.title}.`, coverage, now, now);
      }
    }

    // Le catalogue réel remplace le catalogue de démonstration.
    stats.demoDeactivated = db.prepare("UPDATE packages SET is_active = 0, updated_at = ? WHERE supplier = 'fixture' AND is_active = 1").run(now).changes;
    db.prepare('UPDATE destinations SET is_active = 0, updated_at = ? WHERE is_demo = 1 AND is_active = 1').run(now);
    db.prepare('UPDATE packages SET is_active = 0, is_demo = 0, updated_at = ? WHERE supplier = \'fixture\' AND (is_active = 1 OR is_demo = 1)').run(now);

    db.exec('CREATE TEMP TABLE IF NOT EXISTS sync_seen_airalo (id TEXT PRIMARY KEY); DELETE FROM sync_seen_airalo;');
    const insertSeen = db.prepare('INSERT OR IGNORE INTO sync_seen_airalo (id) VALUES (?)');
    for (const pkg of catalog.packages) {
      insertSeen.run(pkg.id);
      const destinationId = destinationIds.get(pkg.destinationSlug);
      if (!destinationId) continue;
      const existing = db.prepare("SELECT * FROM packages WHERE supplier = 'airalo' AND supplier_package_id = ?").get(pkg.id);
      const floor = Math.max(pkg.unit_cost_eur_cents, pkg.min_sale_price_eur_cents);
      if (existing) {
        let sale = existing.sale_price_cents;
        let adjusted = false;
        if (sale < floor) { sale = floor; adjusted = true; }
        db.prepare(`
          UPDATE packages SET destination_id = ?, sku = ?, label = ?, data_mb = ?, is_unlimited = ?, validity_days = ?,
            supplier_retail_price_cents = ?, supplier_retail_currency = 'USD', unit_cost_eur_cents = ?, min_sale_price_eur_cents = ?,
            sale_price_cents = ?, is_active = 1, is_demo = 0, notes = ?, updated_at = ?
          WHERE id = ?
        `).run(destinationId, existing.sku, pkg.label, pkg.data_mb, pkg.is_unlimited, pkg.validity_days, pkg.supplier_retail_price_cents, pkg.unit_cost_eur_cents, pkg.min_sale_price_eur_cents, sale, pkg.notes, now, existing.id);
        stats.updated += 1;
        if (adjusted) {
          stats.adjustedPrices += 1;
          db.prepare(`
            INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
            VALUES (NULL, 'system', 'package.price_adjusted_by_sync', 'package', ?, ?, ?)
          `).run(existing.id, JSON.stringify({ sku: existing.sku, from_cents: existing.sale_price_cents, to_cents: sale, floor_cents: floor }), now);
        }
      } else {
        let sku = `airalo-${pkg.id}`;
        const collision = db.prepare('SELECT id FROM packages WHERE sku = ?').get(sku);
        if (collision) sku = `airalo-${pkg.destinationSlug}-${pkg.id}`.slice(0, 120);
        db.prepare(`
          INSERT INTO packages (
            id, destination_id, supplier, supplier_package_id, sku, label, data_mb, is_unlimited, validity_days,
            supplier_retail_price_cents, supplier_retail_currency, unit_cost_eur_cents, min_sale_price_eur_cents,
            sale_price_cents, sale_currency, is_active, is_demo, notes, created_at, updated_at
          ) VALUES (?, ?, 'airalo', ?, ?, ?, ?, ?, ?, ?, 'USD', ?, ?, ?, 'EUR', 1, 0, ?, ?, ?)
        `).run(newId(), destinationId, pkg.id, sku.slice(0, 120), pkg.label, pkg.data_mb, pkg.is_unlimited, pkg.validity_days, pkg.supplier_retail_price_cents, pkg.unit_cost_eur_cents, pkg.min_sale_price_eur_cents, Math.max(floor, pkg.min_sale_price_eur_cents), pkg.notes, now, now);
        stats.inserted += 1;
      }
    }
    stats.deactivated = db.prepare(`
      UPDATE packages SET is_active = 0, updated_at = ?
      WHERE supplier = 'airalo' AND is_active = 1 AND supplier_package_id NOT IN (SELECT id FROM sync_seen_airalo)
    `).run(now).changes;
    db.exec('DROP TABLE sync_seen_airalo;');
    setSetting(db, 'catalog_source', 'airalo', 'sync');
    setSetting(db, 'catalog_updated_at', now, 'sync');
    db.prepare(`
      INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
      VALUES (NULL, 'system', 'catalog.synced', 'catalog', 'airalo', ?, ?)
    `).run(JSON.stringify(stats), now);
  });
  return stats;
}

async function fetchAllAiraloPages(config) {
  const supplier = createAiraloSupplier(config);
  const pages = [];
  let page = 1;
  let lastPage = 1;
  while (page <= lastPage && page <= 100) {
    const payload = await supplier.fetchPackagesPage({ page, limit: 200 });
    pages.push(payload);
    const metaLast = Number(payload?.meta?.last_page);
    if (Number.isFinite(metaLast) && metaLast > 0) lastPage = metaLast;
    else if (!Array.isArray(payload?.data) || payload.data.length === 0) break;
    page += 1;
  }
  return pages;
}

async function main() {
  loadEnvFiles();
  const config = loadConfig();
  if (!config.airaloClientId || !config.airaloClientSecret) {
    console.error('Synchronisation Airalo impossible : AIRALO_CLIENT_ID et AIRALO_CLIENT_SECRET manquants.');
    process.exit(1);
  }
  const db = openDb(config.databasePath);
  try {
    const fxMicros = Number(db.prepare("SELECT value FROM settings WHERE key = 'fx_usd_eur_micros'").get()?.value || 920000);
    const pages = await fetchAllAiraloPages(config);
    const stats = syncAiraloCatalog(db, pages, { fxUsdEur: fxMicros / 1_000_000, dryRun: process.argv.includes('--dry-run') });
    console.log(JSON.stringify({ event: 'catalog.sync.done', supplier: 'airalo', ...stats }));
  } catch (error) {
    console.error(JSON.stringify({ event: 'catalog.sync.failed', supplier: 'airalo', code: error?.code || 'SYNC_FAILED' }));
    process.exitCode = 1;
  } finally {
    db.close();
  }
}

const isMain = process.argv[1] && new URL(`file://${process.argv[1]}`).href === import.meta.url;
if (isMain) {
  main();
}
