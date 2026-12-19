import { newId, nowIso, tx } from '../db.js';
import { sha256Hex } from '../lib/crypto.js';
import { normalizeMepayePaymentStatus } from '../integrations/payment/mepaye.js';
import { getOrderById, getOrderPayments } from './orders.js';
import { isAdmin } from './auth.js';

function logEvent(db, { provider, eventId, eventType, orderId, payloadHash, signatureValid, processed, errorCode }) {
  const id = newId();
  const result = db.prepare(`
    INSERT OR IGNORE INTO payment_events (id, provider, event_id, event_type, order_id, payload_hash, signature_valid, processed, error_code, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, provider, eventId, eventType, orderId || null, payloadHash || '', signatureValid ? 1 : 0, processed ? 1 : 0, errorCode || null, nowIso());
  return result.changes > 0;
}

export async function initiatePayment(db, config, provider, order, rawToken) {
  const checkout = await provider.createCheckout({ order: { ...order, rawToken } });
  const now = nowIso();
  tx(db, () => {
    db.prepare("UPDATE payments SET provider_ref = ?, status = 'pending', updated_at = ? WHERE order_id = ? AND status = 'created'")
      .run(checkout.providerRef, now, order.id);
    db.prepare('UPDATE orders SET payment_ref = ?, updated_at = ? WHERE id = ?').run(checkout.providerRef, now, order.id);
  });
  return checkout;
}

export function settlePayment(db, {
  provider,
  providerRef,
  orderId,
  eventId,
  eventType = 'payment.succeeded',
  amountCents,
  currency,
  paymentIntentRef = null,
  payloadHash = '',
  signatureValid = true,
}) {
  const now = nowIso();
  const inserted = logEvent(db, {
    provider, eventId, eventType, orderId, payloadHash, signatureValid, processed: false, errorCode: null,
  });
  if (!inserted) return { duplicate: true };

  if (!signatureValid) {
    db.prepare("UPDATE payment_events SET error_code = 'INVALID_SIGNATURE' WHERE provider = ? AND event_id = ?").run(provider, eventId);
    throw Object.assign(new Error('Signature de paiement invalide.'), { code: 'INVALID_SIGNATURE' });
  }

  const payment = db.prepare(`
    SELECT * FROM payments WHERE provider = ? AND (provider_ref = ? OR order_id = ?)
    ORDER BY created_at DESC LIMIT 1
  `).get(provider, providerRef || '', orderId || '');
  if (!payment) {
    db.prepare("UPDATE payment_events SET error_code = 'PAYMENT_NOT_FOUND' WHERE provider = ? AND event_id = ?").run(provider, eventId);
    throw Object.assign(new Error('Paiement introuvable.'), { code: 'PAYMENT_NOT_FOUND' });
  }
  const order = getOrderById(db, payment.order_id);
  if (!order || order.payment_provider !== provider) {
    db.prepare("UPDATE payment_events SET error_code = 'ORDER_PROVIDER_MISMATCH' WHERE provider = ? AND event_id = ?").run(provider, eventId);
    throw Object.assign(new Error('Commande ou fournisseur incohérent.'), { code: 'ORDER_PROVIDER_MISMATCH' });
  }
  const settledCurrency = String(currency || '').toUpperCase();
  if (Number(amountCents) !== order.total_cents || settledCurrency !== order.currency) {
    db.prepare("UPDATE payment_events SET error_code = 'AMOUNT_MISMATCH' WHERE provider = ? AND event_id = ?").run(provider, eventId);
    throw Object.assign(new Error('Montant ou devise non conformes à la commande.'), { code: 'AMOUNT_MISMATCH' });
  }

  const result = tx(db, () => {
    const freshOrder = getOrderById(db, order.id);
    if (freshOrder.status !== 'pending_payment') {
      db.prepare('UPDATE payment_events SET processed = 1, order_id = ? WHERE provider = ? AND event_id = ?').run(order.id, provider, eventId);
      return { alreadyProcessed: true, order: freshOrder };
    }
    db.prepare(`
      UPDATE payments SET status = 'paid', provider_payment_ref = COALESCE(?, provider_payment_ref), updated_at = ?
      WHERE id = ?
    `).run(paymentIntentRef || null, now, payment.id);
    db.prepare("UPDATE orders SET status = 'paid', paid_at = ?, failure_code = NULL, updated_at = ? WHERE id = ? AND status = 'pending_payment'")
      .run(now, now, order.id);
    db.prepare(`
      INSERT INTO jobs (id, order_id, type, status, attempts, created_at, updated_at)
      VALUES (?, ?, 'provision_esim', 'queued', 0, ?, ?)
      ON CONFLICT(order_id, type) DO NOTHING
    `).run(newId(), order.id, now, now);
    db.prepare(`
      INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
      VALUES (NULL, 'system', 'payment.confirmed', 'order', ?, ?, ?)
    `).run(order.id, JSON.stringify({ provider, providerRef, amountCents: order.total_cents, currency: order.currency }), now);
    db.prepare('UPDATE payment_events SET processed = 1, order_id = ? WHERE provider = ? AND event_id = ?').run(order.id, provider, eventId);
    return { newlyPaid: true, order: getOrderById(db, order.id) };
  });
  return result;
}

export function markPaymentFailed(db, { provider, providerRef, eventId, eventType, payloadHash = '' }) {
  const inserted = logEvent(db, { provider, eventId, eventType, orderId: null, payloadHash, signatureValid: true, processed: false, errorCode: null });
  if (!inserted) return { duplicate: true };
  const payment = db.prepare('SELECT * FROM payments WHERE provider = ? AND provider_ref = ?').get(provider, providerRef);
  if (!payment) return { ignored: true };
  const now = nowIso();
  tx(db, () => {
    db.prepare("UPDATE payments SET status = 'failed', updated_at = ? WHERE id = ? AND status IN ('created','pending')").run(now, payment.id);
    db.prepare("UPDATE orders SET status = 'cancelled', failure_code = 'PAYMENT_FAILED', updated_at = ? WHERE id = ? AND status = 'pending_payment'").run(now, payment.order_id);
    db.prepare('UPDATE payment_events SET processed = 1, order_id = ? WHERE provider = ? AND event_id = ?').run(payment.order_id, provider, eventId);
  });
  return { failed: true, orderId: payment.order_id };
}

export async function confirmFixturePayment(db, config, providerRef) {
  if (config.production || !config.allowFixturePayments || config.paymentProvider !== 'fixture') {
    throw Object.assign(new Error('Paiement de démonstration indisponible.'), { code: 'FIXTURE_DISABLED' });
  }
  const payment = db.prepare("SELECT * FROM payments WHERE provider = 'fixture' AND provider_ref = ?").get(String(providerRef || ''));
  if (!payment) throw Object.assign(new Error('Paiement de démonstration introuvable.'), { code: 'PAYMENT_NOT_FOUND' });
  const order = getOrderById(db, payment.order_id);
  if (payment.status === 'paid' && order.status !== 'pending_payment') return { alreadyPaid: true, order };
  if (order.status !== 'pending_payment' || payment.status !== 'pending') {
    throw Object.assign(new Error('Cette commande n’est plus en attente de paiement.'), { code: 'INVALID_STATE' });
  }
  return settlePayment(db, {
    provider: 'fixture',
    providerRef,
    orderId: order.id,
    eventId: `fixture-${providerRef}-paid`,
    eventType: 'fixture.payment_succeeded',
    amountCents: order.total_cents,
    currency: order.currency,
    payloadHash: 'fixture',
    signatureValid: true,
  });
}

export async function syncMepayePayment(db, config, provider, { paymentId = null, orderId = null } = {}) {
  const payment = paymentId
    ? db.prepare("SELECT * FROM payments WHERE provider = 'mepaye' AND provider_ref = ?").get(String(paymentId))
    : db.prepare("SELECT * FROM payments WHERE provider = 'mepaye' AND order_id = ? ORDER BY created_at DESC LIMIT 1").get(String(orderId || ''));
  if (!payment) {
    throw Object.assign(new Error('Paiement MePAYE introuvable.'), { code: 'PAYMENT_NOT_FOUND' });
  }
  const order = getOrderById(db, payment.order_id);
  if (!order || order.payment_provider !== 'mepaye') {
    throw Object.assign(new Error('Commande ou fournisseur incohérent.'), { code: 'ORDER_PROVIDER_MISMATCH' });
  }
  if (order.status !== 'pending_payment') {
    return { status: order.status, alreadyProcessed: true, order };
  }
  if (!payment.provider_ref) {
    return { status: 'pending', order };
  }
  const remote = await provider.getPayment(payment.provider_ref);
  if (!remote || String(remote.id || '') !== String(payment.provider_ref)) {
    throw Object.assign(new Error('Identifiant de paiement MePAYE incohérent.'), { code: 'PAYMENT_ID_MISMATCH' });
  }
  if (String(remote.externalReference || '') !== String(order.reference)) {
    throw Object.assign(new Error('Référence de commande incohérente avec MePAYE.'), { code: 'REFERENCE_MISMATCH' });
  }
  if (config.production && remote.test === true) {
    throw Object.assign(new Error('Paiement MePAYE de test refusé en production.'), { code: 'TEST_PAYMENT_IN_PRODUCTION' });
  }
  const status = normalizeMepayePaymentStatus(remote);
  const payloadHash = sha256Hex(JSON.stringify(remote));
  if (status === 'paid') {
    const result = await settlePayment(db, {
      provider: 'mepaye',
      providerRef: payment.provider_ref,
      orderId: order.id,
      eventId: `mepaye-${payment.provider_ref}-paid`,
      eventType: 'mepaye.payment_succeeded',
      amountCents: remote.amount,
      currency: remote.currency,
      payloadHash,
      signatureValid: true,
    });
    return { ...result, status: getOrderById(db, order.id).status };
  }
  if (status === 'failed' || status === 'cancelled' || status === 'expired') {
    const result = markPaymentFailed(db, {
      provider: 'mepaye',
      providerRef: payment.provider_ref,
      eventId: `mepaye-${payment.provider_ref}-${status}`,
      eventType: `mepaye.payment_${status}`,
      payloadHash,
    });
    return { ...result, status: getOrderById(db, order.id).status };
  }
  return { status: 'pending', paymentStatus: status, order };
}

export async function reconcilePendingMepayePayments(db, config, provider, { limit = 25 } = {}) {
  const summary = { examined: 0, paid: 0, failed: 0, pending: 0, errors: 0 };
  if (config.paymentProvider !== 'mepaye') return summary;
  const rows = db.prepare(`
    SELECT p.provider_ref, p.order_id
    FROM payments p JOIN orders o ON o.id = p.order_id
    WHERE p.provider = 'mepaye' AND p.status IN ('created', 'pending')
      AND p.provider_ref IS NOT NULL AND o.status = 'pending_payment'
    ORDER BY o.created_at ASC LIMIT ?
  `).all(Math.min(Math.max(Number(limit) || 25, 1), 100));
  summary.examined = rows.length;
  for (const row of rows) {
    try {
      const result = await syncMepayePayment(db, config, provider, { paymentId: row.provider_ref });
      if (result.newlyPaid) summary.paid += 1;
      else if (result.failed) summary.failed += 1;
      else summary.pending += 1;
    } catch {
      summary.errors += 1;
    }
  }
  return summary;
}

export async function refundOrder(db, config, provider, actor, orderId, confirmation) {
  if (!isAdmin(actor)) throw Object.assign(new Error('Action réservée aux administrateurs.'), { code: 'FORBIDDEN' });
  const order = getOrderById(db, orderId);
  if (!order) throw Object.assign(new Error('Commande introuvable.'), { code: 'NOT_FOUND' });
  if (!['paid', 'provision_failed', 'provisioned'].includes(order.status)) {
    throw Object.assign(new Error('Cette commande ne peut pas être remboursée dans son état actuel.'), { code: 'INVALID_STATE' });
  }
  if (String(confirmation || '').trim() !== order.reference) {
    throw Object.assign(new Error('Saisissez exactement la référence de la commande pour confirmer le remboursement.'), { code: 'CONFIRMATION_MISMATCH' });
  }
  const payments = getOrderPayments(db, order.id);
  const payment = payments.find((p) => p.status === 'paid') || payments.find((p) => p.status === 'refunded');
  if (!payment) throw Object.assign(new Error('Aucun paiement encaissé à rembourser.'), { code: 'NO_PAYMENT' });
  const previousOrderStatus = order.status;
  const previousPaymentStatus = payment.status;
  const now = nowIso();
  tx(db, () => {
    db.prepare("UPDATE orders SET status = 'refund_pending', updated_at = ? WHERE id = ?").run(now, order.id);
    db.prepare("UPDATE payments SET status = 'refund_pending', updated_at = ? WHERE id = ?").run(now, payment.id);
    db.prepare(`
      INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
      VALUES (?, ?, 'order.refund_requested', 'order', ?, ?, ?)
    `).run(actor.id, actor.role, order.id, JSON.stringify({ reference: order.reference }), now);
  });
  try {
    const refund = await provider.refund({ order, payment });
    const doneAt = nowIso();
    tx(db, () => {
      db.prepare("UPDATE payments SET status = 'refunded', updated_at = ? WHERE id = ?").run(doneAt, payment.id);
      db.prepare("UPDATE orders SET status = 'refunded', refunded_at = ?, updated_at = ? WHERE id = ?").run(doneAt, doneAt, order.id);
      db.prepare(`
        INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
        VALUES (?, ?, 'order.refunded', 'order', ?, ?, ?)
      `).run(actor.id, actor.role, order.id, JSON.stringify({ reference: order.reference, refundRef: refund.providerRef, status: refund.status }), doneAt);
    });
    return { order: getOrderById(db, order.id), refund };
  } catch (error) {
    const failedAt = nowIso();
    tx(db, () => {
      db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(previousOrderStatus, failedAt, order.id);
      db.prepare('UPDATE payments SET status = ?, updated_at = ? WHERE id = ?').run(previousPaymentStatus, failedAt, payment.id);
      db.prepare(`
        INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
        VALUES (?, ?, 'order.refund_failed', 'order', ?, ?, ?)
      `).run(actor.id, actor.role, order.id, JSON.stringify({ code: error.code || 'REFUND_FAILED' }), failedAt);
    });
    throw error;
  }
}
