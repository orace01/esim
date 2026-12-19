import crypto from 'node:crypto';
import http from 'node:http';
import { openDb } from '../src/db-node.js';
import { createApp } from '../src/app.js';
import { seedDemo } from '../scripts/seed-demo.js';
import { createFixtureSupplier } from '../src/integrations/supplier/fixture.js';
import { createFixturePaymentProvider } from '../src/integrations/payment/fixture.js';

export const silentLogger = { info() {}, warn() {}, error() {} };

export function testConfig(overrides = {}) {
  return {
    appEnv: 'test',
    production: false,
    port: 0,
    appUrl: 'http://127.0.0.1',
    databasePath: ':memory:',
    encryptionKey: crypto.randomBytes(32).toString('base64'),
    paymentProvider: 'fixture',
    supplierProvider: 'fixture',
    allowFixturePayments: true,
    trustProxy: false,
    sessionTtlDays: 30,
    stripeSecretKey: '',
    stripeWebhookSecret: '',
    mepayeApiKey: '',
    mepayeWebhookSecret: '',
    mepayeBaseUrl: 'https://mepaye.com',
    airaloClientId: '',
    airaloClientSecret: '',
    airaloBaseUrl: 'https://partners-api.airalo.com',
    airaloBrandSettingsName: '',
    airaloLanguage: 'fr',
    echoroamApiKey: '',
    echoroamBaseUrl: 'https://echoroam.com/api/open/v1',
    echoroamWebhookSecret: '',
    echoroamRelayToken: '',
    supportEmail: '',
    legalContactEmail: '',
    ...overrides,
  };
}

export async function startTestApp({ configOverrides = {}, seed = true, supplier, paymentProvider, logger = silentLogger } = {}) {
  const config = testConfig(configOverrides);
  const db = openDb(':memory:');
  if (seed) seedDemo(db);
  const resolvedSupplier = supplier || createFixtureSupplier(config);
  const resolvedPayment = paymentProvider || (config.paymentProvider === 'fixture' ? createFixturePaymentProvider(config) : null);
  if (!resolvedPayment) throw new Error('Test payment provider requis');
  const app = createApp({ config, db, supplier: resolvedSupplier, paymentProvider: resolvedPayment, logger });
  const server = http.createServer(app.handler);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  config.appUrl = base;
  return {
    app,
    db,
    config,
    server,
    base,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      db.close();
    },
  };
}

export class Client {
  constructor(base) {
    this.base = base;
    this.cookies = new Map();
  }

  cookieHeader() {
    return [...this.cookies.entries()].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('; ');
  }

  absorbCookies(response) {
    const setCookies = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
    for (const raw of setCookies) {
      const [pair] = raw.split(';');
      const eq = pair.indexOf('=');
      if (eq <= 0) continue;
      const key = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      const cleared = /max-age=0/i.test(raw) || value === '';
      if (cleared) this.cookies.delete(key);
      else this.cookies.set(key, decodeURIComponent(value));
    }
  }

  async request(method, path, { form = null, headers = {}, body = undefined, redirect = 'manual' } = {}) {
    const requestHeaders = { ...headers };
    const cookieHeader = this.cookieHeader();
    if (cookieHeader) requestHeaders.cookie = cookieHeader;
    let payload = body;
    if (form) {
      payload = new URLSearchParams(form).toString();
      requestHeaders['content-type'] = 'application/x-www-form-urlencoded';
    }
    const response = await fetch(`${this.base}${path}`, { method, headers: requestHeaders, body: payload, redirect });
    this.absorbCookies(response);
    const text = await response.text();
    return {
      status: response.status,
      headers: response.headers,
      text,
      location: response.headers.get('location'),
      json() { return JSON.parse(text); },
    };
  }

  csrf() {
    return this.cookies.get('treksim_csrf') || '';
  }

  async get(path, options = {}) {
    return this.request('GET', path, options);
  }

  async post(path, fields = {}, options = {}) {
    const form = { ...fields };
    if (!('_csrf' in form)) form._csrf = this.csrf();
    return this.request('POST', path, { ...options, form });
  }

  async login(email, password) {
    const page = await this.get('/connexion');
    if (page.status !== 200) throw new Error(`GET /connexion = ${page.status}`);
    const res = await this.post('/connexion', { email, password, next: '/compte' });
    return res;
  }
}

export function extractTokenFromLocation(location) {
  const url = new URL(location, 'http://localhost');
  return url.searchParams.get('t');
}

export async function placeDemoOrder(client, sku = 'demo-portugal-1go-7j', email = 'voyageur@example.test') {
  const checkout = await client.get(`/commande?offre=${encodeURIComponent(sku)}`);
  if (checkout.status !== 200) throw new Error(`GET checkout = ${checkout.status}`);
  const created = await client.post('/commande', { offre: sku, email, terms: '1' });
  if (created.status !== 303) throw new Error(`POST /commande = ${created.status}`);
  const payUrl = created.location;
  const token = extractTokenFromLocation(payUrl);
  const payPath = new URL(payUrl, client.base).pathname + new URL(payUrl, client.base).search;
  return { payUrl, payPath, token, sku, email };
}

export async function confirmDemoOrder(client, order) {
  await client.get(order.payPath);
  const confirmed = await client.post(new URL(order.payPath, client.base).pathname, { t: order.token, action: 'confirm' });
  if (confirmed.status !== 303) throw new Error(`POST demo confirm = ${confirmed.status}`);
  const orderPath = confirmed.location;
  const page = await client.get(orderPath);
  return { confirmed, orderPath, page };
}
