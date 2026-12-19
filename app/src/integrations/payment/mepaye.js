import { hmacSha256Hex, timingSafeEqualStr } from '../../lib/crypto.js';

const DEFAULT_BASE_URL = 'https://mepaye.com';

export function verifyMepayeSignature(rawBody, signatureHeader, secret) {
  if (!signatureHeader || !secret) return { valid: false, reason: 'missing_signature' };
  const raw = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody ?? ''), 'utf8');
  const header = String(signatureHeader).trim();
  const match = /^sha256=([0-9a-f]{64})$/i.exec(header);
  if (!match) return { valid: false, reason: 'malformed_header' };
  const expected = hmacSha256Hex(secret, raw);
  if (!timingSafeEqualStr(match[1].toLowerCase(), expected)) {
    return { valid: false, reason: 'signature_mismatch' };
  }
  try {
    return { valid: true, event: JSON.parse(raw.toString('utf8')) };
  } catch {
    return { valid: false, reason: 'invalid_json' };
  }
}

export function normalizeMepayePaymentStatus(payment) {
  const status = String(payment?.payment_status || '').toLowerCase();
  if (status === 'paid') return 'paid';
  if (status === 'failed' || status === 'cancelled' || status === 'expired') return status;
  if (status === 'refunded') return 'refunded';
  return 'pending';
}

function mepayeError(data, status) {
  const providerCode = typeof data?.error?.code === 'string' ? data.error.code : '';
  const code = /^[a-z0-9_]{2,60}$/i.test(providerCode) ? providerCode : 'MEPAYE_API_ERROR';
  const message = typeof data?.error?.message === 'string' && data.error.message
    ? data.error.message
    : 'Erreur de l’API MePAYE';
  const error = new Error(message);
  error.code = code;
  error.httpStatus = status;
  return error;
}

function invalidResponse(detail = 'Réponse MePAYE invalide.') {
  const error = new Error(detail);
  error.code = 'MEPAYE_INVALID_RESPONSE';
  return error;
}

function buildSuccessUrl(config, order) {
  if (!order?.rawToken) return null;
  const base = String(config.appUrl || '').replace(/\/$/, '');
  if (!base) return null;
  const candidate = `${base}/order/${encodeURIComponent(order.rawToken)}?paiement=retour`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  } catch {
    return null;
  }
  return candidate.length <= 500 ? candidate : null;
}

export function createMepayePaymentProvider(config, { fetchImpl = globalThis.fetch } = {}) {
  if (!config?.mepayeApiKey) {
    const error = new Error('Clé API MePAYE manquante.');
    error.code = 'MEPAYE_CONFIG_MISSING';
    throw error;
  }
  const baseUrl = String(config.mepayeBaseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');

  async function request(pathname, { method = 'GET', body = null, idempotencyKey = '' } = {}) {
    const headers = {
      Authorization: `Bearer ${config.mepayeApiKey}`,
      Accept: 'application/json',
    };
    if (body) headers['Content-Type'] = 'application/json';
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
    let response;
    try {
      response = await fetchImpl(`${baseUrl}/api/v1${pathname}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(20000),
      });
    } catch (cause) {
      const error = new Error('Impossible de joindre l’API MePAYE.');
      error.code = 'MEPAYE_NETWORK_ERROR';
      error.causeCode = cause?.code || cause?.name || 'NETWORK';
      throw error;
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) throw mepayeError(data, response.status);
    if (!data || typeof data !== 'object') throw invalidResponse();
    return data;
  }

  return {
    name: 'mepaye',
    demo: false,
    async createCheckout({ order }) {
      if (!Number.isInteger(order.total_cents) || order.total_cents < 100) {
        const error = new Error('Montant inférieur au minimum MePAYE (100 unités mineures).');
        error.code = 'MEPAYE_AMOUNT_TOO_LOW';
        throw error;
      }
      const payload = {
        amount: order.total_cents,
        currency: String(order.currency || 'EUR').toUpperCase(),
        externalReference: order.reference,
        productName: `${order.package_label} — ${order.destination_name}`.slice(0, 120),
        buyer: { email: order.email },
      };
      const successUrl = buildSuccessUrl(config, order);
      if (successUrl) payload.success_url = successUrl;
      const payment = await request('/payments', {
        method: 'POST',
        body: payload,
        idempotencyKey: String(order.id),
      });
      if (!payment.id || typeof payment.id !== 'string') throw invalidResponse();
      let paymentUrl;
      try {
        paymentUrl = new URL(payment.payment_url || '');
      } catch {
        paymentUrl = null;
      }
      if (!paymentUrl || paymentUrl.protocol !== 'https:') throw invalidResponse();
      return { providerRef: payment.id, redirectUrl: payment.payment_url };
    },
    async getPayment(paymentId) {
      if (!paymentId) {
        const error = new Error('Référence de paiement MePAYE manquante.');
        error.code = 'MEPAYE_PAYMENT_ID_MISSING';
        throw error;
      }
      const payment = await request(`/payments/${encodeURIComponent(String(paymentId))}`);
      if (!payment.id || typeof payment.id !== 'string') throw invalidResponse();
      return payment;
    },
    async refund() {
      const error = new Error('L’API publique MePAYE documentée ne propose pas de remboursement automatisé. Effectuez le remboursement depuis le tableau de bord MePAYE.');
      error.code = 'MEPAYE_REFUND_UNSUPPORTED';
      throw error;
    },
  };
}
