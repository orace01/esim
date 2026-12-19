import crypto from 'node:crypto';

export function nowIso() {
  return new Date().toISOString();
}

export function newId() {
  return crypto.randomUUID();
}

export function tx(db, fn) {
  if (typeof db.transactionSync === 'function') return db.transactionSync(fn);
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function getSetting(db, key, fallback = null) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

export function setSetting(db, key, value, actor = 'system') {
  const now = nowIso();
  db.prepare(`
    INSERT INTO settings (key, value, updated_at, updated_by) VALUES (?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by
  `).run(key, String(value), now, actor);
}

export function audit(db, { actorId = null, actorRole = 'system', action, entityType, entityId = null, metadata = {} }) {
  db.prepare(`
    INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(actorId, actorRole, action, entityType, entityId, JSON.stringify(metadata), nowIso());
}
