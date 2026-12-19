import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { encryptJson, decryptJson, hashPassword, verifyPassword, hmacSha256Hex, parseEncryptionKey } from '../src/lib/crypto.js';
import { loadConfig, validateRuntimeConfig } from '../src/config.js';
import { verifyStripeSignature } from '../src/integrations/payment/stripe.js';
import { verifyMepayeSignature, normalizeMepayePaymentStatus, createMepayePaymentProvider } from '../src/integrations/payment/mepaye.js';
import { mapAiraloOrderResponse, stripHtml, createAiraloSupplier } from '../src/integrations/supplier/airalo.js';
import { mapEchoRoamSimResponse, parseEchoRoamLpa, createEchoRoamSupplier, verifyEchoRoamSignature } from '../src/integrations/supplier/echoroam.js';
import { _internals } from '../src/app.js';
import { renderMarkdown } from '../src/lib/markdown.js';
import { buildGenerated } from '../scripts/build-generated.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KEY = crypto.randomBytes(32).toString('base64');

test('chiffrement AES-256-GCM : aller-retour et détection de falsification', () => {
  const payload = { lpa: 'LPA:1$rsp.example$ABC', qrPayload: 'LPA:1$rsp.example$ABC', demo: false };
  const encrypted = encryptJson(payload, KEY);
  assert.match(encrypted, /^v1\./);
  assert.ok(!encrypted.includes('rsp.example'));
  assert.deepEqual(decryptJson(encrypted, KEY), payload);

  const parts = encrypted.split('.');
  const tamperedTag = `${parts[0]}.${parts[1]}.${parts[2].slice(0, -2)}AA.${parts[3]}`;
  assert.throws(() => decryptJson(tamperedTag, KEY));
  assert.throws(() => decryptJson(encrypted, crypto.randomBytes(32).toString('base64')));
  assert.throws(() => parseEncryptionKey('trop-court'));
});

test('mots de passe : scrypt salé, vérification et rejet', async () => {
  const hash = await hashPassword('mot-de-passe-de-test-123');
  assert.match(hash, /^scrypt\$16384\$8\$1\$/);
  assert.notEqual(hash, await hashPassword('mot-de-passe-de-test-123'));
  assert.equal(await verifyPassword('mot-de-passe-de-test-123', hash), true);
  assert.equal(await verifyPassword('mauvais-mot-de-passe', hash), false);
  assert.equal(await verifyPassword('x', 'format-invalide'), false);
});

test('configuration : développement fixture valide, production stricte', () => {
  const devEnv = {
    APP_ENV: 'development', APP_ENCRYPTION_KEY: KEY, PAYMENT_PROVIDER: 'fixture',
    ALLOW_FIXTURE_PAYMENTS: '1', SUPPLIER_PROVIDER: 'fixture',
  };
  assert.deepEqual(validateRuntimeConfig(loadConfig(devEnv)), []);

  const prodUnsafe = validateRuntimeConfig(loadConfig({
    APP_ENV: 'production', APP_URL: 'http://exemple.test', APP_ENCRYPTION_KEY: KEY,
    PAYMENT_PROVIDER: 'fixture', ALLOW_FIXTURE_PAYMENTS: '1', SUPPLIER_PROVIDER: 'fixture',
  }));
  assert.ok(prodUnsafe.some((e) => e.includes('HTTPS')));
  assert.ok(prodUnsafe.some((e) => e.includes('PAYMENT_PROVIDER=fixture')));
  assert.ok(prodUnsafe.some((e) => e.includes('SUPPLIER_PROVIDER=fixture')));
  assert.ok(prodUnsafe.some((e) => e.includes('ALLOW_FIXTURE_PAYMENTS')));

  const prodStripeNoKeys = validateRuntimeConfig(loadConfig({
    APP_ENV: 'production', APP_URL: 'https://exemple.test', APP_ENCRYPTION_KEY: KEY,
    PAYMENT_PROVIDER: 'stripe', SUPPLIER_PROVIDER: 'airalo',
  }));
  assert.ok(prodStripeNoKeys.some((e) => e.includes('STRIPE_SECRET_KEY')));
  assert.ok(prodStripeNoKeys.some((e) => e.includes('AIRALO_CLIENT_ID')));

  const prodReady = validateRuntimeConfig(loadConfig({
    APP_ENV: 'production', APP_URL: 'https://exemple.test', APP_ENCRYPTION_KEY: KEY,
    PAYMENT_PROVIDER: 'stripe', STRIPE_SECRET_KEY: 'sk_test_factice', STRIPE_WEBHOOK_SECRET: 'whsec_factice',
    SUPPLIER_PROVIDER: 'airalo', AIRALO_CLIENT_ID: 'id_factice', AIRALO_CLIENT_SECRET: 'secret_factice',
  }));
  assert.deepEqual(prodReady, []);

  assert.ok(validateRuntimeConfig(loadConfig({
    APP_ENV: 'development', APP_ENCRYPTION_KEY: KEY, PAYMENT_PROVIDER: 'fixture', SUPPLIER_PROVIDER: 'fixture',
  })).some((e) => e.includes('ALLOW_FIXTURE_PAYMENTS=1')));
});

test('configuration et signature webhook MePAYE', () => {
  const prodBase = {
    APP_ENV: 'production', APP_URL: 'https://exemple.test', APP_ENCRYPTION_KEY: KEY,
    PAYMENT_PROVIDER: 'mepaye', SUPPLIER_PROVIDER: 'airalo',
    AIRALO_CLIENT_ID: 'id_factice', AIRALO_CLIENT_SECRET: 'secret_factice',
  };
  const missing = validateRuntimeConfig(loadConfig(prodBase));
  assert.ok(missing.some((e) => e.includes('MEPAYE_API_KEY')));
  const testKey = validateRuntimeConfig(loadConfig({
    ...prodBase, MEPAYE_API_KEY: 'mp_test_factice', MEPAYE_WEBHOOK_SECRET: 'whsec_factice',
  }));
  assert.ok(testKey.some((e) => e.includes('mp_live_')));
  const insecureBase = validateRuntimeConfig(loadConfig({
    ...prodBase, MEPAYE_API_KEY: 'mp_live_factice', MEPAYE_WEBHOOK_SECRET: 'whsec_factice', MEPAYE_BASE_URL: 'http://mepaye.test',
  }));
  assert.ok(insecureBase.some((e) => e.includes('MEPAYE_BASE_URL')));
  const ready = validateRuntimeConfig(loadConfig({
    ...prodBase, MEPAYE_API_KEY: 'mp_live_factice', MEPAYE_WEBHOOK_SECRET: 'whsec_factice',
  }));
  assert.deepEqual(ready, []);
  const devTestKey = validateRuntimeConfig(loadConfig({
    APP_ENV: 'development', APP_ENCRYPTION_KEY: KEY, PAYMENT_PROVIDER: 'mepaye',
    MEPAYE_API_KEY: 'mp_test_factice', MEPAYE_WEBHOOK_SECRET: 'whsec_factice', SUPPLIER_PROVIDER: 'fixture',
  }));
  assert.deepEqual(devTestKey, []);

  const secret = 'whsec_test_factice';
  const body = JSON.stringify({ event: 'payment.succeeded', data: { id: 'pay_1' } });
  const signature = `sha256=${hmacSha256Hex(secret, body)}`;
  const ok = verifyMepayeSignature(Buffer.from(body), signature, secret);
  assert.equal(ok.valid, true);
  assert.equal(ok.event.data.id, 'pay_1');
  assert.equal(verifyMepayeSignature(body, 'sha256=deadbeef', secret).reason, 'malformed_header');
  assert.equal(verifyMepayeSignature(body, `sha256=${hmacSha256Hex(secret, `${body} `)}`, secret).reason, 'signature_mismatch');
  assert.equal(verifyMepayeSignature(body, '', secret).reason, 'missing_signature');
  assert.equal(verifyMepayeSignature('pas du json', `sha256=${hmacSha256Hex(secret, 'pas du json')}`, secret).reason, 'invalid_json');
});

test('client MePAYE : paiement idempotent, vérification GET, erreurs et remboursement bloqué', async () => {
  const calls = [];
  const fakeFetch = async (url, options = {}) => {
    const parsedBody = options.body ? JSON.parse(options.body) : null;
    calls.push({ url: String(url), method: options.method || 'GET', headers: options.headers || {}, body: parsedBody });
    const json = (status, payload) => ({ ok: status >= 200 && status < 300, status, async json() { return payload; } });
    if (url === 'https://mepaye.test/api/v1/payments' && options.method === 'POST') {
      return json(200, {
        id: 'pay_123', status: 'pending', payment_status: 'pending', test: false,
        payment_url: 'https://pay.mepaye.com/checkout/pay_123', externalReference: 'TRK-1', idempotent_replay: false,
      });
    }
    if (url === 'https://mepaye.test/api/v1/payments/pay_123') {
      return json(200, {
        id: 'pay_123', externalReference: 'TRK-1', payment_status: 'paid', status: 'PAID',
        amount: 490, currency: 'EUR', test: false,
      });
    }
    if (url === 'https://mepaye.test/api/v1/payments/pay_error') {
      return json(422, { error: { code: 'currency_mismatch', message: 'Devise invalide' } });
    }
    return json(404, { error: { code: 'payment_not_found', message: 'Introuvable' } });
  };
  const provider = createMepayePaymentProvider({
    mepayeApiKey: 'mp_live_factice', mepayeBaseUrl: 'https://mepaye.test/', appUrl: 'https://treksim.test',
  }, { fetchImpl: fakeFetch });
  const order = {
    id: 'order-1', reference: 'TRK-1', email: 'voyageur@example.test', total_cents: 490,
    currency: 'EUR', package_label: '1 Go', destination_name: 'Portugal', rawToken: 'tok_abc',
  };
  const created = await provider.createCheckout({ order });
  assert.deepEqual(created, { providerRef: 'pay_123', redirectUrl: 'https://pay.mepaye.com/checkout/pay_123' });
  const post = calls[0];
  assert.equal(post.url, 'https://mepaye.test/api/v1/payments');
  assert.equal(post.method, 'POST');
  assert.equal(post.headers.Authorization, 'Bearer mp_live_factice');
  assert.equal(post.headers['Idempotency-Key'], 'order-1');
  assert.equal(post.headers['Content-Type'], 'application/json');
  assert.deepEqual(post.body, {
    amount: 490,
    currency: 'EUR',
    externalReference: 'TRK-1',
    productName: '1 Go — Portugal',
    buyer: { email: 'voyageur@example.test' },
    success_url: 'https://treksim.test/order/tok_abc?paiement=retour',
  });

  const fetched = await provider.getPayment('pay_123');
  assert.equal(fetched.payment_status, 'paid');
  assert.equal(calls[1].url, 'https://mepaye.test/api/v1/payments/pay_123');
  assert.equal(calls[1].method, 'GET');
  assert.equal(calls[1].headers.Authorization, 'Bearer mp_live_factice');

  await assert.rejects(provider.createCheckout({ order: { ...order, id: 'order-2', total_cents: 50 } }), (error) => error.code === 'MEPAYE_AMOUNT_TOO_LOW');
  assert.equal(calls.length, 2);
  await assert.rejects(provider.getPayment('pay_error'), (error) => error.code === 'currency_mismatch' && error.httpStatus === 422 && /Devise invalide/.test(error.message));
  await assert.rejects(provider.refund({ order, payment: {} }), (error) => error.code === 'MEPAYE_REFUND_UNSUPPORTED');

  assert.equal(normalizeMepayePaymentStatus({ payment_status: 'paid' }), 'paid');
  assert.equal(normalizeMepayePaymentStatus({ payment_status: 'failed' }), 'failed');
  assert.equal(normalizeMepayePaymentStatus({ payment_status: 'inconnu' }), 'pending');
  assert.equal(normalizeMepayePaymentStatus({ status: 'PAID' }), 'pending');
});

test('signature webhook Stripe : HMAC valide, horodatage, secret et corps altérés', () => {
  const secret = 'whsec_test_factice';
  const body = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed', data: { object: { id: 'cs_test_1' } } });
  const timestamp = 1_800_000_000;
  const signature = hmacSha256Hex(secret, `${timestamp}.${body}`);
  const nowSeconds = timestamp + 10;
  const ok = verifyStripeSignature(body, `t=${timestamp},v1=${signature}`, secret, { nowSeconds });
  assert.equal(ok.valid, true);
  assert.equal(ok.event.id, 'evt_1');
  assert.equal(verifyStripeSignature(body, `t=${timestamp},v1=deadbeef`, secret, { nowSeconds }).reason, 'signature_mismatch');
  assert.equal(verifyStripeSignature(body, '', secret, { nowSeconds }).reason, 'missing_signature');
  assert.equal(verifyStripeSignature(body, `t=${timestamp - 400},v1=${signature}`, secret, { nowSeconds }).reason, 'timestamp_outside_tolerance');
  assert.equal(verifyStripeSignature(`${body} `, `t=${timestamp},v1=${signature}`, secret, { nowSeconds }).reason, 'signature_mismatch');
  assert.equal(verifyStripeSignature('pas du json', `t=${timestamp},v1=${hmacSha256Hex(secret, `${timestamp}.pas du json`)}`, secret, { nowSeconds }).reason, 'invalid_json');
});

test('mapping réponse Airalo : QR/LPA/instructions nettoyées', () => {
  assert.equal(stripHtml('<p>Étape 1</p><script>alert(1)</script><p>Étape&nbsp;2</p>'), 'Étape 1\nÉtape 2');
  const mapped = mapAiraloOrderResponse({
    data: {
      id: 12345, code: 'ORDER-1', manual_installation: '<p>Installez l’eSIM</p><script>alert(1)</script>',
      sims: [{
        id: 77, iccid: '89444', lpa: 'rsp.airalo.test', matching_id: 'MATCH-1', qrcode: 'LPA:1$rsp.airalo.test$MATCH-1',
        direct_apple_installation_url: 'https://esimsetup.apple.com/123', direct_android_installation_url: 'https://esimsetup.android.com/123',
      }],
    },
  });
  assert.equal(mapped.supplierOrderId, '12345');
  assert.equal(mapped.delivery.provider, 'airalo');
  assert.equal(mapped.delivery.iccid, '89444');
  assert.equal(mapped.delivery.qrPayload, 'LPA:1$rsp.airalo.test$MATCH-1');
  assert.equal(mapped.delivery.manualInstructions, 'Installez l’eSIM');
  assert.ok(mapped.delivery.manualInstructions.indexOf('alert') === -1);
  assert.equal(mapped.delivery.directAppleUrl, 'https://esimsetup.apple.com/123');
  assert.throws(() => mapAiraloOrderResponse({ data: { id: 1, sims: [] } }), /sans eSIM/);
});

test('client Airalo v2 : token, commande, recherche idempotente et reprise sur 401', async () => {
  const config = {
    airaloClientId: 'id_factice', airaloClientSecret: 'secret_factice',
    airaloBaseUrl: 'https://airalo.test', airaloBrandSettingsName: 'treksim', airaloLanguage: 'fr',
  };
  const calls = [];
  let tokenCount = 0;
  let failNextWith401 = false;
  const fakeFetch = async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method || 'GET', headers: options.headers || {}, body: options.body });
    const json = (status, payload) => ({ ok: status >= 200 && status < 300, status, async json() { return payload; } });
    if (url === 'https://airalo.test/v2/token') {
      tokenCount += 1;
      assert.equal(options.method, 'POST');
      assert.match(String(options.body), /grant_type=client_credentials/);
      return json(200, { data: { access_token: `tok${tokenCount}`, expires_in: 3600 } });
    }
    if (failNextWith401) {
      failNextWith401 = false;
      return json(401, { message: 'expired' });
    }
    if (url.startsWith('https://airalo.test/v2/orders?')) {
      return json(200, { data: [] });
    }
    if (url === 'https://airalo.test/v2/orders') {
      assert.match(options.headers.Authorization, /^Bearer tok\d$/);
      assert.equal(options.headers['Accept-Language'], 'fr');
      assert.equal(options.body.get('package_id'), 'pkg-portugal-1go');
      assert.equal(options.body.get('quantity'), '1');
      assert.equal(options.body.get('type'), 'sim');
      assert.equal(options.body.get('description'), 'TRK-261218-ABCDEF');
      assert.equal(options.body.get('brand_settings_name'), 'treksim');
      // Le corps multipart ne doit contenir aucun secret autre que le jeton d'autorisation.
      assert.ok(!String(options.body).includes('secret_factice'));
      return json(200, { data: { id: 900, code: 'C900', sims: [{ id: 1, iccid: '8944', lpa: 'rsp', matching_id: 'M1', qrcode: 'LPA:1$rsp$M1' }] } });
    }
    if (url.includes('/v2/orders/900')) {
      return json(200, { data: { id: 900, code: 'C900', sims: [{ id: 1, iccid: '8944', lpa: 'rsp', matching_id: 'M1', qrcode: 'LPA:1$rsp$M1' }] } });
    }
    return json(404, {});
  };
  const client = createAiraloSupplier(config, { fetchImpl: fakeFetch, now: () => 1_000_000 });
  const order = { reference: 'TRK-261218-ABCDEF' };
  const pkg = { supplier_package_id: 'pkg-portugal-1go' };
  const placed = await client.orderPackage({ order, pkg });
  assert.equal(placed.supplierOrderId, '900');
  assert.equal(placed.delivery.lpa, 'LPA:1$rsp$M1');
  assert.equal(tokenCount, 1);

  // Recherche idempotente : aucune commande existante.
  const foundNone = await client.findOrderByReference('TRK-261218-ZZZZZZ');
  assert.equal(foundNone, null);

  // Une recherche existante sans détail sims déclenche la récupération de la commande.
  const detailFetch = async (url, options = {}) => {
    if (url === 'https://airalo.test/v2/token') return { ok: true, status: 200, async json() { return { data: { access_token: 'tokA', expires_in: 3600 } }; } };
    if (url.startsWith('https://airalo.test/v2/orders?')) return { ok: true, status: 200, async json() { return { data: [{ id: 55, description: 'TRK-261218-EXIST1' }] }; } };
    if (url.includes('/v2/orders/55')) return { ok: true, status: 200, async json() { return { data: { id: 55, description: 'TRK-261218-EXIST1', sims: [{ id: 5, lpa: 'rsp', matching_id: 'M5', qrcode: 'LPA:1$rsp$M5' }] } }; } };
    return { ok: false, status: 404, async json() { return {}; } };
  };
  const client2 = createAiraloSupplier(config, { fetchImpl: detailFetch, now: () => 1_000_000 });
  const found = await client2.findOrderByReference('TRK-261218-EXIST1');
  assert.equal(found.supplierOrderId, '55');
  assert.equal(found.delivery.qrPayload, 'LPA:1$rsp$M5');

  // Reprise après 401 : nouveau token puis nouvel appel.
  failNextWith401 = true;
  const again = await client.orderPackage({ order, pkg });
  assert.equal(again.supplierOrderId, '900');
  assert.equal(tokenCount, 2);
  assert.ok(calls.some((c) => c.url === 'https://airalo.test/v2/token'));
});

test('configuration EchoRoam : clé wk requise, URL HTTPS en production', () => {
  const base = {
    APP_ENV: 'production', APP_URL: 'https://exemple.test', APP_ENCRYPTION_KEY: KEY,
    PAYMENT_PROVIDER: 'stripe', STRIPE_SECRET_KEY: 'sk_test_factice', STRIPE_WEBHOOK_SECRET: 'whsec_factice',
    SUPPLIER_PROVIDER: 'echoroam',
  };
  assert.ok(validateRuntimeConfig(loadConfig(base)).some((e) => e.includes('ECHOROAM_API_KEY')));
  assert.ok(validateRuntimeConfig(loadConfig({ ...base, ECHOROAM_API_KEY: 'wk_live_factice', ECHOROAM_BASE_URL: 'http://echoroam.test' })).some((e) => e.includes('HTTPS')));
  assert.ok(validateRuntimeConfig(loadConfig({ ...base, ECHOROAM_API_KEY: 'cle invalide' })).some((e) => e.includes('ECHOROAM_API_KEY')));
  assert.ok(validateRuntimeConfig(loadConfig({ ...base, ECHOROAM_API_KEY: 'wk_test_factice', ECHOROAM_BASE_URL: 'https://echoroam.test' })).some((e) => e.includes('wk_live_')));
  assert.deepEqual(validateRuntimeConfig(loadConfig({ ...base, ECHOROAM_API_KEY: 'wk_live_factice', ECHOROAM_BASE_URL: 'https://echoroam.test' })), []);
  const dev = validateRuntimeConfig(loadConfig({
    APP_ENV: 'development', APP_ENCRYPTION_KEY: KEY, PAYMENT_PROVIDER: 'fixture',
    ALLOW_FIXTURE_PAYMENTS: '1', SUPPLIER_PROVIDER: 'echoroam', ECHOROAM_API_KEY: 'wk_test_factice',
  }));
  assert.deepEqual(dev, []);
});

test('mapping réponse EchoRoam : LPA, lien d’installation et statut', () => {
  const parsed = parseEchoRoamLpa('LPA:1$smdp.io$K2-2U5O2L-18J2H5R');
  assert.deepEqual(parsed, { lpa: 'LPA:1$smdp.io$K2-2U5O2L-18J2H5R', smdpAddress: 'smdp.io', matchingId: 'K2-2U5O2L-18J2H5R' });
  assert.deepEqual(parseEchoRoamLpa(''), { lpa: null, smdpAddress: null, matchingId: null });
  const mapped = mapEchoRoamSimResponse({
    orderNo: 'B261102000001', orderId: 'uuid-echoroam', transactionId: 'TRK-TEST',
    iccid: '8965012602090587234', packageCode: 'JP_10_30', status: 'fulfilled',
    esim: {
      iccid: '8965012602090587234', qrCodeUrl: 'https://echoroam.test/api/qr/test',
      shortUrl: 'https://echoroam.test/install?iccid=8965012602090587234',
      ac: 'LPA:1$smdp.io$K2-2U5O2L-18J2H5R', smdpAddress: 'smdp.io', activationCode: 'K2-2U5O2L-18J2H5R', apn: 'internet',
    },
  }, { validityDays: 30, dataLabel: '10 Go' });
  assert.equal(mapped.supplierOrderId, 'B261102000001');
  assert.equal(mapped.supplierSimId, '8965012602090587234');
  assert.equal(mapped.delivery.provider, 'echoroam');
  assert.equal(mapped.delivery.demo, false);
  assert.equal(mapped.delivery.iccid, '8965012602090587234');
  assert.equal(mapped.delivery.smdpAddress, 'smdp.io');
  assert.equal(mapped.delivery.matchingId, 'K2-2U5O2L-18J2H5R');
  assert.equal(mapped.delivery.activationCode, 'K2-2U5O2L-18J2H5R');
  assert.equal(mapped.delivery.apn, 'internet');
  assert.equal(mapped.delivery.installUrl, 'https://echoroam.test/install?iccid=8965012602090587234');
  assert.equal(mapped.delivery.providerQrCodeUrl, 'https://echoroam.test/api/qr/test');
  assert.equal(mapped.delivery.directAppleUrl, null);
  assert.equal(mapped.delivery.directAndroidUrl, null);
  assert.equal(mapped.delivery.validityDays, 30);
  assert.equal(mapped.delivery.dataLabel, '10 Go');
  assert.match(mapped.delivery.manualInstructions, /Wi-Fi/);
  assert.match(mapped.delivery.manualInstructions, /echoroam\.test\/install/);
  assert.throws(() => mapEchoRoamSimResponse({ orderNo: '1' }), /sans eSIM/);
  assert.throws(
    () => mapEchoRoamSimResponse({ iccid: '1', status: 'failed', esim: { iccid: '1', ac: 'LPA:1$smdp.io$X' } }),
    (error) => error.code === 'SUPPLIER_ORDER_FAILED',
  );
});

test('client EchoRoam : Bearer, pagination, commande idempotente, journalier et suivi', async () => {
  const calls = [];
  const envelope = (obj) => ({ success: true, errorCode: null, errorMsg: null, obj });
  const fakeFetch = async (url, options = {}) => {
    const parsed = new URL(String(url));
    const body = options.body ? JSON.parse(options.body) : null;
    const pathname = parsed.pathname.replace(/^\/api\/open\/v1/, '');
    calls.push({ pathname, url: String(url), method: options.method || 'GET', headers: options.headers || {}, body });
    const json = (status, payload) => ({ ok: status >= 200 && status < 300, status, async json() { return payload; } });
    if (pathname === '/package/list' && options.method === 'POST') {
      assert.equal(body.pageSize, 1);
      if (body.pageNum === 1) return json(200, envelope({ total: 2, packageList: [{ packageCode: 'JP_10_30' }] }));
      if (body.pageNum === 2) return json(200, envelope({ total: 2, packageList: [{ packageCode: 'PT_1_7' }] }));
    }
    if (pathname === '/esim/order/create' && options.method === 'POST') {
      return json(200, envelope({
        orderNo: 'B261102000001', orderId: 'uuid-1', transactionId: body.transactionId,
        iccid: '8965012602090587234', packageCode: body.packageCode, status: 'fulfilled',
        esim: {
          iccid: '8965012602090587234', ac: 'LPA:1$smdp.io$CODE-1', smdpAddress: 'smdp.io',
          activationCode: 'CODE-1', shortUrl: 'https://echoroam.test/install?iccid=8965012602090587234',
        },
      }));
    }
    if (pathname === '/esim/query' && options.method === 'POST') {
      assert.equal(body.orderNo, 'B261102000001');
      return json(200, envelope({ orderNo: 'B261102000001', status: 'fulfilled', esim: { iccid: '8965012602090587234', ac: 'LPA:1$smdp.io$CODE-1' } }));
    }
    if (pathname === '/balance' && options.method === 'GET') {
      return json(200, envelope({ balance: 2500000, balanceUsd: 250, currencyCode: 'USD' }));
    }
    return json(404, { success: false, errorCode: 'ORDER_NOT_FOUND', errorMsg: 'Introuvable', obj: null });
  };
  const client = createEchoRoamSupplier({ echoroamApiKey: 'wk_test_factice', echoroamRelayToken: 'relay_factice', echoroamBaseUrl: 'https://echoroam.test/api/open/v1/' }, { fetchImpl: fakeFetch });

  const plans = await client.fetchPlans({ pageSize: 1 });
  assert.deepEqual(plans.map((p) => p.packageCode), ['JP_10_30', 'PT_1_7']);

  const placed = await client.orderPackage({
    order: { reference: 'TRK-1', validity_days: 30, data_label: '10 Go' },
    pkg: { supplier_package_id: 'JP_10_30', supplier_retail_price_cents: 529, supplier_retail_currency: 'USD', validity_days: 30, notes: 'Type fournisseur : forfait total' },
  });
  assert.equal(placed.supplierOrderId, 'B261102000001');
  assert.equal(placed.supplierSimId, '8965012602090587234');
  assert.equal(placed.delivery.provider, 'echoroam');
  assert.equal(placed.delivery.lpa, 'LPA:1$smdp.io$CODE-1');
  const createCall = calls.find((c) => c.pathname === '/esim/order/create');
  assert.deepEqual(createCall.body, { packageCode: 'JP_10_30', transactionId: 'TRK-1', maxPrice: 5.29 });

  const daily = await client.orderPackage({
    order: { reference: 'TRK-DAILY', validity_days: 7, data_label: '1 Go' },
    pkg: { supplier_package_id: 'JP_1_Daily', supplier_retail_price_cents: 1540, supplier_retail_currency: 'USD', validity_days: 7, notes: 'Type fournisseur : forfait journalier (tarif par jour)' },
  });
  assert.equal(daily.delivery.lpa, 'LPA:1$smdp.io$CODE-1');
  const dailyCall = calls.filter((c) => c.pathname === '/esim/order/create').at(-1);
  assert.deepEqual(dailyCall.body, { packageCode: 'JP_1_Daily', transactionId: 'TRK-DAILY', periodNum: 7, maxPrice: 15.4 });

  const callCountBeforeFind = calls.length;
  assert.equal(await client.findOrderByReference('TRK-1'), null);
  assert.equal(calls.length, callCountBeforeFind, 'la reprise EchoRoam ne doit pas inventer une recherche par transactionId');

  const queried = await client.queryEsim({ orderNo: 'B261102000001' });
  assert.equal(queried.status, 'fulfilled');
  assert.deepEqual(await client.fetchBalance(), { balanceUsd: 250, balanceUnits: 2500000, currency: 'USD' });

  assert.ok(calls.every((c) => c.headers.Authorization === 'Bearer wk_test_factice'));
  assert.ok(calls.every((c) => c.headers['X-Relay-Token'] === 'relay_factice'));
  assert.ok(calls.every((c) => !c.url.includes('wk_test_factice') && !c.url.includes('token=')));
});

test('client EchoRoam : erreurs d’authentification, solde et commande en attente', async () => {
  const unauthorized = createEchoRoamSupplier({ echoroamApiKey: 'wk_test_mauvais', echoroamBaseUrl: 'https://echoroam.test' }, {
    fetchImpl: async () => ({ ok: false, status: 401, async json() { return { success: false, errorCode: 'UNAUTHORIZED', errorMsg: 'Unauthorized', obj: null }; } }),
  });
  await assert.rejects(unauthorized.fetchPlans(), (error) => error.code === 'SUPPLIER_AUTH_ERROR');
  const missingKey = createEchoRoamSupplier({ echoroamApiKey: '', echoroamBaseUrl: 'https://echoroam.test' }, { fetchImpl: async () => { throw new Error('appel inattendu'); } });
  await assert.rejects(missingKey.fetchPlans(), (error) => error.code === 'SUPPLIER_AUTH_ERROR');

  const insufficient = createEchoRoamSupplier({ echoroamApiKey: 'wk_test_factice', echoroamBaseUrl: 'https://echoroam.test' }, {
    fetchImpl: async () => ({ ok: false, status: 402, async json() { return { success: false, errorCode: 'INSUFFICIENT_BALANCE', errorMsg: 'Solde insuffisant', obj: null }; } }),
  });
  await assert.rejects(insufficient.fetchBalance(), (error) => error.code === 'SUPPLIER_INSUFFICIENT_BALANCE');

  const pending = createEchoRoamSupplier({ echoroamApiKey: 'wk_test_factice', echoroamBaseUrl: 'https://echoroam.test' }, {
    fetchImpl: async () => ({
      ok: true, status: 200,
      async json() { return { success: true, errorCode: null, errorMsg: null, obj: { orderNo: 'B1', transactionId: 'TRK-PENDING', status: 'pending', esim: { iccid: '1', ac: 'LPA:1$smdp.io$X' } } }; },
    }),
  });
  await assert.rejects(
    pending.orderPackage({ order: { reference: 'TRK-PENDING', validity_days: 7 }, pkg: { supplier_package_id: 'PT_1_7' } }),
    (error) => error.code === 'SUPPLIER_PENDING',
  );
});

test('signature webhook EchoRoam : HMAC t.body, horodatage et secret', () => {
  const secret = 'secret_webhook_factice';
  const raw = JSON.stringify({ type: 'esim.fulfilled', transactionId: 'TRK-1' });
  const t = 1766131200;
  const header = `t=${t},v1=${hmacSha256Hex(secret, `${t}.${raw}`)}`;
  assert.deepEqual(verifyEchoRoamSignature(raw, header, secret, { nowMs: t * 1000 }), { valid: true, timestamp: String(t) });
  assert.equal(verifyEchoRoamSignature(`${raw} `, header, secret, { nowMs: t * 1000 }).valid, false);
  assert.equal(verifyEchoRoamSignature(raw, header, secret, { nowMs: (t + 301) * 1000 }).reason, 'timestamp_out_of_range');
  assert.equal(verifyEchoRoamSignature(raw, header, '', { nowMs: t * 1000 }).reason, 'missing_secret');
});

test('utilitaires : prix, redirections internes, cookies, limitation de débit', () => {
  const { parsePriceToCents, sanitizeNext, parseCookies, createRateLimiter } = _internals;
  assert.equal(parsePriceToCents('12,90'), 1290);
  assert.equal(parsePriceToCents('12.9'), 1290);
  assert.equal(parsePriceToCents('0'), null);
  assert.equal(parsePriceToCents('-3'), null);
  assert.equal(parsePriceToCents('12,999'), null);
  assert.equal(parsePriceToCents('abc'), null);
  assert.equal(parsePriceToCents('999999'), null);

  assert.equal(sanitizeNext('/compte?x=1'), '/compte?x=1');
  assert.equal(sanitizeNext('https://evil.test'), '/compte');
  assert.equal(sanitizeNext('//evil.test'), '/compte');
  assert.equal(sanitizeNext('/\\evil.test'), '/compte');
  assert.equal(sanitizeNext('javascript:alert(1)'), '/compte');

  assert.deepEqual(parseCookies('a=1; treksim_csrf=abc%3D; vide='), { a: '1', treksim_csrf: 'abc=', vide: '' });

  const limiter = createRateLimiter();
  assert.equal(limiter.hit('k', 2, 1000).allowed, true);
  assert.equal(limiter.hit('k', 2, 1000).allowed, true);
  const blocked = limiter.hit('k', 2, 1000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfter >= 1);
});

test('rendu Markdown : échappement HTML et placeholders juridiques', () => {
  const html = renderMarkdown('# Titre\n\nTexte **gras** et [[À CONFIRMER : identité]] <script>alert(1)</script>\n\n- élément `code`\n- [lien](/legal/cgv)');
  assert.match(html, /<h1>Titre<\/h1>/);
  assert.match(html, /<strong>gras<\/strong>/);
  assert.match(html, /<mark class="placeholder">\[\[À CONFIRMER : identité\]\]<\/mark>/);
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.match(html, /<a href="\/legal\/cgv">lien<\/a>/);
  assert.ok(!html.includes('<a href="http://'));
});

test('contenu généré (schéma, legal, assets) synchronisé avec les sources', () => {
  const generatedPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'generated.js');
  const current = fs.readFileSync(generatedPath, 'utf8');
  const { out } = buildGenerated();
  assert.equal(current, out, 'src/generated.js a divergé : lancer « npm run build:content »');
});
