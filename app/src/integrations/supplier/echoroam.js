import { SupplierError } from './fixture.js';
import { hmacSha256Hex, timingSafeEqualStr } from '../../lib/crypto.js';

const ECHOROAM_MANUAL_INSTRUCTIONS = [
  'Vérifiez que votre téléphone est compatible eSIM et désimlocké, puis connectez-vous au Wi-Fi.',
  'Sur iPhone : Réglages > Données cellulaires > Ajouter une eSIM (ou utilisez le bouton d’installation).',
  'Sur Android : Paramètres > Réseau et Internet > SIM > Ajouter une eSIM.',
  'Scannez le QR code, ou saisissez manuellement l’adresse SM-DP+ et le code d’activation affichés ci-dessus.',
  'Installez l’eSIM avant le départ, puis activez-la à l’arrivée.',
].join('\n');

function safeHttpsUrl(value) {
  const url = String(value || '').trim();
  return /^https:\/\/[^\s]+$/i.test(url) ? url : null;
}

export function parseEchoRoamLpa(value) {
  const lpa = String(value || '').trim();
  if (!lpa) return { lpa: null, smdpAddress: null, matchingId: null };
  const parts = lpa.split('$');
  if (parts.length >= 3 && /^LPA:/i.test(parts[0])) {
    return {
      lpa,
      smdpAddress: parts[1] || null,
      matchingId: parts.slice(2).join('$') || null,
    };
  }
  return { lpa, smdpAddress: null, matchingId: null };
}

function firstObject(...values) {
  for (const value of values) {
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  }
  return {};
}

export function mapEchoRoamSimResponse(payload, { validityDays = null, dataLabel = null } = {}) {
  const order = payload?.success !== undefined || payload?.obj !== undefined ? (payload.obj || {}) : (payload || {});
  if (!order || typeof order !== 'object' || Array.isArray(order)) {
    throw new SupplierError('Réponse de commande EchoRoam invalide.', 'SUPPLIER_BAD_RESPONSE');
  }
  const sim = firstObject(order.esim, Array.isArray(order.esimList) ? order.esimList[0] : null, order);
  const status = String(order.status || sim.esimStatus || '').trim().toLowerCase();
  if (['failed', 'failure', 'error', 'cancelled', 'canceled', 'refunded', 'expired'].includes(status)) {
    throw new SupplierError('La commande EchoRoam a échoué.', 'SUPPLIER_ORDER_FAILED');
  }
  if (['pending', 'processing', 'created', 'unfulfilled', 'waiting'].includes(status)) {
    throw new SupplierError('La commande EchoRoam est encore en préparation.', 'SUPPLIER_PENDING');
  }

  const iccid = String(sim.iccid || order.iccid || '').trim();
  const smdpAddressRaw = sim.smdpAddress || sim.smdp_address || order.smdpAddress || null;
  const activationCodeRaw = sim.activationCode || sim.activation_code || order.activationCode || null;
  let lpa = sim.ac || sim.lpa || order.ac || order.lpa || null;
  if (!lpa && smdpAddressRaw && activationCodeRaw && !/^LPA:/i.test(String(activationCodeRaw))) {
    lpa = `LPA:1$${smdpAddressRaw}$${activationCodeRaw}`;
  }
  const parsed = parseEchoRoamLpa(lpa);
  const providerQrCodeUrl = safeHttpsUrl(sim.qrCodeUrl || order.qrCodeUrl);
  const installUrl = safeHttpsUrl(sim.shortUrl || order.shortUrl);
  if (!iccid || (!parsed.lpa && !providerQrCodeUrl && !installUrl)) {
    throw new SupplierError('Réponse EchoRoam sans eSIM exploitable.', 'SUPPLIER_BAD_RESPONSE');
  }

  const instructions = [...ECHOROAM_MANUAL_INSTRUCTIONS.split('\n')];
  if (installUrl) instructions.push(`Lien d’installation fournisseur : ${installUrl}`);
  if (providerQrCodeUrl) instructions.push(`QR code fournisseur : ${providerQrCodeUrl}`);

  return {
    supplierOrderId: String(order.orderNo || order.orderId || iccid),
    supplierSimId: iccid,
    delivery: {
      provider: 'echoroam',
      demo: false,
      iccid,
      lpa: parsed.lpa,
      qrPayload: parsed.lpa,
      smdpAddress: parsed.smdpAddress || smdpAddressRaw || null,
      matchingId: parsed.matchingId || activationCodeRaw || null,
      activationCode: activationCodeRaw || parsed.matchingId || null,
      apn: sim.apn || order.apn || null,
      providerQrCodeUrl,
      installUrl,
      manualInstructions: instructions.join('\n'),
      directAppleUrl: safeHttpsUrl(sim.directAppleUrl || sim.direct_apple_installation_url || order.directAppleUrl),
      directAndroidUrl: safeHttpsUrl(sim.directAndroidUrl || sim.direct_android_installation_url || order.directAndroidUrl),
      packageCode: order.packageCode || sim.packageCode || null,
      validityDays: validityDays !== null && validityDays !== undefined ? Number(validityDays) : (Number(order.duration) || null),
      dataLabel: dataLabel ? String(dataLabel) : (order.planName || order.name || null),
      note: 'eSIM fournie par le partenaire EchoRoam. Installez-la avec le Wi-Fi, puis activez-la à l’arrivée.',
    },
  };
}

function errorMessage(payload) {
  const raw = payload?.errorMsg || payload?.message || payload?.error || '';
  return String(raw).replace(/\s+/g, ' ').trim().slice(0, 200);
}

function mapApiError(status, payload) {
  const upstreamCode = String(payload?.errorCode || payload?.code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const detail = errorMessage(payload);
  if (status === 401 || status === 403 || upstreamCode === 'UNAUTHORIZED' || upstreamCode === 'SUSPENDED') {
    const authError = new SupplierError('Authentification EchoRoam refusée.', 'SUPPLIER_AUTH_ERROR');
    authError.upstreamStatus = status;
    authError.upstreamCode = upstreamCode || null;
    return authError;
  }
  if (upstreamCode) {
    return new SupplierError(
      `Erreur API EchoRoam (${upstreamCode})${detail ? ` : ${detail}` : ''}.`,
      `SUPPLIER_${upstreamCode}`.slice(0, 60),
    );
  }
  const code = status === 404
    ? 'SUPPLIER_NOT_FOUND'
    : (status === 400 || status === 402 || status === 409 || status === 422 ? 'SUPPLIER_REJECTED' : 'SUPPLIER_HTTP_ERROR');
  return new SupplierError(`Erreur API EchoRoam (${status})${detail ? ` : ${detail}` : ''}.`, code);
}

export function verifyEchoRoamSignature(rawBody, header, secret, { toleranceSeconds = 300, nowMs = Date.now() } = {}) {
  if (!secret) return { valid: false, reason: 'missing_secret' };
  const raw = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody ?? '');
  const entries = String(header || '').split(',').map((part) => part.trim()).filter(Boolean);
  const timestamps = [];
  const signatures = [];
  for (const entry of entries) {
    const eq = entry.indexOf('=');
    if (eq <= 0) continue;
    const key = entry.slice(0, eq).trim();
    const value = entry.slice(eq + 1).trim();
    if (key === 't') timestamps.push(value);
    if (key === 'v1') signatures.push(value.toLowerCase());
  }
  if (timestamps.length !== 1 || signatures.length === 0) return { valid: false, reason: 'missing_signature' };
  const timestamp = timestamps[0];
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowMs / 1000 - ts) > toleranceSeconds) {
    return { valid: false, reason: 'timestamp_out_of_range' };
  }
  const expected = hmacSha256Hex(secret, `${timestamp}.${raw}`);
  const valid = signatures.some((candidate) => timingSafeEqualStr(expected, candidate));
  return valid ? { valid: true, timestamp } : { valid: false, reason: 'signature_mismatch' };
}

export function createEchoRoamSupplier(config, { fetchImpl = fetch } = {}) {
  const baseUrl = String(config.echoroamBaseUrl || 'https://echoroam.com/api/open/v1').replace(/\/$/, '');
  const apiKey = String(config.echoroamApiKey || '');

  function buildUrl(path, query = {}) {
    const url = new URL(`${baseUrl}${path}`);
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue;
      url.searchParams.set(key, String(value));
    }
    return url.toString();
  }

  async function apiFetch(path, { method = 'GET', body = undefined, query = {}, timeoutMs = 30000 } = {}) {
    if (!apiKey) {
      throw new SupplierError('Clé API EchoRoam manquante.', 'SUPPLIER_AUTH_ERROR');
    }
    let response;
    try {
      response = await fetchImpl(buildUrl(path, query), {
        method,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'TrekSIM/1.0 (+https://treksim.treksim.workers.dev)',
          Authorization: `Bearer ${apiKey}`,
          ...(config.echoroamRelayToken ? { 'X-Relay-Token': String(config.echoroamRelayToken) } : {}),
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
        throw new SupplierError('Délai dépassé lors de l’appel EchoRoam.', 'SUPPLIER_TIMEOUT');
      }
      throw new SupplierError('Connexion EchoRoam impossible.', 'SUPPLIER_NETWORK_ERROR');
    }

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    if (!response.ok || payload?.success === false) {
      throw mapApiError(response.status, payload || {});
    }
    if (!payload || typeof payload !== 'object' || !('success' in payload) || !('obj' in payload)) {
      throw new SupplierError('Réponse EchoRoam inattendue.', 'SUPPLIER_BAD_RESPONSE');
    }
    return payload.obj;
  }

  async function fetchPackageListPage({ page = 1, pageSize = 1000, locationCode = '', packageCode = '' } = {}) {
    const body = { pageNum: page, pageSize };
    if (locationCode) body.locationCode = String(locationCode);
    if (packageCode) body.packageCode = String(packageCode);
    const obj = await apiFetch('/package/list', { method: 'POST', body });
    if (!obj || typeof obj !== 'object' || !Array.isArray(obj.packageList)) {
      throw new SupplierError('Réponse EchoRoam sans liste de forfaits.', 'SUPPLIER_BAD_RESPONSE');
    }
    return obj;
  }

  async function fetchPlans({ pageSize = 1000, maxPages = 50 } = {}) {
    const plans = [];
    let page = 1;
    while (page <= maxPages) {
      const obj = await fetchPackageListPage({ page, pageSize });
      const rows = obj.packageList;
      plans.push(...rows);
      const total = Number(obj.total);
      if (rows.length === 0) break;
      if (Number.isFinite(total) && total > 0 && plans.length >= total) break;
      if (rows.length < pageSize) break;
      page += 1;
    }
    return plans;
  }

  async function queryEsim({ orderNo = '', orderId = '', iccid = '', transactionId = '' } = {}) {
    const body = {};
    if (orderNo) body.orderNo = String(orderNo);
    if (orderId) body.orderId = String(orderId);
    if (iccid) body.iccid = String(iccid);
    if (transactionId) body.transactionId = String(transactionId);
    if (Object.keys(body).length === 0) {
      throw new SupplierError('Identifiant EchoRoam manquant pour la requête de suivi.', 'SUPPLIER_BAD_RESPONSE');
    }
    return apiFetch('/esim/query', { method: 'POST', body });
  }

  function identifierBody({ iccid = '', orderNo = '', orderId = '' } = {}) {
    if (iccid) return { iccid: String(iccid) };
    if (orderNo) return { orderNo: String(orderNo) };
    if (orderId) return { orderId: String(orderId) };
    throw new SupplierError('Identifiant EchoRoam manquant.', 'SUPPLIER_BAD_RESPONSE');
  }

  return {
    name: 'echoroam',
    demo: false,
    fetchPackageListPage,
    fetchPlans,
    queryEsim,
    async fetchBalance() {
      const obj = await apiFetch('/balance', { method: 'GET' });
      const balanceUnits = Number(obj?.balance);
      const balanceUsd = Number(obj?.balanceUsd ?? (Number.isFinite(balanceUnits) ? balanceUnits / 10000 : NaN));
      return {
        balanceUsd: Number.isFinite(balanceUsd) ? balanceUsd : null,
        balanceUnits: Number.isFinite(balanceUnits) ? balanceUnits : null,
        currency: obj?.currencyCode || obj?.currency || 'USD',
      };
    },
    async findOrderByReference() {
      // EchoRoam ne documente pas de recherche par transactionId. La reprise
      // repasse par orderPackage avec la même transactionId (idempotente).
      return null;
    },
    async orderPackage({ order, pkg }) {
      const packageCode = String(pkg?.supplier_package_id || '').trim();
      const transactionId = String(order?.reference || '').trim();
      if (!packageCode) {
        throw new SupplierError('Identifiant de forfait EchoRoam manquant.', 'SUPPLIER_BAD_RESPONSE');
      }
      if (!transactionId) {
        throw new SupplierError('Référence de commande manquante pour EchoRoam.', 'SUPPLIER_BAD_RESPONSE');
      }
      const body = { packageCode, transactionId };
      const isDaily = /journalier|daily|par jour/i.test(String(pkg?.notes || '')) || /daily/i.test(packageCode);
      if (isDaily) {
        const periodNum = Number(order?.validity_days ?? pkg?.validity_days);
        if (!Number.isInteger(periodNum) || periodNum < 1 || periodNum > 365) {
          throw new SupplierError('Durée invalide pour le forfait journalier EchoRoam.', 'SUPPLIER_BAD_RESPONSE');
        }
        body.periodNum = periodNum;
      }
      const retailCents = Number(pkg?.supplier_retail_price_cents);
      const retailCurrency = String(pkg?.supplier_retail_currency || 'USD').toUpperCase();
      if (retailCurrency === 'USD' && Number.isFinite(retailCents) && retailCents > 0) {
        body.maxPrice = retailCents / 100;
      }
      const obj = await apiFetch('/esim/order/create', { method: 'POST', body, timeoutMs: 30000 });
      if (String(obj?.transactionId || transactionId) !== transactionId) {
        throw new SupplierError('Réponse EchoRoam avec une transaction différente.', 'SUPPLIER_BAD_RESPONSE');
      }
      return mapEchoRoamSimResponse(obj, {
        validityDays: order?.validity_days ?? pkg?.validity_days ?? null,
        dataLabel: order?.data_label ?? null,
      });
    },
    async fetchTopupPackages({ iccid = '', orderNo = '' } = {}) {
      const query = iccid ? { iccid: String(iccid) } : { orderNo: String(orderNo || '') };
      if (!query.iccid && !query.orderNo) {
        throw new SupplierError('Identifiant EchoRoam manquant pour les recharges.', 'SUPPLIER_BAD_RESPONSE');
      }
      return apiFetch('/esim/topup/packages', { method: 'GET', query });
    },
    async topupEsim({ packageCode, transactionId, maxPrice = null, ...ids }) {
      const body = {
        ...identifierBody(ids),
        packageCode: String(packageCode || ''),
        transactionId: String(transactionId || ''),
      };
      if (!body.packageCode || !body.transactionId) {
        throw new SupplierError('Recharge EchoRoam incomplète.', 'SUPPLIER_BAD_RESPONSE');
      }
      if (maxPrice !== null && maxPrice !== undefined && Number(maxPrice) > 0) body.maxPrice = Number(maxPrice);
      return apiFetch('/esim/topup', { method: 'POST', body });
    },
    async cancelEsim(ids) {
      return apiFetch('/esim/cancel', { method: 'POST', body: identifierBody(ids) });
    },
  };
}
