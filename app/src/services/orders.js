import { newId, nowIso, tx } from '../db.js';
import { randomToken, sha256Hex } from '../lib/crypto.js';
import { EMAIL_RE, normalizeEmail } from './auth.js';
import { TERMS_VERSION } from '../config.js';
import { convertEurCentsToMinor, resolveCurrency } from '../lib/currencies.js';

export const DESTINATION_REGION_ORDER = [
  'Europe', 'Asie', 'Afrique', 'Moyen-Orient', 'Amérique du Nord', 'Amérique du Sud', 'Caraïbes', 'Océanie',
];

function foldSearch(value) {
  return String(value ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// B-12 : sélection curatoriale déterministe (ordre d'affichage « populaires »).
// Slugs primaires au sens du registre B-07, vérifiés présents dans le sitemap
// en ligne le 2026-12-19 ; `europe-30-areas` est la primaire provisoire de la
// grappe C1 en attendant la vérification des couvertures. Un slug absent de la
// base est simplement ignoré ; le repli conserve l'ordre SQL existant.
export const CURATED_DESTINATION_SLUGS = Object.freeze([
  'japon',
  'etats-unis',
  'france',
  'espagne',
  'italie',
  'thailande',
  'maroc',
  'canada',
  'turquie',
  'royaume-uni',
  'portugal',
  'europe-30-areas',
]);

export function sortDestinationsByCuratedSelection(rows) {
  const rank = new Map(CURATED_DESTINATION_SLUGS.map((slug, index) => [slug, index]));
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      const rankA = rank.get(a.row.slug) ?? Number.MAX_SAFE_INTEGER;
      const rankB = rank.get(b.row.slug) ?? Number.MAX_SAFE_INTEGER;
      return (rankA - rankB) || (a.index - b.index);
    })
    .map(({ row }) => row);
}

export function listDestinations(db, { includeInactive = false, region = '' } = {}) {
  const clauses = [];
  const params = [];
  if (!includeInactive) clauses.push('d.is_active = 1');
  if (region) { clauses.push('d.region = ?'); params.push(String(region)); }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db.prepare(`
    SELECT d.*,
      (SELECT MIN(p.sale_price_cents) FROM packages p WHERE p.destination_id = d.id AND p.is_active = 1) AS from_price_cents,
      (SELECT COUNT(*) FROM packages p WHERE p.destination_id = d.id AND p.is_active = 1) AS package_count
    FROM destinations d ${where}
    ORDER BY d.is_popular DESC, d.name_fr ASC
  `).all(...params);
  return sortDestinationsByCuratedSelection(rows);
}

export function listDestinationRegions(db) {
  const rows = db.prepare(`
    SELECT region, COUNT(*) AS count FROM destinations
    WHERE is_active = 1 AND region IS NOT NULL AND region <> ''
    GROUP BY region
  `).all();
  const order = new Map(DESTINATION_REGION_ORDER.map((region, index) => [region, index]));
  return rows.sort((a, b) => {
    const diff = (order.get(a.region) ?? 99) - (order.get(b.region) ?? 99);
    return diff || a.region.localeCompare(b.region, 'fr');
  });
}

export function searchDestinations(db, query, { region = '' } = {}) {
  const rows = listDestinations(db, region ? { region } : {});
  const needle = foldSearch(query).trim().slice(0, 80);
  if (!needle) return rows;
  return rows.filter((d) => [d.name_fr, d.name_en, d.slug, d.country_code, d.region]
    .some((value) => foldSearch(value).includes(needle)));
}

export function getDestinationBySlug(db, slug, { includeInactive = false } = {}) {
  return db.prepare(`
    SELECT * FROM destinations WHERE slug = ? ${includeInactive ? '' : 'AND is_active = 1'}
  `).get(String(slug || ''));
}

export function listPackagesForDestination(db, destinationId, { includeInactive = false } = {}) {
  return db.prepare(`
    SELECT * FROM packages
    WHERE destination_id = ? ${includeInactive ? '' : 'AND is_active = 1'}
    ORDER BY is_unlimited ASC, COALESCE(data_mb, 999999999) ASC, validity_days ASC, sale_price_cents ASC
  `).all(destinationId);
}

export function getPackageBySku(db, sku, { includeInactive = false } = {}) {
  const row = db.prepare(`
    SELECT p.*, d.slug AS destination_slug, d.name_fr AS destination_name, d.is_active AS destination_active
    FROM packages p JOIN destinations d ON d.id = p.destination_id
    WHERE p.sku = ? ${includeInactive ? '' : 'AND p.is_active = 1 AND d.is_active = 1'}
  `).get(String(sku || ''));
  return row || null;
}

export function formatDataLabel(pkg) {
  if (pkg.is_unlimited) return 'Illimité';
  const mb = Number(pkg.data_mb || 0);
  if (mb >= 1024 && mb % 1024 === 0) return `${mb / 1024} Go`;
  if (mb >= 1024) return `${(mb / 1024).toFixed(1).replace('.', ',')} Go`;
  return `${mb} Mo`;
}

function makeReference(db) {
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  for (let i = 0; i < 8; i += 1) {
    const rand = randomToken(4).replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase().padEnd(6, 'X');
    const ref = `TRK-${date}-${rand}`;
    if (!db.prepare('SELECT 1 FROM orders WHERE reference = ?').get(ref)) return ref;
  }
  throw new Error('Impossible de générer une référence de commande');
}

export function createOrder(db, config, { sku, email, userId = null, currency = 'EUR', fxRates = null }) {
  const normalizedEmail = normalizeEmail(email);
  if (!EMAIL_RE.test(normalizedEmail) || normalizedEmail.length > 254) {
    throw Object.assign(new Error('Merci de saisir une adresse e-mail valide.'), { code: 'INVALID_EMAIL' });
  }
  const pkg = getPackageBySku(db, sku);
  if (!pkg) throw Object.assign(new Error('Cette offre n’est plus disponible.'), { code: 'PACKAGE_UNAVAILABLE' });

  const targetCurrency = resolveCurrency(currency);
  const totalMinor = targetCurrency === 'EUR' ? pkg.sale_price_cents : convertEurCentsToMinor(pkg.sale_price_cents, targetCurrency, fxRates);

  const id = newId();
  const reference = makeReference(db);
  const rawToken = randomToken(32);
  const now = nowIso();
  const paymentId = newId();

  const order = tx(db, () => {
    db.prepare(`
      INSERT INTO orders (
        id, reference, access_token_hash, user_id, email, status, currency, total_cents,
        package_id, package_sku, package_label, destination_slug, destination_name,
        data_label, validity_days, unit_cost_eur_cents, is_demo, payment_provider,
        terms_version, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'pending_payment', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, reference, sha256Hex(rawToken), userId, normalizedEmail, targetCurrency, totalMinor,
      pkg.id, pkg.sku, pkg.label, pkg.destination_slug, pkg.destination_name,
      formatDataLabel(pkg), pkg.validity_days, pkg.unit_cost_eur_cents, pkg.is_demo ? 1 : 0,
      config.paymentProvider, TERMS_VERSION, now, now,
    );
    db.prepare(`
      INSERT INTO payments (id, order_id, provider, status, amount_cents, currency, created_at, updated_at)
      VALUES (?, ?, ?, 'created', ?, ?, ?, ?)
    `).run(paymentId, id, config.paymentProvider, totalMinor, targetCurrency, now, now);
    db.prepare(`
      INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
      VALUES (?, ?, 'order.created', 'order', ?, ?, ?)
    `).run(userId, userId ? 'member' : 'visitor', id, JSON.stringify({ reference, sku: pkg.sku, total_cents: totalMinor, currency: targetCurrency }), now);
    return getOrderById(db, id);
  });

  return { order, rawToken, paymentId };
}

export function getOrderById(db, id) {
  return db.prepare(`
    SELECT o.*, u.email AS user_email
    FROM orders o LEFT JOIN users u ON u.id = o.user_id
    WHERE o.id = ?
  `).get(id) || null;
}

export function findOrderByAccessToken(db, rawToken) {
  if (!rawToken || String(rawToken).length < 20) return null;
  return db.prepare(`
    SELECT o.*, u.email AS user_email
    FROM orders o LEFT JOIN users u ON u.id = o.user_id
    WHERE o.access_token_hash = ?
  `).get(sha256Hex(String(rawToken))) || null;
}

export function listUserOrders(db, userId) {
  return db.prepare(`
    SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 100
  `).all(userId);
}

export function listOrdersForAdmin(db, { status = '', q = '', limit = 50 } = {}) {
  const clauses = [];
  const params = [];
  if (status) { clauses.push('o.status = ?'); params.push(status); }
  if (q) {
    clauses.push('(LOWER(o.reference) LIKE ? OR LOWER(o.email) LIKE ?)');
    const like = `%${String(q).toLowerCase().slice(0, 100)}%`;
    params.push(like, like);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  params.push(Math.min(Math.max(Number(limit) || 50, 1), 200));
  return db.prepare(`
    SELECT o.* FROM orders o ${where} ORDER BY o.created_at DESC LIMIT ?
  `).all(...params);
}

export function getOrderPayments(db, orderId) {
  return db.prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC').all(orderId);
}

export function getOrderEsim(db, orderId) {
  return db.prepare('SELECT * FROM esims WHERE order_id = ?').get(orderId) || null;
}

export function getOrderJob(db, orderId) {
  return db.prepare('SELECT * FROM jobs WHERE order_id = ?').get(orderId) || null;
}

export function getOrderAudit(db, orderId) {
  return db.prepare(`
    SELECT * FROM audit_logs WHERE entity_type = 'order' AND entity_id = ? ORDER BY id DESC LIMIT 100
  `).all(orderId);
}

export function listPaymentEventsForOrder(db, orderId) {
  return db.prepare('SELECT * FROM payment_events WHERE order_id = ? ORDER BY created_at DESC LIMIT 50').all(orderId);
}

export function orderStatusLabel(status) {
  const labels = {
    pending_payment: 'En attente de paiement',
    paid: 'Paiement confirmé, préparation en cours',
    provisioning: 'Préparation de l’eSIM',
    provisioned: 'eSIM prête',
    provision_failed: 'Paiement confirmé, livraison à reprendre',
    refund_pending: 'Remboursement en cours',
    refunded: 'Remboursée',
    cancelled: 'Annulée',
  };
  return labels[status] || status;
}
