import { SupplierError } from './fixture.js';

const YESIM_MANUAL_INSTRUCTIONS = [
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

export function parseYesimLpa(value) {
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

export function mapYesimSimResponse(sim, { orderId = null, validityDays = null, dataLabel = null } = {}) {
  if (!sim || typeof sim !== 'object' || !sim.iccid || !sim.qrcode) {
    throw new SupplierError('Réponse de commande Yesim sans eSIM ou QR code.', 'SUPPLIER_BAD_RESPONSE');
  }
  const parsed = parseYesimLpa(sim.qrcode);
  return {
    supplierOrderId: String(orderId || sim.id || sim.iccid),
    supplierSimId: sim.id !== undefined && sim.id !== null ? String(sim.id) : null,
    delivery: {
      provider: 'yesim',
      demo: false,
      iccid: String(sim.iccid),
      lpa: parsed.lpa,
      qrPayload: parsed.lpa,
      smdpAddress: parsed.smdpAddress,
      matchingId: parsed.matchingId,
      activationCode: parsed.matchingId,
      manualInstructions: YESIM_MANUAL_INSTRUCTIONS,
      directAppleUrl: safeHttpsUrl(sim.ios_tap_link),
      directAndroidUrl: safeHttpsUrl(sim.android_tap_link),
      esimPassportUrl: safeHttpsUrl(sim.esim_passport),
      validityDays: validityDays !== null && validityDays !== undefined ? Number(validityDays) : null,
      dataLabel: dataLabel ? String(dataLabel) : null,
      note: 'eSIM fournie par le partenaire Yesim. Installez-la avec le Wi-Fi, puis activez-la à l’arrivée.',
    },
  };
}

function unwrapObject(payload) {
  if (payload && typeof payload === 'object' && !Array.isArray(payload) && payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) {
    return payload.data;
  }
  return payload;
}

function unwrapList(payload, label) {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.data)) return payload.data;
  throw new SupplierError(`Réponse Yesim inattendue (${label}).`, 'SUPPLIER_BAD_RESPONSE');
}

function errorDetail(payload) {
  if (Array.isArray(payload)) {
    return payload.filter((item) => typeof item === 'string').join(' ');
  }
  if (typeof payload === 'string') return payload;
  if (payload && typeof payload === 'object') {
    return payload.message || payload.error || payload.description || '';
  }
  return '';
}

export function createYesimSupplier(config, { fetchImpl = fetch } = {}) {
  const baseUrl = String(config.yesimBaseUrl || 'https://partners-api.yesim.biz').replace(/\/$/, '');
  const token = String(config.yesimApiToken || '');

  function buildUrl(path, query = {}) {
    const url = new URL(`${baseUrl}${path}`);
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue;
      url.searchParams.set(key, String(value));
    }
    return url.toString();
  }

  async function apiFetch(path, { method = 'GET', query = {}, timeoutMs = 30000 } = {}) {
    if (!token) {
      throw new SupplierError('Jeton API Yesim manquant.', 'SUPPLIER_AUTH_ERROR');
    }
    let response;
    try {
      response = await fetchImpl(buildUrl(path, query), {
        method,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
        throw new SupplierError('Délai dépassé lors de l’appel Yesim.', 'SUPPLIER_TIMEOUT');
      }
      throw new SupplierError('Connexion Yesim impossible.', 'SUPPLIER_NETWORK_ERROR');
    }
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    if (!response.ok) {
      const detail = String(errorDetail(payload)).replace(/\s+/g, ' ').trim().slice(0, 200);
      if (response.status === 401 || response.status === 403) {
        throw new SupplierError('Authentification Yesim refusée.', 'SUPPLIER_AUTH_ERROR');
      }
      const code = response.status === 404
        ? 'SUPPLIER_NOT_FOUND'
        : (response.status === 400 || response.status === 422 ? 'SUPPLIER_REJECTED' : 'SUPPLIER_HTTP_ERROR');
      throw new SupplierError(`Erreur API Yesim (${response.status})${detail ? ` : ${detail}` : ''}.`, code);
    }
    return payload;
  }

  async function fetchPlans() {
    const payload = await apiFetch('/plans');
    return unwrapList(payload, 'plans');
  }

  async function fetchOrders({ search = '' } = {}) {
    const payload = await apiFetch('/orders', { query: { search } });
    return unwrapList(payload, 'orders');
  }

  async function newEsim() {
    // Le payment_id n'est envoyé qu'à l'activation du forfait (add_plan_iccid),
    // afin qu'un eSIM créé sans forfait ne puisse pas être pris pour une commande livrée.
    const payload = await apiFetch('/new_esim');
    const sim = unwrapObject(payload);
    if (!sim || typeof sim !== 'object' || !sim.iccid) {
      throw new SupplierError('Réponse Yesim sans ICCID.', 'SUPPLIER_BAD_RESPONSE');
    }
    return sim;
  }

  async function addPlan({ iccid, planId, paymentId = '' }) {
    const payload = await apiFetch('/add_plan_iccid', {
      method: 'POST',
      query: { iccid, plan_id: planId, payment_id: paymentId },
    });
    if (payload && typeof payload === 'object' && !Array.isArray(payload) && payload.status) {
      const status = String(payload.status).toLowerCase();
      if (status !== 'success' && status !== 'ok') {
        throw new SupplierError('Activation du forfait Yesim refusée.', 'SUPPLIER_REJECTED');
      }
    }
    return true;
  }

  async function simInfo(iccid) {
    const payload = await apiFetch('/sim_info', { query: { iccid } });
    const sim = unwrapObject(payload);
    if (!sim || typeof sim !== 'object' || !sim.iccid) {
      throw new SupplierError('Réponse Yesim sans informations eSIM.', 'SUPPLIER_BAD_RESPONSE');
    }
    return sim;
  }

  return {
    name: 'yesim',
    demo: false,
    fetchPlans,
    fetchOrders,
    async findOrderByReference(reference) {
      const wanted = String(reference || '');
      if (!wanted) return null;
      const rows = await fetchOrders();
      const matches = rows.filter((row) => String(row?.payment_id ?? '') === wanted && row?.iccid);
      if (matches.length === 0) return null;
      const row = matches[matches.length - 1];
      const sim = await simInfo(row.iccid);
      if (!sim.active_plan_id) return null;
      return mapYesimSimResponse(sim, { orderId: row.id });
    },
    async orderPackage({ order, pkg }) {
      const paymentId = String(order?.reference || '');
      const planId = String(pkg?.supplier_package_id || '');
      if (!planId) {
        throw new SupplierError('Identifiant de forfait Yesim manquant.', 'SUPPLIER_BAD_RESPONSE');
      }
      const created = await newEsim();
      const iccid = String(created.iccid);
      await addPlan({ iccid, planId, paymentId });
      const sim = await simInfo(iccid);
      if (String(sim.iccid) !== iccid || !sim.active_plan_id) {
        throw new SupplierError('Activation du forfait Yesim non confirmée.', 'SUPPLIER_BAD_RESPONSE');
      }
      let orderId = null;
      try {
        const rows = await fetchOrders({ search: iccid });
        const matched = rows.find((row) => String(row?.iccid ?? '') === iccid);
        if (matched?.id) orderId = matched.id;
      } catch {
        // La vérification de l'historique ne doit pas faire perdre une eSIM déjà émise.
      }
      return mapYesimSimResponse(sim, {
        orderId: orderId || sim.id,
        validityDays: order?.validity_days ?? null,
        dataLabel: order?.data_label ?? null,
      });
    },
  };
}
