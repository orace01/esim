import { newId, nowIso, setSetting, tx } from '../db.js';
import { DEMO_DESTINATIONS } from '../data/demo-countries.js';

const DEMO_BY_COUNTRY_CODE = new Map(
  DEMO_DESTINATIONS
    .filter((dest) => dest.country_code)
    .map((dest) => [String(dest.country_code).toUpperCase(), dest]),
);

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function formatDataMb(mb) {
  if (mb >= 1024) {
    const gb = mb / 1024;
    return `${Number.isInteger(gb) ? gb : Number(gb.toFixed(2))} Go`;
  }
  return `${Math.round(mb)} Mo`;
}

function daysLabel(days) {
  return `${days} ${days === 1 ? 'jour' : 'jours'}`;
}

function ceilEurCentsFromUsdCents(usdCentsExact, fxUsdEur) {
  return Math.ceil(usdCentsExact * fxUsdEur - 1e-6);
}

export function psychologicalEuroCents(rawCents) {
  const raw = Math.ceil(Number(rawCents) || 0);
  if (raw <= 90) return 90;
  return Math.ceil((raw - 90) / 100) * 100 + 90;
}

/**
 * Prix de vente initial conseillé, calculé depuis le coût fournisseur EUR
 * de la ligne synchronisée (donc jamais figé sur un exemple de prix).
 * Le coefficient le plus favorable entre la taille du forfait et le niveau
 * de coût s'applique, avec une marge en euros minimale, puis un arrondi
 * psychologique en ,90 €. Le plancher fournisseur reste toujours respecté.
 */
export function computeEchoRoamSalePriceCents({ unitCostEurCents = 0, minSaleEurCents = 0, dataMb = null } = {}) {
  const cost = Math.max(0, Math.round(Number(unitCostEurCents) || 0));
  const floor = Math.max(cost, Math.round(Number(minSaleEurCents) || 0));
  if (cost <= 0) return floor;
  const mb = dataMb === null || dataMb === undefined ? null : Number(dataMb);
  const sizeMultiplier = mb === null || !Number.isFinite(mb) ? 1.45 : (mb <= 3072 ? 2.3 : (mb <= 10240 ? 1.6 : 1.45));
  const costMultiplier = cost < 300 ? 2.3 : (cost < 800 ? 1.7 : (cost < 1500 ? 1.55 : 1.4));
  const multiplier = Math.min(2.5, Math.max(sizeMultiplier, costMultiplier));
  const minMarginCents = cost < 300 ? 300 : (cost < 800 ? 350 : 400);
  const raw = Math.max(floor, Math.ceil(cost * multiplier), cost + minMarginCents);
  return psychologicalEuroCents(raw);
}

function inferRegion(text) {
  const value = slugify(text);
  if (/europe/.test(value)) return 'Europe';
  if (/asie|asia|pacifique|pacific/.test(value)) return 'Asie';
  if (/afrique|africa/.test(value)) return 'Afrique';
  if (/moyen-orient|middle-east/.test(value)) return 'Moyen-Orient';
  if (/amerique-du-nord|north-america/.test(value)) return 'Amérique du Nord';
  if (/amerique-du-sud|south-america|latin/.test(value)) return 'Amérique du Sud';
  if (/caraib|cari|caribbean/.test(value)) return 'Caraïbes';
  if (/oceanie|oceania/.test(value)) return 'Océanie';
  return 'International';
}

function planRows(input) {
  const rows = [];
  for (const item of Array.isArray(input) ? input : []) {
    if (Array.isArray(item?.packageList)) rows.push(...item.packageList);
    else if (Array.isArray(item?.obj?.packageList)) rows.push(...item.obj.packageList);
    else if (Array.isArray(item?.data?.packageList)) rows.push(...item.data.packageList);
    else if (item && typeof item === 'object') rows.push(item);
  }
  return rows;
}

function destinationInfo(plan) {
  const networks = Array.isArray(plan.locationNetworkList) ? plan.locationNetworkList : [];
  const rawCode = String(plan.locationCode || plan.location_code || '').trim();
  const codes = rawCode.split(',').map((code) => code.trim().toUpperCase()).filter(Boolean);
  const location = String(plan.location || '').trim();
  const locationNames = [...new Set(networks.map((n) => String(n?.locationName || '').trim()).filter(Boolean))];
  const regionLike = /^(europe|asia|africa|global|world|middle east|north america|south america|oceania|caribbean|pacific|amerique|asie|afrique|oceanie|caraib)/i.test(location)
    || /europe|asia|africa|global|world|middle[- ]east|north[- ]america|south[- ]america|oceania|caribbean|pacific/i.test(rawCode);
  const regional = networks.length > 1 || codes.length !== 1 || (codes.length === 1 && codes[0].length !== 2) || regionLike;

  if (!regional) {
    const countryCode = codes[0];
    const demo = countryCode ? DEMO_BY_COUNTRY_CODE.get(countryCode) : null;
    const title = demo?.name_fr || location || demo?.name_en || countryCode;
    return {
      key: `country:${countryCode}`,
      slug: demo?.slug || slugify(title || countryCode),
      title,
      name_en: demo?.name_en || location || title,
      country_code: countryCode,
      region: demo?.region || 'International',
      summary_fr: demo?.summary_fr || `Forfaits data eSIM pour ${title}.`,
      summary_en: demo?.summary_en || `Travel data plans for ${title}.`,
      coverage: locationNames[0] || title,
    };
  }

  const title = location || rawCode || locationNames[0] || 'International';
  return {
    key: `region:${slugify(title || rawCode || 'international')}`,
    slug: slugify(title || rawCode || 'international'),
    title,
    name_en: title,
    country_code: null,
    region: inferRegion(`${title} ${rawCode} ${locationNames.join(' ')}`),
    summary_fr: `Forfaits data eSIM ${title}.`,
    summary_en: `Travel data plans for ${title}.`,
    coverage: locationNames.join(', ') || title,
  };
}

/**
 * Transforme les lignes de POST /package/list en catalogue normalisé.
 * Prix fournisseur en 1/10000 USD ; les forfaits journaliers (dataType 2)
 * sont vendus pour la durée portée par la ligne, au tarif journalier
 * multiplié par cette durée. Chaque ligne reçoit aussi un prix de vente
 * conseillé dynamique (computeEchoRoamSalePriceCents), utilisé comme prix
 * initial et comme seuil de remontée à la synchronisation.
 */
export function mapEchoRoamPackages(input, { fxUsdEur = 0.92 } = {}) {
  const destinations = new Map();
  const packages = [];
  const seenPackageIds = new Set();
  const usedSlugs = new Set();

  for (const plan of planRows(input)) {
    if (!plan || typeof plan !== 'object') continue;
    const id = String(plan.packageCode || plan.slug || plan.package_code || '').trim();
    if (!id || seenPackageIds.has(id)) continue;

    const durationUnit = String(plan.durationUnit || plan.duration_unit || 'DAY').trim().toUpperCase();
    if (durationUnit && durationUnit !== 'DAY') continue;
    const validityDays = Math.round(Number(plan.duration));
    if (!Number.isFinite(validityDays) || validityDays <= 0) continue;

    const dataType = Number(plan.dataType ?? plan.data_type ?? 1);
    if (dataType !== 1 && dataType !== 2) continue;

    const volumeBytes = Number(plan.volume);
    if (!Number.isFinite(volumeBytes) || volumeBytes <= 0) continue;
    const dataMb = Math.round(volumeBytes / (1024 * 1024));
    if (dataMb <= 0) continue;

    const currency = String(plan.currencyCode || plan.currency_code || plan.currency || 'USD').trim().toUpperCase();
    if (currency !== 'USD') continue;
    const priceUnits = Number(plan.price);
    const priceUsd = Number(plan.priceUsd);
    let totalUsdCentsExact = NaN;
    if (Number.isFinite(priceUnits) && priceUnits > 0) totalUsdCentsExact = (priceUnits / 100) * (dataType === 2 ? validityDays : 1);
    else if (Number.isFinite(priceUsd) && priceUsd > 0) totalUsdCentsExact = priceUsd * 100 * (dataType === 2 ? validityDays : 1);
    if (!Number.isFinite(totalUsdCentsExact) || totalUsdCentsExact <= 0) continue;

    const retailUnits = Number(plan.retailPrice ?? plan.retail_price);
    const retailUsd = Number(plan.retailUsd ?? plan.retail_price_usd);
    let totalRetailUsdCentsExact = null;
    if (Number.isFinite(retailUnits) && retailUnits > 0) totalRetailUsdCentsExact = (retailUnits / 100) * (dataType === 2 ? validityDays : 1);
    else if (Number.isFinite(retailUsd) && retailUsd > 0) totalRetailUsdCentsExact = retailUsd * 100 * (dataType === 2 ? validityDays : 1);

    const info = destinationInfo(plan);
    if (!info.title || !info.slug) continue;
    if (!destinations.has(info.key)) {
      let slug = info.slug;
      if (usedSlugs.has(slug)) {
        const suffix = info.country_code ? info.country_code.toLowerCase() : 'region';
        slug = `${info.slug}-${suffix}`;
        let index = 2;
        while (usedSlugs.has(slug)) { slug = `${info.slug}-${suffix}-${index}`; index += 1; }
        info.slug = slug;
      }
      usedSlugs.add(info.slug);
      destinations.set(info.key, {
        key: info.key,
        slug: info.slug,
        title: info.title.slice(0, 120),
        name_en: String(info.name_en || info.title).slice(0, 120),
        country_code: info.country_code,
        region: info.region,
        coverage_note: info.coverage ? `Couverture : ${info.coverage}`.slice(0, 2000) : '',
        summary_fr: info.summary_fr,
        summary_en: info.summary_en,
        packages: [],
      });
    }

    const destination = destinations.get(info.key);
    seenPackageIds.add(id);
    const costCents = ceilEurCentsFromUsdCents(totalUsdCentsExact, fxUsdEur);
    const minSaleCents = totalRetailUsdCentsExact !== null
      ? ceilEurCentsFromUsdCents(totalRetailUsdCentsExact, fxUsdEur)
      : costCents;
    const operators = [...new Set((Array.isArray(plan.locationNetworkList) ? plan.locationNetworkList : [])
      .flatMap((network) => (Array.isArray(network?.operatorList) ? network.operatorList : []))
      .map((op) => String(op?.operatorName || '').trim())
      .filter(Boolean))].slice(0, 12).join(', ');
    const topupNote = plan.supportTopUpDesc
      ? `Recharge : ${String(plan.supportTopUpDesc).trim().slice(0, 120)}`
      : (plan.topupSupported ? 'Recharge : supportée' : 'Recharge : non supportée');
    const notes = [
      plan.name ? `Offre partenaire EchoRoam : ${String(plan.name).trim().slice(0, 120)}` : '',
      dataType === 2 ? 'Type fournisseur : forfait journalier (tarif par jour)' : 'Type fournisseur : forfait total',
      plan.speed ? `Vitesse : ${String(plan.speed).trim().slice(0, 40)}` : '',
      plan.breakoutIp ? `Sortie IP : ${String(plan.breakoutIp).trim().slice(0, 80)}` : '',
      operators ? `Opérateurs : ${operators}` : '',
      topupNote,
    ].filter(Boolean).join(' · ').slice(0, 500);

    packages.push({
      id,
      destinationKey: info.key,
      destinationSlug: destination.slug,
      label: dataType === 2
        ? `${formatDataMb(dataMb)} / jour — ${daysLabel(validityDays)}`
        : `${formatDataMb(dataMb)} — ${daysLabel(validityDays)}`,
      data_mb: dataMb,
      is_unlimited: 0,
      validity_days: validityDays,
      data_type: dataType,
      supplier_retail_price_cents: Math.round(totalRetailUsdCentsExact ?? totalUsdCentsExact),
      supplier_retail_currency: 'USD',
      unit_cost_eur_cents: costCents,
      min_sale_price_eur_cents: minSaleCents,
      suggested_sale_price_cents: computeEchoRoamSalePriceCents({
        unitCostEurCents: costCents,
        minSaleEurCents: minSaleCents,
        dataMb,
      }),
      notes,
    });
    destination.packages.push(id);
  }

  return { destinations: [...destinations.values()], packages };
}

export function syncEchoRoamCatalog(db, plans, { fxUsdEur = 0.92, dryRun = false, now = nowIso() } = {}) {
  const catalog = mapEchoRoamPackages(plans, { fxUsdEur });
  const stats = {
    destinations: catalog.destinations.length,
    packagesAvailable: catalog.packages.length,
    inserted: 0,
    updated: 0,
    adjustedPrices: 0,
    deactivated: 0,
    demoDeactivated: 0,
    replacedDeactivated: 0,
  };
  if (dryRun) return { ...stats, dryRun: true };

  tx(db, () => {
    const destinationIds = new Map();
    stats.demoDeactivated = db.prepare("UPDATE packages SET is_active = 0, updated_at = ? WHERE supplier = 'fixture' AND is_active = 1").run(now).changes;
    db.prepare('UPDATE destinations SET is_active = 0, updated_at = ? WHERE is_demo = 1 AND is_active = 1').run(now);
    db.prepare("UPDATE packages SET is_active = 0, is_demo = 0, updated_at = ? WHERE supplier = 'fixture' AND (is_active = 1 OR is_demo = 1)").run(now);
    // Bascule de fournisseur : les offres des autres fournisseurs ne sont
    // plus provisionnables par EchoRoam et ne doivent plus être vendues.
    stats.replacedDeactivated = db.prepare("UPDATE packages SET is_active = 0, updated_at = ? WHERE supplier <> 'echoroam' AND is_active = 1").run(now).changes;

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
            existing.name_fr || dest.title, dest.name_en || existing.name_en || dest.title, dest.country_code, dest.region,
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
        id, slug, dest.title, dest.name_en, dest.country_code, dest.region, dest.summary_fr, dest.summary_en,
        dest.coverage_note, now, now,
      );
    }

    const seenIds = new Set();
    for (const pkg of catalog.packages) {
      seenIds.add(pkg.id);
      const destinationId = destinationIds.get(pkg.destinationKey);
      if (!destinationId) continue;
      const existing = db.prepare("SELECT * FROM packages WHERE supplier = 'echoroam' AND supplier_package_id = ?").get(pkg.id);
      const floor = Math.max(pkg.unit_cost_eur_cents, pkg.min_sale_price_eur_cents);
      const recommended = Math.max(floor, pkg.suggested_sale_price_cents || 0);
      if (existing) {
        let sale = existing.sale_price_cents;
        let adjusted = false;
        if (sale < recommended) { sale = recommended; adjusted = true; }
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
          `).run(existing.id, JSON.stringify({ sku: existing.sku, from_cents: existing.sale_price_cents, to_cents: sale, floor_cents: floor, recommended_cents: recommended }), now);
        }
      } else {
        let sku = `echoroam-${pkg.id}`;
        if (db.prepare('SELECT 1 FROM packages WHERE sku = ?').get(sku)) {
          sku = `echoroam-${pkg.destinationSlug}-${pkg.id}`.slice(0, 120);
        }
        db.prepare(`
          INSERT INTO packages (
            id, destination_id, supplier, supplier_package_id, sku, label, data_mb, is_unlimited, validity_days,
            supplier_retail_price_cents, supplier_retail_currency, unit_cost_eur_cents, min_sale_price_eur_cents,
            sale_price_cents, sale_currency, is_active, is_demo, notes, created_at, updated_at
          ) VALUES (?, ?, 'echoroam', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'EUR', 1, 0, ?, ?, ?)
        `).run(
          newId(), destinationId, pkg.id, sku.slice(0, 120), pkg.label, pkg.data_mb, pkg.is_unlimited, pkg.validity_days,
          pkg.supplier_retail_price_cents, pkg.supplier_retail_currency, pkg.unit_cost_eur_cents,
          pkg.min_sale_price_eur_cents, recommended, pkg.notes, now, now,
        );
        stats.inserted += 1;
      }
    }
    const activeEchoRoam = db.prepare("SELECT id, supplier_package_id FROM packages WHERE supplier = 'echoroam' AND is_active = 1").all();
    for (const row of activeEchoRoam) {
      if (seenIds.has(row.supplier_package_id)) continue;
      db.prepare('UPDATE packages SET is_active = 0, updated_at = ? WHERE id = ?').run(now, row.id);
      stats.deactivated += 1;
    }
    setSetting(db, 'catalog_source', 'echoroam', 'sync');
    setSetting(db, 'catalog_updated_at', now, 'sync');
    db.prepare(`
      INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
      VALUES (NULL, 'system', 'catalog.synced', 'catalog', 'echoroam', ?, ?)
    `).run(JSON.stringify(stats), now);
  });
  return stats;
}
