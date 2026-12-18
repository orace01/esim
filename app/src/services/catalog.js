import { nowIso, tx, getSetting } from '../db.js';
import { isAdmin, ROLES } from './auth.js';

export function getCatalogStats(db) {
  return {
    destinations: db.prepare('SELECT COUNT(*) AS n FROM destinations').get().n,
    activeDestinations: db.prepare('SELECT COUNT(*) AS n FROM destinations WHERE is_active = 1').get().n,
    packages: db.prepare('SELECT COUNT(*) AS n FROM packages').get().n,
    activePackages: db.prepare('SELECT COUNT(*) AS n FROM packages WHERE is_active = 1').get().n,
    demoPackages: db.prepare('SELECT COUNT(*) AS n FROM packages WHERE is_demo = 1').get().n,
    catalogSource: getSetting(db, 'catalog_source', 'inconnu'),
  };
}

export function listAdminDestinations(db) {
  return db.prepare(`
    SELECT d.*, (SELECT COUNT(*) FROM packages p WHERE p.destination_id = d.id) AS package_count
    FROM destinations d ORDER BY d.name_fr ASC
  `).all();
}

export function listAdminPackages(db, { destinationId = '' } = {}) {
  if (destinationId) {
    return db.prepare(`
      SELECT p.*, d.name_fr AS destination_name FROM packages p JOIN destinations d ON d.id = p.destination_id
      WHERE p.destination_id = ? ORDER BY p.is_active DESC, p.sale_price_cents ASC
    `).all(destinationId);
  }
  return db.prepare(`
    SELECT p.*, d.name_fr AS destination_name FROM packages p JOIN destinations d ON d.id = p.destination_id
    ORDER BY d.name_fr ASC, p.sale_price_cents ASC
  `).all();
}

export function updatePackageSalePrice(db, actor, packageId, priceCents, reason) {
  if (!isAdmin(actor)) throw Object.assign(new Error('Action réservée aux administrateurs.'), { code: 'FORBIDDEN' });
  const pkg = db.prepare('SELECT * FROM packages WHERE id = ?').get(packageId);
  if (!pkg) throw Object.assign(new Error('Offre introuvable.'), { code: 'NOT_FOUND' });
  if (!Number.isInteger(priceCents) || priceCents <= 0) throw Object.assign(new Error('Prix invalide.'), { code: 'INVALID_PRICE' });
  const floor = Math.max(Number(pkg.unit_cost_eur_cents), Number(pkg.min_sale_price_eur_cents));
  if (priceCents < floor) {
    throw Object.assign(new Error(`Le prix doit être au moins égal au prix plancher de ${(floor / 100).toFixed(2)} € (coût et prix de vente minimum fournisseur).`), { code: 'PRICE_BELOW_FLOOR' });
  }
  const cleanReason = String(reason || '').trim().slice(0, 200);
  if (cleanReason.length < 5) throw Object.assign(new Error('Motif de modification requis (5 caractères minimum).'), { code: 'REASON_REQUIRED' });
  const now = nowIso();
  tx(db, () => {
    db.prepare('UPDATE packages SET sale_price_cents = ?, updated_at = ? WHERE id = ?').run(priceCents, now, packageId);
    db.prepare(`
      INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
      VALUES (?, ?, 'package.price_updated', 'package', ?, ?, ?)
    `).run(actor.id, actor.role, packageId, JSON.stringify({ sku: pkg.sku, from_cents: pkg.sale_price_cents, to_cents: priceCents, reason: cleanReason }), now);
  });
  return db.prepare('SELECT * FROM packages WHERE id = ?').get(packageId);
}

export function setPackageActive(db, actor, packageId, active) {
  if (!isAdmin(actor)) throw Object.assign(new Error('Action réservée aux administrateurs.'), { code: 'FORBIDDEN' });
  const pkg = db.prepare('SELECT * FROM packages WHERE id = ?').get(packageId);
  if (!pkg) throw Object.assign(new Error('Offre introuvable.'), { code: 'NOT_FOUND' });
  if (!active && pkg.is_active) {
    const dest = db.prepare('SELECT is_active FROM destinations WHERE id = ?').get(pkg.destination_id);
    const activeCount = db.prepare('SELECT COUNT(*) AS n FROM packages WHERE destination_id = ? AND is_active = 1').get(pkg.destination_id).n;
    if (dest?.is_active && activeCount <= 1) {
      throw Object.assign(new Error('Impossible de désactiver la dernière offre active de cette destination.'), { code: 'LAST_PACKAGE' });
    }
  }
  const now = nowIso();
  tx(db, () => {
    db.prepare('UPDATE packages SET is_active = ?, updated_at = ? WHERE id = ?').run(active ? 1 : 0, now, packageId);
    db.prepare(`
      INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
      VALUES (?, ?, ?, 'package', ?, ?, ?)
    `).run(actor.id, actor.role, active ? 'package.activated' : 'package.deactivated', packageId, JSON.stringify({ sku: pkg.sku }), now);
  });
}

export function setDestinationActive(db, actor, destinationId, active) {
  if (!isAdmin(actor)) throw Object.assign(new Error('Action réservée aux administrateurs.'), { code: 'FORBIDDEN' });
  const dest = db.prepare('SELECT * FROM destinations WHERE id = ?').get(destinationId);
  if (!dest) throw Object.assign(new Error('Destination introuvable.'), { code: 'NOT_FOUND' });
  const now = nowIso();
  tx(db, () => {
    db.prepare('UPDATE destinations SET is_active = ?, updated_at = ? WHERE id = ?').run(active ? 1 : 0, now, destinationId);
    db.prepare(`
      INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
      VALUES (?, ?, ?, 'destination', ?, ?, ?)
    `).run(actor.id, actor.role, active ? 'destination.activated' : 'destination.deactivated', destinationId, JSON.stringify({ slug: dest.slug }), now);
  });
}

export function listUsersForAdmin(db) {
  return db.prepare(`
    SELECT u.id, u.email, u.role, u.created_at,
      (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count
    FROM users u ORDER BY u.created_at DESC LIMIT 500
  `).all();
}

export function updateUserRole(db, actor, targetId, role) {
  if (!isAdmin(actor)) throw Object.assign(new Error('Action réservée aux administrateurs.'), { code: 'FORBIDDEN' });
  if (!ROLES.includes(role)) throw Object.assign(new Error('Rôle invalide.'), { code: 'INVALID_ROLE' });
  if (actor.id === targetId) throw Object.assign(new Error('Vous ne pouvez pas modifier votre propre rôle.'), { code: 'SELF_ROLE_CHANGE' });
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
  if (!target) throw Object.assign(new Error('Utilisateur introuvable.'), { code: 'NOT_FOUND' });
  if (target.role === role) return target;
  if (target.role === 'admin' && role !== 'admin') {
    const admins = db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'").get().n;
    if (admins <= 1) throw Object.assign(new Error('Impossible de retirer le dernier administrateur.'), { code: 'LAST_ADMIN' });
  }
  const now = nowIso();
  tx(db, () => {
    db.prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ?').run(role, now, targetId);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetId);
    db.prepare(`
      INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
      VALUES (?, ?, 'user.role_updated', 'user', ?, ?, ?)
    `).run(actor.id, actor.role, targetId, JSON.stringify({ from: target.role, to: role }), now);
  });
  return db.prepare('SELECT id, email, role, created_at FROM users WHERE id = ?').get(targetId);
}

export function assertCatalogAllowedInProduction(db, config) {
  if (!config.production) return;
  const demoActive = db.prepare(`
    SELECT COUNT(*) AS n FROM packages p JOIN destinations d ON d.id = p.destination_id
    WHERE p.is_active = 1 AND d.is_active = 1 AND (p.is_demo = 1 OR d.is_demo = 1 OR p.supplier = 'fixture')
  `).get().n;
  if (demoActive > 0) {
    throw Object.assign(new Error('Catalogue de démonstration actif en production : synchronisez un catalogue fournisseur réel et désactivez les offres de démonstration.'), { code: 'DEMO_CATALOG_IN_PRODUCTION' });
  }
  const invalid = db.prepare(`
    SELECT COUNT(*) AS n FROM packages p JOIN destinations d ON d.id = p.destination_id
    WHERE p.is_active = 1 AND d.is_active = 1 AND (
      p.sale_price_cents < p.unit_cost_eur_cents OR p.sale_price_cents < p.min_sale_price_eur_cents
      OR p.supplier_package_id = '' OR p.sale_price_cents <= 0
    )
  `).get().n;
  if (invalid > 0) {
    throw Object.assign(new Error('Offres actives incohérentes (prix sous le plancher ou mapping fournisseur manquant).'), { code: 'INVALID_ACTIVE_CATALOG' });
  }
}
