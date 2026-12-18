import { SupplierError } from './fixture.js';

export function stripHtml(html) {
  return String(html || '')
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, ' ')
    .replace(/<\s*br\s*\/?\s*>/gi, '\n')
    .replace(/<\s*\/\s*(p|div|li|tr|h[1-6])\s*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim();
}

function parseSims(data) {
  const sims = Array.isArray(data?.sims) ? data.sims : [];
  return sims;
}

export function mapAiraloOrderResponse(payload) {
  const data = payload?.data;
  if (!data || !Array.isArray(data.sims) || data.sims.length === 0) {
    throw new SupplierError('Réponse de commande Airalo sans eSIM.', 'SUPPLIER_BAD_RESPONSE');
  }
  const sim = data.sims[0];
  const lpa = sim.qrcode || [sim.lpa, sim.matching_id].filter(Boolean).join('$');
  const manual = stripHtml(data.manual_installation || data.qrcode_installation || '');
  return {
    supplierOrderId: String(data.id),
    supplierSimId: sim.id !== undefined ? String(sim.id) : null,
    delivery: {
      provider: 'airalo',
      demo: false,
      iccid: sim.iccid || null,
      lpa: lpa || null,
      qrPayload: sim.qrcode || lpa || null,
      smdpAddress: sim.lpa || null,
      matchingId: sim.matching_id || null,
      activationCode: sim.matching_id || null,
      manualInstructions: manual,
      directAppleUrl: sim.direct_apple_installation_url || null,
      directAndroidUrl: sim.direct_android_installation_url || null,
      airaloOrderCode: data.code || null,
      validityDays: data.validity ?? null,
      dataLabel: data.data || null,
      note: 'eSIM fournie par le partenaire Airalo. Consultez les instructions avant l’installation.',
    },
  };
}

export function createAiraloSupplier(config, { fetchImpl = fetch, now = () => Date.now() } = {}) {
  let cachedToken = null;
  let cachedUntil = 0;

  async function getToken(force = false) {
    if (!force && cachedToken && now() < cachedUntil) return cachedToken;
    const body = new URLSearchParams();
    body.set('client_id', config.airaloClientId);
    body.set('client_secret', config.airaloClientSecret);
    body.set('grant_type', 'client_credentials');
    let response;
    try {
      response = await fetchImpl(`${config.airaloBaseUrl}/v2/token`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new SupplierError('Connexion Airalo impossible.', 'SUPPLIER_NETWORK_ERROR');
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload?.data?.access_token) {
      throw new SupplierError('Authentification Airalo refusée.', 'SUPPLIER_AUTH_ERROR');
    }
    const expiresIn = Number(payload.data.expires_in) || 3600;
    cachedToken = payload.data.access_token;
    cachedUntil = now() + Math.max(60, expiresIn - 120) * 1000;
    return cachedToken;
  }

  async function apiFetch(path, options = {}, retryAuth = true) {
    const token = await getToken();
    let response;
    try {
      response = await fetchImpl(`${config.airaloBaseUrl}${path}`, {
        ...options,
        headers: {
          Accept: 'application/json',
          ...(options.headers || {}),
          Authorization: `Bearer ${token}`,
        },
        signal: AbortSignal.timeout(options.timeoutMs || 30000),
      });
    } catch (error) {
      if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
        throw new SupplierError('Délai dépassé lors de l’appel Airalo.', 'SUPPLIER_TIMEOUT');
      }
      throw new SupplierError('Connexion Airalo impossible.', 'SUPPLIER_NETWORK_ERROR');
    }
    if (response.status === 401 && retryAuth) {
      cachedToken = null;
      cachedUntil = 0;
      return apiFetch(path, options, false);
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const code = response.status === 422 ? 'SUPPLIER_REJECTED' : 'SUPPLIER_HTTP_ERROR';
      throw new SupplierError(`Erreur API Airalo (${response.status}).`, code);
    }
    return payload;
  }

  return {
    name: 'airalo',
    demo: false,
    async getToken() {
      return getToken();
    },
    async findOrderByReference(reference) {
      const query = new URLSearchParams();
      query.set('filter[description]', reference);
      query.set('limit', '10');
      const payload = await apiFetch(`/v2/orders?${query.toString()}`, { method: 'GET' });
      const rows = Array.isArray(payload?.data) ? payload.data : [];
      const exact = rows.find((row) => row?.description === reference);
      if (!exact) return null;
      let full = exact;
      if (!Array.isArray(full.sims) || full.sims.length === 0) {
        const detail = await apiFetch(`/v2/orders/${encodeURIComponent(String(exact.id))}?include=sims`, { method: 'GET' });
        full = detail?.data || exact;
      }
      return mapAiraloOrderResponse({ data: full });
    },
    async orderPackage({ order, pkg }) {
      const form = new FormData();
      form.set('quantity', '1');
      form.set('package_id', pkg.supplier_package_id);
      form.set('type', 'sim');
      form.set('description', order.reference);
      if (config.airaloBrandSettingsName) form.set('brand_settings_name', config.airaloBrandSettingsName);
      const payload = await apiFetch('/v2/orders', {
        method: 'POST',
        headers: { 'Accept-Language': config.airaloLanguage || 'fr' },
        body: form,
        timeoutMs: 30000,
      });
      return mapAiraloOrderResponse(payload);
    },
    async fetchPackagesPage({ page = 1, limit = 200 } = {}) {
      const query = new URLSearchParams();
      query.set('limit', String(limit));
      query.set('page', String(page));
      return apiFetch(`/v2/packages?${query.toString()}`, {
        method: 'GET',
        headers: { 'Accept-Language': config.airaloLanguage || 'fr' },
      });
    },
  };
}

export { parseSims };
