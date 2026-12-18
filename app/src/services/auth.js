import { newId, nowIso } from '../db.js';
import { hashPassword, randomToken, sha256Hex, verifyPassword } from '../lib/crypto.js';

export const ROLES = ['member', 'support', 'admin'];
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isStaff(user) {
  return Boolean(user && (user.role === 'admin' || user.role === 'support'));
}

export function isAdmin(user) {
  return Boolean(user && user.role === 'admin');
}

export async function createUser(db, { email, password, role = 'member' }) {
  const normalized = normalizeEmail(email);
  if (!EMAIL_RE.test(normalized) || normalized.length > 254) throw Object.assign(new Error('E-mail invalide'), { code: 'INVALID_EMAIL' });
  if (typeof password !== 'string' || password.length < 10 || password.length > 128) {
    throw Object.assign(new Error('Le mot de passe doit contenir entre 10 et 128 caractères.'), { code: 'INVALID_PASSWORD' });
  }
  if (!ROLES.includes(role)) throw Object.assign(new Error('Rôle invalide'), { code: 'INVALID_ROLE' });
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalized);
  if (existing) throw Object.assign(new Error('Un compte existe déjà pour cet e-mail.'), { code: 'EMAIL_TAKEN' });
  const id = newId();
  const now = nowIso();
  const passwordHash = await hashPassword(password);
  db.prepare('INSERT INTO users (id, email, password_hash, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, normalized, passwordHash, role, now, now);
  return { id, email: normalized, role, created_at: now };
}

export async function authenticate(db, email, password) {
  const normalized = normalizeEmail(email);
  const user = db.prepare('SELECT id, email, password_hash, role, created_at FROM users WHERE email = ?').get(normalized);
  const ok = user ? await verifyPassword(String(password || ''), user.password_hash) : false;
  if (!ok) return null;
  return { id: user.id, email: user.email, role: user.role, created_at: user.created_at };
}

export function createSession(db, userId, { ttlDays = 30, ipHash = null, userAgent = '' } = {}) {
  const rawToken = randomToken(32);
  const id = newId();
  const now = new Date();
  const expires = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);
  db.prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at, ip_hash, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, userId, sha256Hex(rawToken), expires.toISOString(), now.toISOString(), ipHash, String(userAgent || '').slice(0, 200));
  return { rawToken, expiresAt: expires, maxAgeSeconds: ttlDays * 24 * 60 * 60 };
}

export function getSessionUser(db, rawToken) {
  if (!rawToken) return null;
  const row = db.prepare(`
    SELECT u.id, u.email, u.role, u.created_at, s.expires_at
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?
  `).get(sha256Hex(rawToken), nowIso());
  return row || null;
}

export function destroySession(db, rawToken) {
  if (!rawToken) return;
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256Hex(rawToken));
}

export function purgeExpiredSessions(db) {
  return db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(nowIso()).changes;
}
