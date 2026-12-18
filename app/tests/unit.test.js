import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { encryptJson, decryptJson, hashPassword, verifyPassword, hmacSha256Hex, parseEncryptionKey } from '../src/lib/crypto.js';
import { loadConfig, validateRuntimeConfig } from '../src/config.js';
import { verifyStripeSignature } from '../src/integrations/payment/stripe.js';
import { mapAiraloOrderResponse, stripHtml, createAiraloSupplier } from '../src/integrations/supplier/airalo.js';
import { _internals } from '../src/app.js';
import { renderMarkdown } from '../src/lib/markdown.js';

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
