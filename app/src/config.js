import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const TERMS_VERSION = '2026-12-18';
export const COOKIE_SESSION = 'treksim_session';
export const COOKIE_CSRF = 'treksim_csrf';
export const COOKIE_LANG = 'treksim_lang';
export const COOKIE_CURRENCY = 'treksim_currency';

export function loadEnvFiles(root = APP_ROOT) {
  for (const name of ['.env.local', '.env']) {
    const file = path.join(root, name);
    if (!fs.existsSync(file)) continue;
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (process.env[key] === undefined) process.env[key] = value;
    }
  }
}

export function loadConfig(env = process.env) {
  const appEnv = env.APP_ENV || 'development';
  const production = appEnv === 'production';
  const port = Number.parseInt(env.PORT || '3000', 10);
  const config = {
    appEnv,
    production,
    port: Number.isFinite(port) ? port : 3000,
    appUrl: (env.APP_URL || `http://localhost:${port}`).replace(/\/$/, ''),
    databasePath: path.resolve(APP_ROOT, env.DATABASE_PATH || 'data/treksim.sqlite'),
    encryptionKey: env.APP_ENCRYPTION_KEY || '',
    paymentProvider: env.PAYMENT_PROVIDER || 'fixture',
    supplierProvider: env.SUPPLIER_PROVIDER || 'fixture',
    allowFixturePayments: env.ALLOW_FIXTURE_PAYMENTS === '1',
    autoSeedDemo: env.AUTO_SEED_DEMO === '1',
    trustProxy: env.TRUST_PROXY === '1',
    sessionTtlDays: Number.parseInt(env.SESSION_TTL_DAYS || '30', 10),
    stripeSecretKey: env.STRIPE_SECRET_KEY || '',
    stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET || '',
    mepayeApiKey: env.MEPAYE_API_KEY || '',
    mepayeWebhookSecret: env.MEPAYE_WEBHOOK_SECRET || '',
    mepayeBaseUrl: (env.MEPAYE_BASE_URL || 'https://mepaye.com').replace(/\/$/, ''),
    airaloClientId: env.AIRALO_CLIENT_ID || '',
    airaloClientSecret: env.AIRALO_CLIENT_SECRET || '',
    airaloBaseUrl: (env.AIRALO_BASE_URL || 'https://partners-api.airalo.com').replace(/\/$/, ''),
    airaloBrandSettingsName: env.AIRALO_BRAND_SETTINGS_NAME || '',
    airaloLanguage: env.AIRALO_LANGUAGE || 'fr',
    echoroamApiKey: env.ECHOROAM_API_KEY || '',
    echoroamBaseUrl: (env.ECHOROAM_BASE_URL || 'https://echoroam.com/api/open/v1').replace(/\/$/, ''),
    echoroamWebhookSecret: env.ECHOROAM_WEBHOOK_SECRET || '',
    echoroamRelayToken: env.ECHOROAM_RELAY_TOKEN || '',
    supportEmail: env.SUPPORT_EMAIL || '',
    legalContactEmail: env.LEGAL_CONTACT_EMAIL || '',
  };
  return config;
}

export function validateRuntimeConfig(config) {
  const errors = [];
  if (!config.encryptionKey || Buffer.from(config.encryptionKey, 'base64').length !== 32) {
    errors.push('APP_ENCRYPTION_KEY doit être une clé base64 de 32 octets.');
  }
  if (config.production) {
    if (!config.appUrl.startsWith('https://')) errors.push('APP_URL doit être en HTTPS en production.');
    if (config.paymentProvider === 'fixture') errors.push('PAYMENT_PROVIDER=fixture est interdit en production.');
    if (config.supplierProvider === 'fixture') errors.push('SUPPLIER_PROVIDER=fixture est interdit en production.');
    if (config.allowFixturePayments) errors.push('ALLOW_FIXTURE_PAYMENTS doit être désactivé en production.');
  }
  if (config.paymentProvider === 'fixture') {
    if (!config.allowFixturePayments) errors.push('Le paiement de démonstration exige ALLOW_FIXTURE_PAYMENTS=1 hors production.');
  } else if (config.paymentProvider === 'stripe') {
    if (!config.stripeSecretKey || !config.stripeWebhookSecret) {
      errors.push('Stripe sélectionné mais STRIPE_SECRET_KEY ou STRIPE_WEBHOOK_SECRET manquant.');
    }
  } else if (config.paymentProvider === 'mepaye') {
    if (!config.mepayeApiKey || !config.mepayeWebhookSecret) {
      errors.push('MePAYE sélectionné mais MEPAYE_API_KEY ou MEPAYE_WEBHOOK_SECRET manquant.');
    } else {
      if (!/^mp_(live|test)_[A-Za-z0-9_-]+$/.test(config.mepayeApiKey)) {
        errors.push('MEPAYE_API_KEY doit être une clé mp_live_ ou mp_test_ fournie par MePAYE.');
      }
      if (config.production && !config.mepayeApiKey.startsWith('mp_live_')) {
        errors.push('MEPAYE_API_KEY doit être une clé live (mp_live_) en production.');
      }
    }
    let baseValid = false;
    try {
      const parsed = new URL(config.mepayeBaseUrl || '');
      baseValid = parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      baseValid = false;
    }
    if (!baseValid) {
      errors.push('MEPAYE_BASE_URL doit être une URL http(s) valide.');
    } else if (config.production && !String(config.mepayeBaseUrl).startsWith('https://')) {
      errors.push('MEPAYE_BASE_URL doit être en HTTPS en production.');
    }
  } else {
    errors.push(`Fournisseur de paiement inconnu : ${config.paymentProvider}`);
  }
  if (config.supplierProvider === 'fixture') {
    if (config.production) errors.push('Fournisseur eSIM de démonstration interdit en production.');
  } else if (config.supplierProvider === 'airalo') {
    if (!config.airaloClientId || !config.airaloClientSecret) {
      errors.push('Airalo sélectionné mais AIRALO_CLIENT_ID ou AIRALO_CLIENT_SECRET manquant.');
    }
  } else if (config.supplierProvider === 'echoroam') {
    if (!config.echoroamApiKey || /\s/.test(config.echoroamApiKey) || !/^wk_[A-Za-z0-9_-]+$/.test(config.echoroamApiKey)) {
      errors.push('EchoRoam sélectionné mais ECHOROAM_API_KEY manquant ou invalide.');
    } else if (config.production && !config.echoroamApiKey.startsWith('wk_live_')) {
      errors.push('ECHOROAM_API_KEY doit être une clé live (wk_live_) en production.');
    }
    let baseValid = false;
    try {
      const parsed = new URL(config.echoroamBaseUrl || '');
      baseValid = parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      baseValid = false;
    }
    if (!baseValid) {
      errors.push('ECHOROAM_BASE_URL doit être une URL http(s) valide.');
    } else if (config.production && !String(config.echoroamBaseUrl).startsWith('https://')) {
      errors.push('ECHOROAM_BASE_URL doit être en HTTPS en production.');
    }
  } else {
    errors.push(`Fournisseur eSIM inconnu : ${config.supplierProvider}`);
  }
  if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) errors.push('PORT invalide.');
  return errors;
}
