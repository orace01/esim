import { newId, nowIso, tx } from '../db.js';
import { randomToken } from '../lib/crypto.js';
import { EMAIL_RE, normalizeEmail, isStaff } from './auth.js';

const CATEGORIES = ['general', 'commande', 'installation', 'remboursement', 'autre'];

export function createSupportTicket(db, { email, orderReference = '', category = 'general', subject, message, userId = null }) {
  const normalized = normalizeEmail(email);
  if (!EMAIL_RE.test(normalized)) throw Object.assign(new Error('E-mail invalide.'), { code: 'INVALID_EMAIL' });
  const subj = String(subject || '').trim().slice(0, 150);
  const msg = String(message || '').trim().slice(0, 4000);
  if (subj.length < 3) throw Object.assign(new Error('Objet trop court.'), { code: 'INVALID_SUBJECT' });
  if (msg.length < 10) throw Object.assign(new Error('Message trop court (10 caractères minimum).'), { code: 'INVALID_MESSAGE' });
  const cat = CATEGORIES.includes(category) ? category : 'general';
  const reference = `SUP-${newId().slice(0, 8).toUpperCase()}`;
  const now = nowIso();
  db.prepare(`
    INSERT INTO support_tickets (id, reference, user_id, email, order_reference, category, subject, message, status, priority, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', 'normal', ?, ?)
  `).run(newId(), reference, userId, normalized, String(orderReference || '').trim().slice(0, 40) || null, cat, subj, msg, now, now);
  return { reference };
}

export function listTickets(db, { status = '' } = {}) {
  if (status) return db.prepare('SELECT * FROM support_tickets WHERE status = ? ORDER BY created_at DESC LIMIT 200').all(status);
  return db.prepare('SELECT * FROM support_tickets ORDER BY created_at DESC LIMIT 200').all();
}

export function updateTicket(db, actor, ticketId, { status, priority }) {
  if (!isStaff(actor)) throw Object.assign(new Error('Action non autorisée.'), { code: 'FORBIDDEN' });
  const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId);
  if (!ticket) throw Object.assign(new Error('Demande introuvable.'), { code: 'NOT_FOUND' });
  const nextStatus = ['open', 'pending', 'resolved', 'closed'].includes(status) ? status : ticket.status;
  const nextPriority = ['low', 'normal', 'high'].includes(priority) ? priority : ticket.priority;
  const now = nowIso();
  tx(db, () => {
    db.prepare('UPDATE support_tickets SET status = ?, priority = ?, updated_at = ? WHERE id = ?').run(nextStatus, nextPriority, now, ticketId);
    db.prepare(`
      INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
      VALUES (?, ?, 'support.updated', 'support_ticket', ?, ?, ?)
    `).run(actor.id, actor.role, ticketId, JSON.stringify({ from: { status: ticket.status, priority: ticket.priority }, to: { status: nextStatus, priority: nextPriority } }), now);
  });
  return db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId);
}
