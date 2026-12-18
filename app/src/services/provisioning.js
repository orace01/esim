import { newId, nowIso, tx } from '../db.js';
import { encryptJson, decryptJson } from '../lib/crypto.js';
import { getOrderById, getOrderEsim } from './orders.js';

function auditEvent(db, orderId, action, metadata = {}) {
  db.prepare(`
    INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
    VALUES (NULL, 'system', ?, 'order', ?, ?, ?)
  `).run(action, orderId, JSON.stringify(metadata), nowIso());
}

export async function attemptProvisioning(db, config, supplier, orderId) {
  let order = getOrderById(db, orderId);
  if (!order) return null;
  if (!['paid', 'provision_failed'].includes(order.status)) return order;

  const existing = getOrderEsim(db, order.id);
  if (existing) {
    const now = nowIso();
    db.prepare("UPDATE orders SET status = 'provisioned', provisioned_at = COALESCE(provisioned_at, ?), updated_at = ? WHERE id = ?").run(now, now, order.id);
    db.prepare("UPDATE jobs SET status = 'done', updated_at = ? WHERE order_id = ? AND type = 'provision_esim'").run(now, order.id);
    return getOrderById(db, order.id);
  }

  const now = nowIso();
  const claimed = db.prepare(`
    UPDATE orders SET status = 'provisioning', updated_at = ?
    WHERE id = ? AND status IN ('paid', 'provision_failed')
  `).run(now, order.id).changes;
  if (claimed !== 1) return getOrderById(db, order.id);

  db.prepare(`
    INSERT INTO jobs (id, order_id, type, status, attempts, created_at, updated_at)
    VALUES (?, ?, 'provision_esim', 'running', 1, ?, ?)
    ON CONFLICT(order_id, type) DO UPDATE SET status = 'running', attempts = attempts + 1, updated_at = excluded.updated_at
  `).run(newId(), order.id, now, now);
  const pkg = db.prepare('SELECT * FROM packages WHERE id = ?').get(order.package_id);
  try {
    let result = await supplier.findOrderByReference(order.reference);
    if (!result) result = await supplier.orderPackage({ order, pkg });
    const deliveryEnc = encryptJson(result.delivery, config.encryptionKey);
    const doneAt = nowIso();
    tx(db, () => {
      const already = getOrderEsim(db, order.id);
      if (!already) {
        db.prepare(`
          INSERT INTO esims (id, order_id, supplier, supplier_order_id, supplier_sim_id, delivery_enc, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(newId(), order.id, supplier.name, result.supplierOrderId, result.supplierSimId || null, deliveryEnc, doneAt, doneAt);
      }
      db.prepare("UPDATE orders SET status = 'provisioned', provisioned_at = ?, failure_code = NULL, updated_at = ? WHERE id = ?")
        .run(doneAt, doneAt, order.id);
      db.prepare("UPDATE jobs SET status = 'done', last_error_code = NULL, updated_at = ? WHERE order_id = ? AND type = 'provision_esim'")
        .run(doneAt, order.id);
      auditEvent(db, order.id, 'provisioning.succeeded', { reference: order.reference, supplier: supplier.name, supplierOrderId: result.supplierOrderId });
    });
    return getOrderById(db, order.id);
  } catch (error) {
    const code = String(error?.code || 'SUPPLIER_ERROR').slice(0, 60);
    const failedAt = nowIso();
    tx(db, () => {
      db.prepare("UPDATE orders SET status = 'provision_failed', failure_code = ?, updated_at = ? WHERE id = ?").run(code, failedAt, order.id);
      db.prepare("UPDATE jobs SET status = 'failed', last_error_code = ?, updated_at = ? WHERE order_id = ? AND type = 'provision_esim'").run(code, failedAt, order.id);
      auditEvent(db, order.id, 'provisioning.failed', { reference: order.reference, code });
    });
    order = getOrderById(db, order.id);
    order.provisioningErrorCode = code;
    return order;
  }
}

export function readDelivery(db, config, orderId) {
  const esim = getOrderEsim(db, orderId);
  if (!esim) return null;
  const delivery = decryptJson(esim.delivery_enc, config.encryptionKey);
  return { esim, delivery };
}

export function getEsimQrPayload(db, config, orderId) {
  const result = readDelivery(db, config, orderId);
  return result?.delivery?.qrPayload || result?.delivery?.lpa || null;
}
