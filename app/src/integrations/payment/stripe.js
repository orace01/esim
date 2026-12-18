import { hmacSha256Hex, timingSafeEqualStr } from '../../lib/crypto.js';

const STRIPE_API = 'https://api.stripe.com/v1';

async function stripeRequest(config, path, { method = 'POST', params = null, idempotencyKey = '' } = {}) {
  const headers = {
    Authorization: `Bearer ${config.stripeSecretKey}`,
    'Content-Type': 'application/x-www-form-urlencoded',
  };
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const response = await fetch(`${STRIPE_API}${path}`, {
    method,
    headers,
    body: params ? params.toString() : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.error?.message || 'Erreur Stripe');
    error.code = 'STRIPE_API_ERROR';
    error.status = response.status;
    error.type = data?.error?.type || 'unknown';
    throw error;
  }
  return data;
}

export function verifyStripeSignature(rawBody, signatureHeader, secret, { toleranceSeconds = 300, nowSeconds = Math.floor(Date.now() / 1000) } = {}) {
  if (!signatureHeader || !secret) return { valid: false, reason: 'missing_signature' };
  const parts = String(signatureHeader).split(',').map((part) => part.trim().split('='));
  const timestampPart = parts.find(([k]) => k === 't');
  const signatures = parts.filter(([k]) => k === 'v1').map(([, v]) => v);
  const timestamp = Number(timestampPart?.[1]);
  if (!Number.isFinite(timestamp) || signatures.length === 0) return { valid: false, reason: 'malformed_header' };
  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) return { valid: false, reason: 'timestamp_outside_tolerance' };
  const expected = hmacSha256Hex(secret, `${timestamp}.${rawBody}`);
  const matched = signatures.some((sig) => timingSafeEqualStr(sig, expected));
  if (!matched) return { valid: false, reason: 'signature_mismatch' };
  try {
    return { valid: true, event: JSON.parse(rawBody) };
  } catch {
    return { valid: false, reason: 'invalid_json' };
  }
}

export function createStripePaymentProvider(config) {
  return {
    name: 'stripe',
    demo: false,
    async createCheckout({ order }) {
      const params = new URLSearchParams();
      params.set('mode', 'payment');
      params.set('success_url', `${config.appUrl}/order/${encodeURIComponent(order.rawToken || '')}?paid=1`);
      params.set('cancel_url', `${config.appUrl}/esim/${encodeURIComponent(order.destination_slug)}?cancelled=1`);
      params.set('customer_email', order.email);
      params.set('client_reference_id', order.reference);
      params.set('metadata[order_id]', order.id);
      params.set('metadata[order_reference]', order.reference);
      params.set('line_items[0][quantity]', '1');
      params.set('line_items[0][price_data][currency]', order.currency.toLowerCase());
      params.set('line_items[0][price_data][unit_amount]', String(order.total_cents));
      params.set('line_items[0][price_data][product_data][name]', `${order.package_label} — ${order.destination_name}`);
      const session = await stripeRequest(config, '/checkout/sessions', { params, idempotencyKey: `order-${order.id}` });
      return { providerRef: session.id, redirectUrl: session.url };
    },
    async refund({ order, payment }) {
      if (!payment?.provider_payment_ref) {
        const error = new Error('Référence de paiement Stripe introuvable pour le remboursement.');
        error.code = 'STRIPE_REFUND_REF_MISSING';
        throw error;
      }
      const params = new URLSearchParams();
      params.set('payment_intent', payment.provider_payment_ref);
      params.set('reason', 'requested_by_customer');
      params.set('metadata[order_id]', order.id);
      const refund = await stripeRequest(config, '/refunds', { params, idempotencyKey: `refund-${order.id}` });
      return { providerRef: refund.id, status: refund.status === 'succeeded' ? 'succeeded' : 'pending' };
    },
  };
}
