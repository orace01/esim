import { newId, nowIso, openDb, setSetting, tx } from '../src/db.js';
import { loadConfig, loadEnvFiles } from '../src/config.js';
import { createYesimSupplier } from '../src/integrations/supplier/yesim.js';

const YESIM_REGION_DESTINATIONS = {
  EUROPE: { slug: 'europe', title: 'Europe', region: 'Europe' },
  ASIA: { slug: 'asie', title: 'Asie', region: 'Asie' },
  NORTH: { slug: 'amerique-du-nord', title: 'Amérique du Nord', region: 'Amérique du Nord' },
  CIS: { slug: 'cei', title: 'CEI', region: 'International' },
  BALKANS: { slug: 'balkans', title: 'Balkans', region: 'Europe' },
  MIDDLE: { slug: 'moyen-orient', title: 'Moyen-Orient', region: 'Moyen-Orient' },
  SEA: { slug: 'asie-du-sud-est', title: 'Asie du Sud-Est', region: 'Asie' },
  LATAM: { slug: 'amerique-latine', title: 'Amérique latine', region: 'Amérique latine' },
  LATIN: { slug: 'amerique-latine', title: 'Amérique latine', region: 'Amérique latine' },
  GLOBAL: { slug: 'global', title: 'Global', region: 'International' },
};

function ceilCents(value) {
  return Math.ceil(Number(value) * 100 - 1e-6);
}

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function formatData(mb) {
  if (mb >= 1024) {
    const gb = mb / 1024;
    return `${Number.isInteger(gb) ? gb : Number(gb.toFixed(2))} Go`;
  }
  return `${Math.round(mb)} Mo`;
}

function daysLabel(days) {
  return `${days} ${days === 1 ? 'jour' : 'jours'}`;
}

function yesimRegionDestination(plan) {
  const imageKeyMatch = String(plan.image || '').match(/\/region\/([^/.]+)\./i);
  const imageKey = imageKeyMatch ? decodeURIComponent(imageKeyMatch[1]).toUpperCase() : null;
  if (imageKey && YESIM_REGION_DESTINATIONS[imageKey]) {
    return { key: imageKey, ...YESIM_REGION_DESTINATIONS[imageKey] };
  }
  const rawName = String(plan.name || '').trim();
  const title = rawName
    .replace(/\s+\d[\d.,]*\s*(?:GB|MB).*$/i, '')
    .replace(/\s+\d+\s+days?\b.*$/i, '')
    .trim() || (imageKey ? imageKey.replace(/[_-]+/g, ' ') : 'International');
  const slug = `region-${slugify(title || imageKey || 'international')}`;
  return { key: imageKey || slug, slug, title, region: 'International' };
}

/**
 * Transforme la réponse de GET /plans en catalogue normalisé.
 * Les forfaits « Unlimited » sont marqués illimités ; les prix sont en EUR
 * (repli de conversion USD → EUR avec le taux de référence configuré).
 */
export function mapYesimPackages(plans, { fxUsdEur = 0.92 } = {}) {
  const destinations = new Map();
  const packages = [];
  const seenPackageIds = new Set();
  const usedSlugs = new Set();

  for (const plan of Array.isArray(plans) ? plans : []) {
    if (!plan || typeof plan !== 'object') continue;
    const id = String(plan.id || '').trim();
    if (!id || seenPackageIds.has(id)) continue;
    const planType = String(plan.plan_type || 'country').trim().toLowerCase();
    if (planType !== 'country' && planType !== 'region') continue;

    let dataMb = null;
    let unlimited = false;
    const rawData = String(plan.data ?? '').trim();
    if (/unlimit|illimit/i.test(rawData)) {
      unlimited = true;
    } else {
      const value = Number(rawData.replace(',', '.'));
      const unit = String(plan.data_unit || 'GB').trim().toUpperCase();
      if (!Number.isFinite(value) || value <= 0) continue;
      if (unit === 'GB') dataMb = Math.round(value * 1024);
      else if (unit === 'MB') dataMb = Math.round(value);
      else continue;
      if (dataMb <= 0) continue;
    }

    const validityDays = Math.round(Number(plan.days));
    if (!Number.isFinite(validityDays) || validityDays <= 0) continue;

    const currency = String(plan.currency || 'EUR').trim().toUpperCase();
    if (currency !== 'EUR' && currency !== 'USD') continue;
    const fx = currency === 'USD' ? fxUsdEur : 1;
    const price = Number(String(plan.price ?? '').replace(',', '.'));
    const retailRaw = Number(String(plan.retail_price ?? '').replace(',', '.'));
    const retail = Number.isFinite(retailRaw) && retailRaw > 0 ? retailRaw : price;
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(retail) || retail <= 0) continue;

    let destKey;
    let destSlug;
    let title;
    let countryCode = null;
    let region;
    let coverage;
    if (planType === 'region') {
      const info = yesimRegionDestination(plan);
      destKey = `region:${info.slug}`;
      destSlug = info.slug;
      title = info.title;
      region = info.region;
      coverage = String(plan.countries_included || title).trim();
    } else {
      title = String(plan.countries_included || '').split(',')[0].trim();
      const iso2 = String(plan.countryIso2 || '').trim().toUpperCase();
      countryCode = /^[A-Z]{2}$/.test(iso2) ? iso2 : null;
      if (!title) title = countryCode || '';
      if (!title) continue;
      destKey = countryCode ? `country:${countryCode}` : `country:${slugify(title)}`;
      destSlug = slugify(title) || `destination-${String(countryCode || 'inconnu').toLowerCase()}`;
      region = 'International';
      coverage = title;
    }

    if (!destinations.has(destKey)) {
      let slug = destSlug;
      if (usedSlugs.has(slug)) {
        const suffix = countryCode ? countryCode.toLowerCase() : 'region';
        slug = `${destSlug}-${suffix}`;
        let index = 2;
        while (usedSlugs.has(slug)) { slug = `${destSlug}-${suffix}-${index}`; index += 1; }
        destSlug = slug;
      }
      usedSlugs.add(slug);
      destinations.set(destKey, {
        key: destKey,
        slug,
        title: title.slice(0, 120),
        country_code: countryCode,
        region,
        coverage_note: coverage ? `Couverture : ${coverage}`.slice(0, 2000) : '',
        summary_fr: `Forfaits data eSIM pour ${title}.`,
        summary_en: `Travel data plans for ${title}.`,
        packages: [],
      });
    }

    const destination = destinations.get(destKey);
    if (destination.country_code && countryCode) destination.country_code = countryCode;
    seenPackageIds.add(id);
    const costCents = ceilCents(price * fx);
    const minSaleCents = ceilCents(retail * fx);
    const operators = String(plan.operators || '').split(',').map((item) => item.trim()).filter(Boolean).slice(0, 20).join(', ');
    const notes = [
      plan.name ? `Offre partenaire Yesim : ${String(plan.name).trim().slice(0, 120)}` : '',
      plan.apn ? `APN : ${String(plan.apn).trim().slice(0, 40)}` : '',
      operators ? `Opérateurs : ${operators}` : '',
    ].filter(Boolean).join(' · ').slice(0, 500);
    packages.push({
      id,
      destinationKey: destKey,
      destinationSlug: destination.slug,
      label: `${unlimited ? 'Illimité' : formatData(dataMb)} — ${daysLabel(validityDays)}`,
      data_mb: dataMb,
      is_unlimited: unlimited ? 1 : 0,
      validity_days: validityDays,
      supplier_retail_price_cents: Math.round(retail * 100),
      supplier_retail_currency: currency,
      unit_cost_eur_cents: costCents,
      min_sale_price_eur_cents: minSaleCents,
      notes,
    });
    destination.packages.push(id);
  }

  return { destinations: [...destinations.values()], packages };
}

export function syncYesimCatalog(db, plans, { fxUsdEur = 0.92, dryRun = false, now = nowIso() } = {}) {
  const catalog = mapYesimPackages(plans, { fxUsdEur });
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
    stats.demoDeactivated = db.prepare("UPDATE packages SET is_active = 0, updated_at = ? WHERE supplier = 'fixture' AND is_active = 1").run(now).changes;
    db.prepare('UPDATE destinations SET is_active = 0, updated_at = ? WHERE is_demo = 1 AND is_active = 1').run(now);
    db.prepare("UPDATE packages SET is_active = 0, is_demo = 0, updated_at = ? WHERE supplier = 'fixture' AND (is_active = 1 OR is_demo = 1)").run(now);

    for (const dest of catalog.destinations) {
      let existing = null;
      if (dest.country_code) {
        existing = db.prepare('SELECT * FROM destinations WHERE UPPER(country_code) = ? ORDER BY is_active DESC, is_demo ASC LIMIT 1').get(dest.country_code);
      }
      if (!existing) existing = db.prepare('SELECT * FROM destinations WHERE slug = ?').get(dest.slug);

      if (existing) {
        destinationIds.set(dest.key, existing.id);
        if (existing.is_demo) {
          db.prepare(`
            UPDATE destinations SET country_code = COALESCE(country_code, ?), coverage_note = ?, is_active = 1, is_demo = 0, updated_at = ?
            WHERE id = ?
          `).run(dest.country_code, dest.coverage_note, now, existing.id);
        } else {
          db.prepare(`
            UPDATE destinations SET name_fr = ?, name_en = ?, country_code = COALESCE(?, country_code), region = COALESCE(region, ?),
              summary_fr = ?, summary_en = ?, coverage_note = ?, is_active = 1, is_demo = 0, updated_at = ?
            WHERE id = ?
          `).run(
            existing.name_fr || dest.title, existing.name_en || dest.title, dest.country_code, dest.region,
            existing.summary_fr || dest.summary_fr, existing.summary_en || dest.summary_en,
            dest.coverage_note, now, existing.id,
          );
        }
        continue;
      }

      let slug = dest.slug;
      let index = 2;
      while (db.prepare('SELECT 1 FROM destinations WHERE slug = ?').get(slug)) {
        slug = `${dest.slug}-${index}`;
        index += 1;
      }
      const id = newId();
      destinationIds.set(dest.key, id);
      db.prepare(`
        INSERT INTO destinations (id, slug, name_fr, name_en, country_code, region, summary_fr, summary_en, coverage_note, is_popular, is_active, is_demo, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 0, ?, ?)
      `).run(
        id, slug, dest.title, dest.title, dest.country_code, dest.region, dest.summary_fr, dest.summary_en,
        dest.coverage_note, now, now,
      );
    }

    db.exec('CREATE TEMP TABLE IF NOT EXISTS sync_seen_yesim (id TEXT PRIMARY KEY); DELETE FROM sync_seen_yesim;');
    const insertSeen = db.prepare('INSERT OR IGNORE INTO sync_seen_yesim (id) VALUES (?)');
    for (const pkg of catalog.packages) {
      insertSeen.run(pkg.id);
      const destinationId = destinationIds.get(pkg.destinationKey);
      if (!destinationId) continue;
      const existing = db.prepare("SELECT * FROM packages WHERE supplier = 'yesim' AND supplier_package_id = ?").get(pkg.id);
      const floor = Math.max(pkg.unit_cost_eur_cents, pkg.min_sale_price_eur_cents);
      if (existing) {
        let sale = existing.sale_price_cents;
        let adjusted = false;
        if (sale < floor) { sale = floor; adjusted = true; }
        db.prepare(`
          UPDATE packages SET destination_id = ?, label = ?, data_mb = ?, is_unlimited = ?, validity_days = ?,
            supplier_retail_price_cents = ?, supplier_retail_currency = ?, unit_cost_eur_cents = ?, min_sale_price_eur_cents = ?,
            sale_price_cents = ?, sale_currency = 'EUR', is_active = 1, is_demo = 0, notes = ?, updated_at = ?
          WHERE id = ?
        `).run(
          destinationId, pkg.label, pkg.data_mb, pkg.is_unlimited, pkg.validity_days,
          pkg.supplier_retail_price_cents, pkg.supplier_retail_currency, pkg.unit_cost_eur_cents,
          pkg.min_sale_price_eur_cents, sale, pkg.notes, now, existing.id,
        );
        stats.updated += 1;
        if (adjusted) {
          stats.adjustedPrices += 1;
          db.prepare(`
            INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
            VALUES (NULL, 'system', 'package.price_adjusted_by_sync', 'package', ?, ?, ?)
          `).run(existing.id, JSON.stringify({ sku: existing.sku, from_cents: existing.sale_price_cents, to_cents: sale, floor_cents: floor }), now);
        }
      } else {
        let sku = `yesim-${pkg.id}`;
        if (db.prepare('SELECT 1 FROM packages WHERE sku = ?').get(sku)) {
          sku = `yesim-${pkg.destinationSlug}-${pkg.id}`.slice(0, 120);
        }
        db.prepare(`
          INSERT INTO packages (
            id, destination_id, supplier, supplier_package_id, sku, label, data_mb, is_unlimited, validity_days,
            supplier_retail_price_cents, supplier_retail_currency, unit_cost_eur_cents, min_sale_price_eur_cents,
            sale_price_cents, sale_currency, is_active, is_demo, notes, created_at, updated_at
          ) VALUES (?, ?, 'yesim', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'EUR', 1, 0, ?, ?, ?)
        `).run(
          newId(), destinationId, pkg.id, sku.slice(0, 120), pkg.label, pkg.data_mb, pkg.is_unlimited, pkg.validity_days,
          pkg.supplier_retail_price_cents, pkg.supplier_retail_currency, pkg.unit_cost_eur_cents,
          pkg.min_sale_price_eur_cents, floor, pkg.notes, now, now,
        );
        stats.inserted += 1;
      }
    }
    stats.deactivated = db.prepare(`
      UPDATE packages SET is_active = 0, updated_at = ?
      WHERE supplier = 'yesim' AND is_active = 1 AND supplier_package_id NOT IN (SELECT id FROM sync_seen_yesim)
    `).run(now).changes;
    db.exec('DROP TABLE sync_seen_yesim;');
    setSetting(db, 'catalog_source', 'yesim', 'sync');
    setSetting(db, 'catalog_updated_at', now, 'sync');
    db.prepare(`
      INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
      VALUES (NULL, 'system', 'catalog.synced', 'catalog', 'yesim', ?, ?)
    `).run(JSON.stringify(stats), now);
  });
  return stats;
}

async function main() {
  loadEnvFiles();
  const config = loadConfig();
  if (!config.yesimApiToken) {
    console.error('Synchronisation Yesim impossible : YESIM_API_TOKEN manquant.');
    process.exit(1);
  }
  try {
    const parsed = new URL(config.yesimBaseUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('invalid');
  } catch {
    console.error('Synchronisation Yesim impossible : YESIM_BASE_URL invalide.');
    process.exit(1);
  }
  const db = openDb(config.databasePath);
  try {
    const fxMicros = Number(db.prepare("SELECT value FROM settings WHERE key = 'fx_usd_eur_micros'").get()?.value || 920000);
    const supplier = createYesimSupplier(config);
    const plans = await supplier.fetchPlans();
    const stats = syncYesimCatalog(db, plans, { fxUsdEur: fxMicros / 1_000_000, dryRun: process.argv.includes('--dry-run') });
    console.log(JSON.stringify({ event: 'catalog.sync.done', supplier: 'yesim', ...stats }));
  } catch (error) {
    console.error(JSON.stringify({ event: 'catalog.sync.failed', supplier: 'yesim', code: error?.code || 'SYNC_FAILED' }));
    process.exitCode = 1;
  } finally {
    db.close();
  }
}

const isMain = process.argv[1] && new URL(`file://${process.argv[1]}`).href === import.meta.url;
if (isMain) {
  main();
}
