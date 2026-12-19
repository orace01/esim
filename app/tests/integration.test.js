import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startTestApp, Client, placeDemoOrder, confirmDemoOrder, extractTokenFromLocation } from './helpers.js';
import { createUser } from '../src/services/auth.js';
import { decryptJson, hmacSha256Hex } from '../src/lib/crypto.js';
import { setPackageActive } from '../src/services/catalog.js';
import { assertCatalogAllowedInProduction } from '../src/services/catalog.js';
import { reconcilePendingMepayePayments } from '../src/services/payments.js';
import { loadConfig, validateRuntimeConfig } from '../src/config.js';

let ctx;
let db;
let passwordCounter = 0;
const uniquePassword = () => `Test-${crypto.randomBytes(12).toString('base64url')}`;

before(async () => {
  ctx = await startTestApp();
  db = ctx.db;
});

after(async () => {
  await ctx.close();
});

async function createAndLogin(role = 'member', email = `${role}-${++passwordCounter}@example.test`) {
  const password = uniquePassword();
  const user = await createUser(db, { email, password, role });
  const client = new Client(ctx.base);
  const login = await client.login(email, password);
  assert.equal(login.status, 303, 'connexion de test');
  return { user, password, email, client };
}

function latestOrderFor(email) {
  return db.prepare('SELECT * FROM orders WHERE email = ? ORDER BY created_at DESC LIMIT 1').get(email);
}

test('pages publiques, en-têtes de sécurité et documents juridiques', async () => {
  const client = new Client(ctx.base);
  const health = await client.get('/healthz');
  assert.equal(health.status, 200);
  assert.deepEqual(health.json(), { ok: true, service: 'treksim' });

  const home = await client.get('/');
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-security-policy'), /default-src 'self'/);
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(home.headers.get('x-frame-options'), 'DENY');
  assert.equal(home.headers.get('cache-control'), 'no-store');
  assert.equal(home.headers.get('x-powered-by'), null);
  assert.match(home.text, /<title>eSIM de voyage/);
  assert.match(home.text, /Catalogue de démonstration/);
  assert.match(home.text, /href="\/esim\/portugal"/);
  assert.match(home.text, /class="card-arrow" href="\/esim\/portugal" aria-label="Voir les forfaits eSIM Portugal"/);
  assert.match(home.text, /role="combobox"[^>]*aria-controls="destination-suggestions"/);
  assert.match(home.text, /placeholder="Où allez-vous \?"/);
  assert.match(home.text, /id="destination-suggestions"[^>]*role="listbox"[^>]*hidden/);
  assert.match(home.text, /data-destinations="[^"]*Japon/);
  const setCookie = home.headers.getSetCookie().join('; ');
  assert.match(setCookie, /treksim_csrf=/);
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Lax/);
  assert.equal(client.csrf().length > 20, true);

  const search = await client.get('/destinations?q=Japon');
  assert.equal(search.status, 200);
  assert.match(search.text, /eSIM Japon/);
  assert.doesNotMatch(search.text, /eSIM Portugal/);

  const allDestinations = await client.get('/destinations');
  assert.equal(allDestinations.status, 200);
  assert.match(allDestinations.text, /196 destinations disponibles/);
  assert.match(allDestinations.text, /aria-label="Filtrer par région"/);
  assert.match(allDestinations.text, /href="\/destinations\?region=Europe"/);
  const europe = await client.get('/destinations?region=Europe');
  assert.equal(europe.status, 200);
  assert.match(europe.text, /50 destinations en Europe/);
  assert.match(europe.text, /eSIM Portugal/);
  assert.doesNotMatch(europe.text, /href="\/esim\/japon"/);
  const accentSearch = await client.get('/destinations?q=etats');
  assert.equal(accentSearch.status, 200);
  assert.match(accentSearch.text, /eSIM États-Unis/);
  assert.doesNotMatch(accentSearch.text, /eSIM Portugal/);
  const allemagne = await client.get('/esim/allemagne');
  assert.equal(allemagne.status, 200);
  assert.match(allemagne.text, /eSIM Allemagne/);
  assert.match(allemagne.text, /Choisir cette offre/);
  assert.match(allemagne.text, /data-package-form/);
  assert.match(allemagne.text, /Détails du forfait/);
  assert.match(allemagne.text, /Spécifications techniques/);
  assert.match(allemagne.text, /Questions fréquentes/);
  assert.equal((allemagne.text.match(/<h1[\s>]/g) || []).length, 1);

  const xss = await client.get(`/destinations?q=${encodeURIComponent('<script>alert(1)</script>')}`);
  assert.equal(xss.status, 200);
  assert.ok(!xss.text.includes('<script>alert(1)</script>'));
  assert.ok(xss.text.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));

  const dest = await client.get('/esim/portugal');
  assert.equal(dest.status, 200);
  assert.match(dest.text, /value="demo-portugal-1go-7j" checked/);
  assert.match(dest.text, /form="country-package-form"/);
  assert.match(dest.text, /4,90\s*€/);
  assert.match(dest.text, /Démo/);
  assert.match(dest.text, /href="\/esim\/espagne"/);
  assert.match(dest.text, /data-summary-data>1 Go/);

  assert.equal((await client.get('/esim/destination-inconnue')).status, 404);
  assert.equal((await client.get('/page-inconnue')).status, 404);

  for (const slug of ['mentions-legales', 'cgv', 'confidentialite', 'cookies', 'remboursement', 'usage-acceptable', 'dpa']) {
    const legal = await client.get(`/legal/${slug}`);
    assert.equal(legal.status, 200, `/legal/${slug}`);
    assert.match(legal.text, /Version de travail/);
    assert.equal((legal.text.match(/<h1[\s>]/g) || []).length, 1, `/legal/${slug} doit avoir un seul h1`);
  }
  const cgv = await client.get('/legal/cgv');
  assert.match(cgv.text, /<mark class="placeholder">\[\[À CONFIRMER/);
  assert.equal((await client.get('/legal/inexistant')).status, 404);

  const css = await client.get('/static/styles.css');
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type'), /text\/css/);
  const traversal = await client.get('/static/..%2F.env.local');
  assert.equal(traversal.status, 404);
  assert.equal((await client.get('/.env.local')).status, 404);

  const robots = await client.get('/robots.txt');
  assert.equal(robots.status, 200);
  assert.match(robots.text, /Disallow: \/admin/);

  const adminAnon = await client.get('/admin');
  assert.equal(adminAnon.status, 303);
  assert.match(adminAnon.location, /^\/connexion\?next=/);
  const accountAnon = await client.get('/compte');
  assert.equal(accountAnon.status, 303);
  assert.equal(accountAnon.location, '/connexion?next=%2Fcompte');

  const webhookOnFixture = await client.request('POST', '/api/webhooks/stripe', { body: '{}', headers: { 'content-type': 'application/json' } });
  assert.equal(webhookOnFixture.status, 404);
  const mepayeWebhookOnFixture = await client.request('POST', '/api/webhooks/mepaye', { body: '{}', headers: { 'content-type': 'application/json' } });
  assert.equal(mepayeWebhookOnFixture.status, 404);
});

test('commande de démonstration : CSRF, prix serveur, paiement, livraison chiffrée et idempotence', async () => {
  const client = new Client(ctx.base);
  const pkg = db.prepare("SELECT * FROM packages WHERE sku = 'demo-portugal-1go-7j'").get();
  assert.ok(pkg);
  const ordersBefore = db.prepare('SELECT COUNT(*) AS n FROM orders').get().n;

  const checkout = await client.get('/commande?offre=demo-portugal-1go-7j');
  assert.equal(checkout.status, 200);
  assert.match(checkout.text, /4,90\s*€/);
  assert.match(checkout.text, /name="_csrf" value="[^"]+"/);

  const noCsrf = await client.request('POST', '/commande', { form: { offre: 'demo-portugal-1go-7j', email: 'sans-csrf@example.test', terms: '1' } });
  assert.equal(noCsrf.status, 403);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM orders').get().n, ordersBefore);
  assert.equal((await client.get('/commande?offre=offre-inconnue')).status, 404);

  const noTerms = await client.post('/commande', { offre: 'demo-portugal-1go-7j', email: 'voyageur@example.test' });
  assert.equal(noTerms.status, 303);
  assert.equal(noTerms.location, '/commande?offre=demo-portugal-1go-7j&erreur=terms_required');

  const badEmail = await client.post('/commande', { offre: 'demo-portugal-1go-7j', email: 'pas-un-email', terms: '1' });
  assert.equal(badEmail.status, 303);
  assert.match(badEmail.location, /erreur=invalid_email/);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM orders').get().n, ordersBefore);

  // Tentative de falsification du prix : le champ "total" est ignoré et le prix vient de la base.
  const created = await client.post('/commande', { offre: 'demo-portugal-1go-7j', email: 'voyageur@example.test', terms: '1', total: '1', price: '0.01' });
  assert.equal(created.status, 303);
  assert.match(created.location, /^\/demo-paiement\/fix_/);
  const order = latestOrderFor('voyageur@example.test');
  assert.equal(order.total_cents, pkg.sale_price_cents);
  assert.equal(order.status, 'pending_payment');
  assert.equal(order.terms_version, '2026-12-18');
  assert.equal(order.is_demo, 1);
  const payment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(order.id);
  assert.equal(payment.status, 'pending');
  assert.match(payment.provider_ref, /^fix_/);
  const token = extractTokenFromLocation(created.location);
  assert.ok(token && token.length > 30);

  const payPath = new URL(created.location, ctx.base).pathname;
  const payPage = await client.get(`${payPath}?t=${encodeURIComponent(token)}`);
  assert.equal(payPage.status, 200);
  assert.match(payPage.text, /Paiement de démonstration/);
  assert.match(payPage.headers.get('content-security-policy'), /frame-ancestors 'none'/);

  const wrongToken = await client.get(`${payPath}?t=jeton-invalide`);
  assert.equal(wrongToken.status, 404);

  // Paiement sans CSRF refusé, sans changement d'état.
  const payNoCsrf = await client.request('POST', payPath, { form: { t: token, action: 'confirm' } });
  assert.equal(payNoCsrf.status, 403);
  assert.equal(latestOrderFor('voyageur@example.test').status, 'pending_payment');

  const confirmed = await client.post(payPath, { t: token, action: 'confirm' });
  assert.equal(confirmed.status, 303);
  assert.equal(confirmed.location, `/order/${token}`);

  const delivered = await client.get(confirmed.location);
  assert.equal(delivered.status, 200);
  assert.match(delivered.headers.get('cache-control'), /no-store/);
  assert.match(delivered.text, /Votre eSIM est prête/);
  assert.match(delivered.text, /Démonstration/);
  assert.match(delivered.text, /<img src="data:image\/png;base64,/);
  assert.match(delivered.text, /LPA:1\$demo\.treksim\.invalid\$DEMO-TRK-/);
  assert.match(delivered.text, /<meta name="robots" content="noindex, nofollow">/);

  const orderAfter = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
  assert.equal(orderAfter.status, 'provisioned');
  assert.ok(orderAfter.provisioned_at);
  assert.equal(db.prepare('SELECT status FROM payments WHERE order_id = ?').get(order.id).status, 'paid');
  const esim = db.prepare('SELECT * FROM esims WHERE order_id = ?').get(order.id);
  assert.ok(esim);
  assert.match(esim.delivery_enc, /^v1\./);
  assert.ok(!esim.delivery_enc.includes('LPA:'));
  assert.ok(!esim.delivery_enc.includes('DEMO-TRK-'));
  const decrypted = decryptJson(esim.delivery_enc, ctx.config.encryptionKey);
  assert.equal(decrypted.demo, true);
  assert.match(decrypted.qrPayload, /^LPA:1\$demo\.treksim\.invalid\$/);
  assert.equal(esim.delivery_enc, db.prepare('SELECT delivery_enc FROM esims WHERE order_id = ?').get(order.id).delivery_enc);

  const auditActions = db.prepare("SELECT action FROM audit_logs WHERE entity_type = 'order' AND entity_id = ? ORDER BY id").all(order.id).map((r) => r.action);
  assert.deepEqual(auditActions, ['order.created', 'payment.confirmed', 'provisioning.succeeded']);

  // Relance idempotente du paiement : aucun doublon d'eSIM, de paiement ou d'événement.
  const replay = await client.post(payPath, { t: token, action: 'confirm' });
  assert.equal(replay.status, 303);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM esims WHERE order_id = ?').get(order.id).n, 1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM payments WHERE order_id = ?').get(order.id).n, 1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM payment_events WHERE order_id = ?').get(order.id).n, 1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM jobs WHERE order_id = ?').get(order.id).n, 1);

  const status = await client.get(`/api/orders/${encodeURIComponent(token)}/status`);
  assert.equal(status.status, 200);
  assert.equal(status.json().status, 'provisioned');
  assert.equal((await client.get('/api/orders/jeton-invalide/status')).status, 404);
  assert.equal((await client.get('/order/jeton-invalide')).status, 404);
  assert.equal((await new Client(ctx.base).get(`/order/${encodeURIComponent(token)}`)).status, 200, 'le lien de suivi est un capability token');
});

test('annulation de paiement de démonstration et refus de confirmer une commande annulée', async () => {
  const client = new Client(ctx.base);
  const orderData = await placeDemoOrder(client, 'demo-japon-3go-15j', 'annulation@example.test');
  const payPath = new URL(orderData.payPath, ctx.base).pathname;
  const payPage = await client.get(orderData.payPath);
  assert.equal(payPage.status, 200);

  const cancelled = await client.post(payPath, { t: orderData.token, action: 'cancel' });
  assert.equal(cancelled.status, 303);
  assert.equal(cancelled.location, `/order/${orderData.token}?ok=cancelled`);
  const page = await client.get(cancelled.location);
  assert.equal(page.status, 200);
  assert.match(page.text, /Commande annulée/);
  let order = latestOrderFor('annulation@example.test');
  assert.equal(order.status, 'cancelled');
  assert.equal(db.prepare('SELECT status FROM payments WHERE order_id = ?').get(order.id).status, 'failed');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM esims WHERE order_id = ?').get(order.id).n, 0);

  const tryConfirm = await client.post(payPath, { t: orderData.token, action: 'confirm' });
  assert.equal(tryConfirm.status, 303);
  order = latestOrderFor('annulation@example.test');
  assert.equal(order.status, 'cancelled');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM esims WHERE order_id = ?').get(order.id).n, 0);
});

test('compte client : inscription, session, commandes rattachées, isolation et déconnexion', async () => {
  const client = new Client(ctx.base);
  await client.get('/inscription');
  const mismatch = await client.post('/inscription', {
    email: 'membre1@example.test', password: 'MotDePasseTest!2026', password_confirm: 'AutreMotDePasse!2026',
  });
  assert.equal(mismatch.status, 400);
  assert.match(mismatch.text, /ne correspondent pas/);

  const weak = await client.post('/inscription', {
    email: 'membre1@example.test', password: 'court', password_confirm: 'court',
  });
  assert.equal(weak.status, 400);
  assert.match(weak.text, /entre 10 et 128 caractères/);

  const register = await client.post('/inscription', {
    email: 'Membre1@Example.test', password: 'MotDePasseTest!2026', password_confirm: 'MotDePasseTest!2026',
  });
  assert.equal(register.status, 303);
  assert.equal(register.location, '/compte?ok=bienvenue');
  const sessionCookie = register.headers.getSetCookie().find((c) => c.startsWith('treksim_session='));
  assert.ok(sessionCookie);
  assert.match(sessionCookie, /HttpOnly/);
  assert.match(sessionCookie, /SameSite=Lax/);
  const cookieClone = new Client(ctx.base);
  cookieClone.cookies = new Map(client.cookies);

  const account = await client.get('/compte');
  assert.equal(account.status, 200);
  assert.match(account.text, /Bonjour, membre1@example.test/);

  // Commande passée connecté : rattachée au compte et consultable avec QR.
  const orderData = await placeDemoOrder(client, 'demo-italie-1go-7j', 'membre1@example.test');
  const placed = await confirmDemoOrder(client, orderData);
  assert.equal(placed.page.status, 200);
  assert.match(placed.page.text, /Votre eSIM est prête/);
  const order = latestOrderFor('membre1@example.test');
  assert.ok(order.user_id);
  const listed = await client.get('/compte');
  assert.match(listed.text, new RegExp(order.reference));
  const detail = await client.get(`/compte/commandes/${encodeURIComponent(order.id)}`);
  assert.equal(detail.status, 200);
  assert.match(detail.text, /Votre eSIM est prête/);
  assert.match(detail.text, /<img src="data:image\/png;base64,/);

  // Un autre membre ne peut pas consulter cette commande.
  const other = new Client(ctx.base);
  await other.get('/inscription');
  const otherReg = await other.post('/inscription', {
    email: 'membre2@example.test', password: 'MotDePasseTest!2026', password_confirm: 'MotDePasseTest!2026',
  });
  assert.equal(otherReg.status, 303);
  assert.equal((await other.get(`/compte/commandes/${encodeURIComponent(order.id)}`)).status, 404);
  const memberAdmin = await other.get('/admin');
  assert.equal(memberAdmin.status, 403);
  assert.match(memberAdmin.text, /Accès refusé/);

  // Déconnexion : le cookie copié avant déconnexion devient inutilisable.
  const logout = await client.post('/deconnexion', {});
  assert.equal(logout.status, 303);
  assert.equal((await client.get('/compte')).status, 303);
  assert.equal((await cookieClone.get('/compte')).status, 303);

  // Connexion : message générique en cas d'échec, succès et rotation CSRF.
  const badLoginClient = new Client(ctx.base);
  await badLoginClient.get('/connexion');
  const badLogin = await badLoginClient.post('/connexion', { email: 'membre1@example.test', password: 'MauvaisMotDePasse!2026', next: '/compte' });
  assert.equal(badLogin.status, 401);
  assert.match(badLogin.text, /E-mail ou mot de passe incorrect/);
  assert.ok(!badLogin.text.includes('MauvaisMotDePasse!2026'));

  const goodClient = new Client(ctx.base);
  await goodClient.get('/connexion?next=/compte');
  const csrfBefore = goodClient.csrf();
  const goodLogin = await goodClient.post('/connexion', { email: 'membre1@example.test', password: 'MotDePasseTest!2026', next: '//evil.test' });
  assert.equal(goodLogin.status, 303);
  assert.equal(goodLogin.location, '/compte');
  assert.notEqual(goodClient.csrf(), csrfBefore);
  assert.equal((await goodClient.get('/compte')).status, 200);
  // L'ancien jeton CSRF n'est plus accepté après rotation.
  const staleCsrf = await goodClient.post('/contact', {
    _csrf: csrfBefore, email: 'membre1@example.test', subject: 'Test CSRF', message: 'Message suffisamment long pour être accepté.', category: 'general',
  });
  assert.equal(staleCsrf.status, 403);
});

test('back-office : rôles, prix plancher, audit, support et remboursement', async () => {
  const admin = await createAndLogin('admin', 'admin@example.test');
  const support = await createAndLogin('support', 'support@example.test');
  assert.equal((await admin.client.get('/admin')).status, 200);
  assert.equal((await support.client.get('/admin')).status, 200);

  // Commande livrée pour les tests admin (celle du test précédent).
  const order = db.prepare("SELECT * FROM orders WHERE email = 'membre1@example.test' ORDER BY created_at DESC LIMIT 1").get();
  assert.equal(order.status, 'provisioned');
  const deliveryPayload = decryptJson(db.prepare('SELECT delivery_enc FROM esims WHERE order_id = ?').get(order.id).delivery_enc, ctx.config.encryptionKey).qrPayload;
  assert.ok(deliveryPayload.length > 10);

  const dashboard = await admin.client.get('/admin');
  assert.match(dashboard.text, /Tableau de bord/);
  assert.match(dashboard.text, /Encaissé/);
  const ordersPage = await admin.client.get('/admin/commandes?statut=provisioned');
  assert.match(ordersPage.text, new RegExp(order.reference));
  const filteredOut = await admin.client.get('/admin/commandes?statut=refunded&q=' + encodeURIComponent(order.reference));
  assert.ok(!filteredOut.text.includes(`/admin/commandes/${order.id}`));
  const detail = await admin.client.get(`/admin/commandes/${encodeURIComponent(order.id)}`);
  assert.equal(detail.status, 200);
  assert.match(detail.text, /Livraison eSIM/);
  assert.ok(!detail.text.includes(deliveryPayload), 'le payload eSIM réel ne doit pas apparaître dans le back-office');
  assert.match(detail.text, /AES-256-GCM/);

  const pkg = db.prepare("SELECT * FROM packages WHERE sku = 'demo-espagne-1go-7j'").get();
  assert.ok(pkg);
  const floor = Math.max(pkg.unit_cost_eur_cents, pkg.min_sale_price_eur_cents);
  const below = await admin.client.post(`/admin/offres/${pkg.id}/prix`, { prix: '0,50', motif: 'Test prix trop bas' });
  assert.equal(below.status, 303);
  assert.equal(below.location, '/admin/catalogue?erreur=price_below_floor');
  assert.equal(db.prepare('SELECT sale_price_cents FROM packages WHERE id = ?').get(pkg.id).sale_price_cents, pkg.sale_price_cents);

  const invalidPrice = await admin.client.post(`/admin/offres/${pkg.id}/prix`, { prix: 'abc', motif: 'Test prix invalide' });
  assert.equal(invalidPrice.location, '/admin/catalogue?erreur=invalid_price');

  const noReason = await admin.client.post(`/admin/offres/${pkg.id}/prix`, { prix: ((floor + 100) / 100).toFixed(2).replace('.', ','), motif: 'x' });
  assert.equal(noReason.location, '/admin/catalogue?erreur=reason_required');

  const newPrice = Math.max(pkg.sale_price_cents, floor) + 50;
  const updated = await admin.client.post(`/admin/offres/${pkg.id}/prix`, { prix: (newPrice / 100).toFixed(2).replace('.', ','), motif: 'Ajustement de test' });
  assert.equal(updated.status, 303);
  assert.equal(updated.location, '/admin/catalogue?ok=price_updated');
  assert.equal(db.prepare('SELECT sale_price_cents FROM packages WHERE id = ?').get(pkg.id).sale_price_cents, newPrice);
  const priceAudit = db.prepare("SELECT * FROM audit_logs WHERE action = 'package.price_updated' AND entity_id = ? ORDER BY id DESC LIMIT 1").get(pkg.id);
  assert.ok(priceAudit);
  assert.equal(JSON.parse(priceAudit.metadata_json).to_cents, newPrice);

  // Le support peut consulter mais pas modifier les prix ni rembourser.
  const supportCatalog = await support.client.get('/admin/catalogue');
  assert.equal(supportCatalog.status, 200);
  assert.ok(!supportCatalog.text.includes('Modifier'));
  const supportPrice = await support.client.post(`/admin/offres/${pkg.id}/prix`, { prix: '99,00', motif: 'Tentative support' });
  assert.equal(supportPrice.status, 403);
  assert.equal(db.prepare('SELECT sale_price_cents FROM packages WHERE id = ?').get(pkg.id).sale_price_cents, newPrice);

  // Dernière offre active d'une destination non désactivable.
  const portugal = db.prepare("SELECT id FROM destinations WHERE slug = 'portugal'").get();
  const portugalPackages = db.prepare('SELECT * FROM packages WHERE destination_id = ? ORDER BY is_active DESC').all(portugal.id);
  assert.equal(portugalPackages.length, 4);
  let threw = null;
  try { setPackageActive(db, admin.user, portugalPackages[0].id, true); } catch (error) { threw = error; }
  assert.equal(threw, null);
  const toggled = await admin.client.post(`/admin/offres/${portugalPackages[0].id}/statut`, { active: '0' });
  assert.equal(toggled.location, '/admin/catalogue?ok=package_updated');
  assert.equal(db.prepare('SELECT is_active FROM packages WHERE id = ?').get(portugalPackages[0].id).is_active, 0);
  await admin.client.post(`/admin/offres/${portugalPackages[0].id}/statut`, { active: '1' });

  // Destination : activation/désactivation.
  const france = db.prepare("SELECT id FROM destinations WHERE slug = 'france'").get();
  const franceOff = await admin.client.post(`/admin/destinations/${france.id}/statut`, { active: '0' });
  assert.equal(franceOff.location, '/admin/catalogue?ok=destination_updated');
  assert.equal((await admin.client.get('/esim/france')).status, 404);
  await admin.client.post(`/admin/destinations/${france.id}/statut`, { active: '1' });
  assert.equal((await admin.client.get('/esim/france')).status, 200);

  // Gestion des rôles : pas d'auto-modification, révocation des sessions du compte modifié.
  const third = await createAndLogin('member', 'troisieme@example.test');
  const usersPage = await admin.client.get('/admin/utilisateurs');
  assert.match(usersPage.text, /troisieme@example\.test/);
  const selfChange = await admin.client.post(`/admin/utilisateurs/${admin.user.id}/role`, { role: 'member' });
  assert.equal(selfChange.location, '/admin/utilisateurs?erreur=self_role_change');
  const promote = await admin.client.post(`/admin/utilisateurs/${third.user.id}/role`, { role: 'support' });
  assert.equal(promote.location, '/admin/utilisateurs?ok=role_updated');
  assert.equal(db.prepare('SELECT role FROM users WHERE id = ?').get(third.user.id).role, 'support');
  assert.equal((await third.client.get('/compte')).status, 303, 'sessions révoquées après changement de rôle');

  // Support : création publique, échappement XSS, traitement back-office.
  const visitor = new Client(ctx.base);
  await visitor.get('/contact?commande=' + encodeURIComponent(order.reference));
  const badTicket = await visitor.post('/contact', {
    email: 'visiteur@example.test', order_reference: order.reference, category: 'commande', subject: 'Court', message: 'court',
  });
  assert.equal(badTicket.status, 400);
  assert.match(badTicket.text, /au moins 10 caractères/);
  const ticket = await visitor.post('/contact', {
    email: 'visiteur@example.test', order_reference: order.reference, category: 'commande',
    subject: '<script>alert(1)</script> Aide', message: 'Bonjour, ma question concerne ma commande de test.',
  });
  assert.equal(ticket.status, 303);
  const ticketRef = new URL(ticket.location, ctx.base).searchParams.get('ref');
  assert.match(ticketRef, /^SUP-[A-Z0-9]{8}$/);
  const thanks = await visitor.get(ticket.location);
  assert.match(thanks.text, new RegExp(ticketRef));

  const supportPage = await support.client.get('/admin/support');
  assert.equal(supportPage.status, 200);
  assert.match(supportPage.text, new RegExp(ticketRef));
  assert.ok(!supportPage.text.includes('<script>alert(1)</script> Aide'));
  assert.ok(supportPage.text.includes('&lt;script&gt;alert(1)&lt;/script&gt; Aide'));
  const ticketRow = db.prepare('SELECT * FROM support_tickets WHERE reference = ?').get(ticketRef);
  const updatedTicket = await support.client.post(`/admin/support/${ticketRow.id}`, { status: 'resolved', priority: 'high' });
  assert.equal(updatedTicket.location, '/admin/support?ok=ticket_updated');
  const ticketAfter = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketRow.id);
  assert.equal(ticketAfter.status, 'resolved');
  assert.equal(ticketAfter.priority, 'high');

  // Remboursement : confirmation exacte, droits admin, fournisseur de paiement.
  const wrongRefund = await admin.client.post(`/admin/commandes/${order.id}/rembourser`, { confirmation: 'TRK-MAUVAISE' });
  assert.equal(wrongRefund.location, `/admin/commandes/${encodeURIComponent(order.id)}?erreur=confirmation_mismatch`);
  assert.equal(db.prepare('SELECT status FROM orders WHERE id = ?').get(order.id).status, 'provisioned');
  const supportRefund = await support.client.post(`/admin/commandes/${order.id}/rembourser`, { confirmation: order.reference });
  assert.equal(supportRefund.status, 303);
  assert.match(supportRefund.location, /erreur=forbidden/);
  assert.equal(db.prepare('SELECT status FROM orders WHERE id = ?').get(order.id).status, 'provisioned');

  const refund = await admin.client.post(`/admin/commandes/${order.id}/rembourser`, { confirmation: order.reference });
  assert.equal(refund.status, 303);
  assert.equal(refund.location, `/admin/commandes/${encodeURIComponent(order.id)}?ok=refunded`);
  const refunded = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
  assert.equal(refunded.status, 'refunded');
  assert.ok(refunded.refunded_at);
  assert.equal(db.prepare('SELECT status FROM payments WHERE order_id = ?').get(order.id).status, 'refunded');
  const refundAudit = db.prepare("SELECT * FROM audit_logs WHERE action = 'order.refunded' AND entity_id = ?").get(order.id);
  assert.ok(refundAudit);
  const secondRefund = await admin.client.post(`/admin/commandes/${order.id}/rembourser`, { confirmation: order.reference });
  assert.equal(secondRefund.location, `/admin/commandes/${encodeURIComponent(order.id)}?erreur=invalid_state`);

  const auditPage = await admin.client.get('/admin/audit');
  assert.equal(auditPage.status, 200);
  assert.match(auditPage.text, /package\.price_updated/);
  assert.match(auditPage.text, /order\.refunded/);
  assert.match(auditPage.text, /support\.updated/);
});

test('limitation de débit : contact et connexion', async () => {
  const client = new Client(ctx.base);
  await client.get('/contact');
  // Les tests précédents ont déjà consommé 2 requêtes contact depuis cette IP.
  let last;
  for (let i = 0; i < 6; i += 1) {
    last = await client.post('/contact', {
      email: 'flood@example.test', subject: `Test limiter ${i}`, message: 'Message de test pour vérifier la limitation de débit.', category: 'autre',
    });
    if (last.status === 429) break;
  }
  assert.equal(last.status, 429);
  assert.ok(last.headers.get('retry-after'));

  const loginClient = new Client(ctx.base);
  await loginClient.get('/connexion');
  let lastLogin;
  for (let i = 0; i < 10; i += 1) {
    lastLogin = await loginClient.post('/connexion', { email: 'inconnu-limite@example.test', password: 'MauvaisMotDePasse!2026', next: '/compte' });
    if (lastLogin.status === 429) break;
  }
  assert.equal(lastLogin.status, 429);
  assert.match(lastLogin.text, /Trop de tentatives/);
});

test('webhooks Stripe : signature, idempotence, montant, expiration et traitement asynchrone', async () => {
  const createdCheckouts = [];
  const fakeStripe = {
    name: 'stripe',
    demo: false,
    async createCheckout({ order }) {
      const providerRef = `cs_test_${createdCheckouts.length + 1}`;
      createdCheckouts.push({ providerRef, orderId: order.id });
      return { providerRef, redirectUrl: `https://checkout.stripe.test/pay/${providerRef}` };
    },
    async refund() { return { providerRef: 're_test_1', status: 'succeeded' }; },
  };
  const webhookSecret = 'whsec_test_factice';
  const stripeCtx = await startTestApp({
    configOverrides: { paymentProvider: 'stripe', stripeSecretKey: 'sk_test_factice', stripeWebhookSecret: webhookSecret },
    paymentProvider: fakeStripe,
  });
  try {
    const client = new Client(stripeCtx.base);
    const sign = (payload, { timestamp = Math.floor(Date.now() / 1000), secret = webhookSecret } = {}) => {
      const body = JSON.stringify(payload);
      const signature = hmacSha256Hex(secret, `${timestamp}.${body}`);
      return { body, header: `t=${timestamp},v1=${signature}` };
    };
    const sendWebhook = async (payload, opts = {}) => {
      const { body, header } = sign(payload, opts);
      return client.request('POST', '/api/webhooks/stripe', {
        body,
        headers: { 'content-type': 'application/json', 'stripe-signature': opts.headerOverride ?? header },
      });
    };
    const waitForOrderStatus = async (orderId, expected, timeoutMs = 1500) => {
      const start = Date.now();
      while (Date.now() - start < timeoutMs) {
        const row = stripeCtx.db.prepare('SELECT status FROM orders WHERE id = ?').get(orderId);
        if (row.status === expected) return row;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      return stripeCtx.db.prepare('SELECT status FROM orders WHERE id = ?').get(orderId);
    };
    const makeOrder = async (email) => {
      const orderData = await placeDemoOrder(client, 'demo-canada-1go-7j', email);
      const order = stripeCtx.db.prepare('SELECT * FROM orders WHERE email = ? ORDER BY created_at DESC LIMIT 1').get(email);
      assert.equal(order.status, 'pending_payment');
      assert.equal(order.payment_provider, 'stripe');
      assert.ok(order.created_at);
      return order;
    };
    const order1 = await makeOrder('stripe1@example.test');
    const checkout1 = createdCheckouts[createdCheckouts.length - 1];
    assert.equal(checkout1.orderId, order1.id);
    assert.equal(stripeCtx.db.prepare('SELECT provider_ref FROM payments WHERE order_id = ?').get(order1.id).provider_ref, checkout1.providerRef);

    const eventPaid = {
      id: 'evt_test_paid_1', type: 'checkout.session.completed',
      data: { object: { id: checkout1.providerRef, payment_intent: 'pi_test_1', amount_total: order1.total_cents, currency: 'eur', metadata: { order_id: order1.id } } },
    };

    // Signature invalide → 400, aucun effet.
    const invalid = await client.request('POST', '/api/webhooks/stripe', {
      body: JSON.stringify(eventPaid), headers: { 'content-type': 'application/json', 'stripe-signature': 't=1,v1=deadbeef' },
    });
    assert.equal(invalid.status, 400);
    assert.equal(stripeCtx.db.prepare('SELECT status FROM orders WHERE id = ?').get(order1.id).status, 'pending_payment');

    // Signature valide mais trop ancienne → 400.
    const stale = await sendWebhook(eventPaid, { timestamp: Math.floor(Date.now() / 1000) - 3600 });
    assert.equal(stale.status, 400);

    // Événement valide → 200, commande payée puis livrée en arrière-plan.
    const ok = await sendWebhook(eventPaid);
    assert.equal(ok.status, 200);
    assert.equal(ok.json().received, true);
    const paidRow = await waitForOrderStatus(order1.id, 'provisioned');
    assert.equal(paidRow.status, 'provisioned');
    const payment1 = stripeCtx.db.prepare('SELECT * FROM payments WHERE order_id = ?').get(order1.id);
    assert.equal(payment1.status, 'paid');
    assert.equal(payment1.provider_payment_ref, 'pi_test_1');
    assert.equal(stripeCtx.db.prepare('SELECT COUNT(*) AS n FROM esims WHERE order_id = ?').get(order1.id).n, 1);
    const evt1 = stripeCtx.db.prepare("SELECT * FROM payment_events WHERE provider = 'stripe' AND event_id = 'evt_test_paid_1'").get();
    assert.equal(evt1.processed, 1);
    assert.equal(evt1.signature_valid, 1);

    // Rejeu du même événement → 200 sans doublon.
    const duplicate = await sendWebhook(eventPaid);
    assert.equal(duplicate.status, 200);
    assert.equal(stripeCtx.db.prepare("SELECT COUNT(*) AS n FROM payment_events WHERE provider = 'stripe' AND event_id = 'evt_test_paid_1'").get().n, 1);
    assert.equal(stripeCtx.db.prepare('SELECT COUNT(*) AS n FROM esims WHERE order_id = ?').get(order1.id).n, 1);

    // Montant incohérent → 400, commande non payée, événement marqué en erreur.
    const order2 = await makeOrder('stripe2@example.test');
    const checkout2 = createdCheckouts[createdCheckouts.length - 1];
    const badAmount = {
      id: 'evt_test_bad_amount', type: 'checkout.session.completed',
      data: { object: { id: checkout2.providerRef, payment_intent: 'pi_test_2', amount_total: 1, currency: 'eur', metadata: { order_id: order2.id } } },
    };
    const mismatch = await sendWebhook(badAmount);
    assert.equal(mismatch.status, 400);
    assert.equal(stripeCtx.db.prepare('SELECT status FROM orders WHERE id = ?').get(order2.id).status, 'pending_payment');
    assert.equal(stripeCtx.db.prepare("SELECT error_code FROM payment_events WHERE event_id = 'evt_test_bad_amount'").get().error_code, 'AMOUNT_MISMATCH');

    // Devise incohérente → 400 également.
    const badCurrency = {
      id: 'evt_test_bad_currency', type: 'checkout.session.completed',
      data: { object: { id: checkout2.providerRef, payment_intent: 'pi_test_2', amount_total: order2.total_cents, currency: 'usd', metadata: { order_id: order2.id } } },
    };
    assert.equal((await sendWebhook(badCurrency)).status, 400);
    assert.equal(stripeCtx.db.prepare('SELECT status FROM orders WHERE id = ?').get(order2.id).status, 'pending_payment');

    // Événement correct avec un autre identifiant → succès.
    const good2 = {
      id: 'evt_test_paid_2', type: 'checkout.session.completed',
      data: { object: { id: checkout2.providerRef, payment_intent: 'pi_test_2', amount_total: order2.total_cents, currency: 'eur', metadata: { order_id: order2.id } } },
    };
    assert.equal((await sendWebhook(good2)).status, 200);
    assert.equal((await waitForOrderStatus(order2.id, 'provisioned')).status, 'provisioned');

    // Expiration puis événement de paiement tardif : la commande reste annulée.
    const order3 = await makeOrder('stripe3@example.test');
    const checkout3 = createdCheckouts[createdCheckouts.length - 1];
    const expired = await sendWebhook({
      id: 'evt_test_expired', type: 'checkout.session.expired',
      data: { object: { id: checkout3.providerRef, metadata: { order_id: order3.id } } },
    });
    assert.equal(expired.status, 200);
    assert.equal(stripeCtx.db.prepare('SELECT status FROM orders WHERE id = ?').get(order3.id).status, 'cancelled');
    assert.equal(stripeCtx.db.prepare('SELECT status FROM payments WHERE order_id = ?').get(order3.id).status, 'failed');
    const latePaid = await sendWebhook({
      id: 'evt_test_late_paid', type: 'checkout.session.completed',
      data: { object: { id: checkout3.providerRef, payment_intent: 'pi_test_3', amount_total: order3.total_cents, currency: 'eur', metadata: { order_id: order3.id } } },
    });
    assert.equal(latePaid.status, 200);
    assert.equal(stripeCtx.db.prepare('SELECT status FROM orders WHERE id = ?').get(order3.id).status, 'cancelled');
    assert.equal(stripeCtx.db.prepare('SELECT COUNT(*) AS n FROM esims WHERE order_id = ?').get(order3.id).n, 0);

    // Événement ignoré (non pertinent) → 200.
    assert.equal((await sendWebhook({ id: 'evt_test_other', type: 'customer.created', data: { object: {} } })).status, 200);
  } finally {
    await stripeCtx.close();
  }
});

test('paiements MePAYE : webhook signé, vérification serveur, retour client et reprise', async () => {
  const webhookSecret = 'whsec_mepaye_factice';
  const remotePayments = new Map();
  const createdCheckouts = [];
  let counter = 0;
  let deliveryCounter = 0;
  const fakeMepaye = {
    name: 'mepaye',
    demo: false,
    async createCheckout({ order }) {
      const providerRef = `pay_mep_${++counter}`;
      remotePayments.set(providerRef, {
        id: providerRef,
        externalReference: order.reference,
        amount: order.total_cents,
        currency: order.currency,
        payment_status: 'pending',
        status: 'PENDING',
        test: false,
      });
      createdCheckouts.push({ providerRef, orderId: order.id, rawToken: order.rawToken, reference: order.reference });
      return { providerRef, redirectUrl: `https://pay.mepaye.test/checkout/${providerRef}` };
    },
    async getPayment(paymentId) {
      const remote = remotePayments.get(String(paymentId));
      if (!remote) {
        const error = new Error('Paiement MePAYE introuvable.');
        error.code = 'payment_not_found';
        throw error;
      }
      return { ...remote };
    },
    async refund() {
      const error = new Error('Remboursement non automatisé.');
      error.code = 'MEPAYE_REFUND_UNSUPPORTED';
      throw error;
    },
  };
  const mepayeCtx = await startTestApp({
    configOverrides: {
      paymentProvider: 'mepaye',
      mepayeApiKey: 'mp_live_factice',
      mepayeWebhookSecret: webhookSecret,
      mepayeBaseUrl: 'https://mepaye.test',
    },
    paymentProvider: fakeMepaye,
  });
  try {
    const client = new Client(mepayeCtx.base);
    const sendWebhook = async (payload, { secret = webhookSecret, signature = null } = {}) => {
      const body = JSON.stringify(payload);
      const header = signature ?? `sha256=${hmacSha256Hex(secret, body)}`;
      return client.request('POST', '/api/webhooks/mepaye', {
        body,
        headers: {
          'content-type': 'application/json',
          'x-mepaye-signature': header,
          'x-mepaye-event': payload.event || 'unknown',
          'x-mepaye-delivery': `dlv_${++deliveryCounter}`,
        },
      });
    };
    const placeMepayeOrder = async (email) => {
      const checkoutPage = await client.get('/commande?offre=demo-portugal-1go-7j');
      assert.equal(checkoutPage.status, 200);
      const created = await client.post('/commande', { offre: 'demo-portugal-1go-7j', email, terms: '1' });
      assert.equal(created.status, 303, email);
      assert.match(created.location, /^https:\/\/pay\.mepaye\.test\/checkout\/pay_mep_/);
      const order = mepayeCtx.db.prepare('SELECT * FROM orders WHERE email = ? ORDER BY created_at DESC LIMIT 1').get(email);
      const checkout = createdCheckouts.find((item) => item.orderId === order.id);
      assert.ok(checkout);
      assert.equal(order.status, 'pending_payment');
      assert.equal(order.payment_provider, 'mepaye');
      const payment = mepayeCtx.db.prepare('SELECT * FROM payments WHERE order_id = ?').get(order.id);
      assert.equal(payment.provider, 'mepaye');
      assert.equal(payment.provider_ref, checkout.providerRef);
      assert.equal(payment.status, 'pending');
      return { order, checkout, returnPath: `/order/${encodeURIComponent(checkout.rawToken)}?paiement=retour` };
    };
    const orderStatus = (id) => mepayeCtx.db.prepare('SELECT status FROM orders WHERE id = ?').get(id).status;
    const waitForOrderStatus = async (orderId, expected, timeoutMs = 2000) => {
      const start = Date.now();
      while (Date.now() - start < timeoutMs) {
        const row = mepayeCtx.db.prepare('SELECT status FROM orders WHERE id = ?').get(orderId);
        if (row.status === expected) return row;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      return mepayeCtx.db.prepare('SELECT status FROM orders WHERE id = ?').get(orderId);
    };
    const webhookData = (checkout, reference, extra = {}) => ({
      id: checkout.providerRef,
      externalReference: reference,
      status: 'PAID',
      amount: 490,
      currency: 'EUR',
      test: false,
      ...extra,
    });

    // 1. Commande payée via webhook signé ; un webhook sur paiement encore pending ne livre rien.
    const first = await placeMepayeOrder('mepaye1@example.test');
    const ref1 = first.checkout.providerRef;
    const invalidSignature = await sendWebhook(
      { event: 'payment.succeeded', data: webhookData(first.checkout, first.order.reference) },
      { signature: `sha256=${hmacSha256Hex('mauvais-secret', '{}')}` },
    );
    assert.equal(invalidSignature.status, 401);
    assert.equal(orderStatus(first.order.id), 'pending_payment');

    const stillPending = await sendWebhook({ event: 'payment.succeeded', data: webhookData(first.checkout, first.order.reference) });
    assert.equal(stillPending.status, 200);
    assert.equal(stillPending.json().received, true);
    assert.equal(orderStatus(first.order.id), 'pending_payment');
    assert.equal(mepayeCtx.db.prepare('SELECT COUNT(*) AS n FROM esims WHERE order_id = ?').get(first.order.id).n, 0);

    const pendingReturn = await client.get(first.returnPath);
    assert.equal(pendingReturn.status, 200);
    assert.match(pendingReturn.text, /Paiement en attente/);
    assert.equal(orderStatus(first.order.id), 'pending_payment');

    Object.assign(remotePayments.get(ref1), { payment_status: 'paid', status: 'PAID', paid_at: new Date().toISOString() });
    const paidWebhook = { event: 'payment.succeeded', data: webhookData(first.checkout, first.order.reference) };
    const paidAck = await sendWebhook(paidWebhook);
    assert.equal(paidAck.status, 200);
    assert.equal((await waitForOrderStatus(first.order.id, 'provisioned')).status, 'provisioned');
    const paidPayment = mepayeCtx.db.prepare('SELECT * FROM payments WHERE order_id = ?').get(first.order.id);
    assert.equal(paidPayment.status, 'paid');
    assert.equal(mepayeCtx.db.prepare('SELECT COUNT(*) AS n FROM esims WHERE order_id = ?').get(first.order.id).n, 1);
    const paidEvent = mepayeCtx.db.prepare("SELECT * FROM payment_events WHERE provider = 'mepaye' AND event_id = ?").get(`mepaye-${ref1}-paid`);
    assert.ok(paidEvent);
    assert.equal(paidEvent.processed, 1);
    assert.equal(paidEvent.signature_valid, 1);

    // Rejeu webhook et retour sur la page : aucun doublon.
    assert.equal((await sendWebhook(paidWebhook)).status, 200);
    const deliveredPage = await client.get(first.returnPath);
    assert.equal(deliveredPage.status, 200);
    assert.match(deliveredPage.text, /Votre eSIM est prête/);
    assert.equal(mepayeCtx.db.prepare('SELECT COUNT(*) AS n FROM esims WHERE order_id = ?').get(first.order.id).n, 1);
    assert.equal(mepayeCtx.db.prepare('SELECT COUNT(*) AS n FROM payment_events WHERE order_id = ?').get(first.order.id).n, 1);

    // 2. Échec : un paiement pending ne doit jamais annuler ; l'échec confirmé par GET annule.
    const second = await placeMepayeOrder('mepaye2@example.test');
    const ref2 = second.checkout.providerRef;
    const failedWhilePending = await sendWebhook({ event: 'payment.failed', data: webhookData(second.checkout, second.order.reference, { status: 'FAILED' }) });
    assert.equal(failedWhilePending.status, 200);
    assert.equal(orderStatus(second.order.id), 'pending_payment');
    Object.assign(remotePayments.get(ref2), { payment_status: 'failed', status: 'FAILED' });
    const failedEvent = { event: 'payment.failed', data: webhookData(second.checkout, second.order.reference, { status: 'FAILED' }) };
    assert.equal((await sendWebhook(failedEvent)).status, 200);
    assert.equal((await waitForOrderStatus(second.order.id, 'cancelled')).status, 'cancelled');
    assert.equal(mepayeCtx.db.prepare('SELECT status FROM payments WHERE order_id = ?').get(second.order.id).status, 'failed');
    assert.equal(mepayeCtx.db.prepare('SELECT COUNT(*) AS n FROM esims WHERE order_id = ?').get(second.order.id).n, 0);
    assert.equal((await sendWebhook(failedEvent)).status, 200);
    assert.equal(orderStatus(second.order.id), 'cancelled');

    // 3. Retour acheteur sans webhook : le serveur interroge MePAYE et livre.
    const third = await placeMepayeOrder('mepaye3@example.test');
    Object.assign(remotePayments.get(third.checkout.providerRef), { payment_status: 'paid', status: 'PAID' });
    const thirdReturn = await client.get(third.returnPath);
    assert.equal(thirdReturn.status, 200);
    assert.match(thirdReturn.text, /Paiement confirmé|Votre eSIM est prête/);
    assert.equal((await waitForOrderStatus(third.order.id, 'provisioned')).status, 'provisioned');
    assert.equal(mepayeCtx.db.prepare('SELECT status FROM payments WHERE order_id = ?').get(third.order.id).status, 'paid');
    assert.equal(mepayeCtx.db.prepare('SELECT COUNT(*) AS n FROM esims WHERE order_id = ?').get(third.order.id).n, 1);

    // 4. Seul payment_status fait foi (status hérité "PAID" avec payment_status pending).
    const fourth = await placeMepayeOrder('mepaye4@example.test');
    const ref4 = fourth.checkout.providerRef;
    Object.assign(remotePayments.get(ref4), { status: 'PAID', payment_status: 'pending' });
    const legacyAck = await sendWebhook({ event: 'payment.succeeded', data: webhookData(fourth.checkout, fourth.order.reference) });
    assert.equal(legacyAck.status, 200);
    assert.equal(orderStatus(fourth.order.id), 'pending_payment');
    assert.match((await client.get(fourth.returnPath)).text, /Paiement en attente/);
    assert.equal(mepayeCtx.db.prepare('SELECT COUNT(*) AS n FROM esims WHERE order_id = ?').get(fourth.order.id).n, 0);
    Object.assign(remotePayments.get(ref4), { payment_status: 'paid' });
    assert.equal((await sendWebhook({ event: 'payment.succeeded', data: webhookData(fourth.checkout, fourth.order.reference) })).status, 200);
    assert.equal((await waitForOrderStatus(fourth.order.id, 'provisioned')).status, 'provisioned');

    // 5. Montant incohérent : refusé, commande non payée.
    const fifth = await placeMepayeOrder('mepaye5@example.test');
    const ref5 = fifth.checkout.providerRef;
    Object.assign(remotePayments.get(ref5), { payment_status: 'paid', amount: fifth.order.total_cents - 100 });
    const mismatch = await sendWebhook({ event: 'payment.succeeded', data: webhookData(fifth.checkout, fifth.order.reference) });
    assert.equal(mismatch.status, 400);
    assert.equal(orderStatus(fifth.order.id), 'pending_payment');
    assert.equal(mepayeCtx.db.prepare("SELECT error_code FROM payment_events WHERE provider = 'mepaye' AND event_id = ?").get(`mepaye-${ref5}-paid`).error_code, 'AMOUNT_MISMATCH');

    // 6. Cron de rattrapage : un paiement payé sans webhook ni retour est régularisé.
    const sixth = await placeMepayeOrder('mepaye6@example.test');
    Object.assign(remotePayments.get(sixth.checkout.providerRef), { payment_status: 'paid', status: 'PAID' });
    const summary = await reconcilePendingMepayePayments(mepayeCtx.db, mepayeCtx.config, fakeMepaye, { limit: 50 });
    assert.ok(summary.examined >= 2);
    assert.equal(summary.paid, 1);
    await mepayeCtx.app.pumpJobs();
    assert.equal((await waitForOrderStatus(sixth.order.id, 'provisioned')).status, 'provisioned');

    // 7. Remboursement : l'API publique MePAYE documentée ne l'expose pas, l'admin reçoit une erreur sans changement d'état.
    const adminPassword = uniquePassword();
    const adminUser = await createUser(mepayeCtx.db, { email: 'admin-mepaye@example.test', password: adminPassword, role: 'admin' });
    const adminClient = new Client(mepayeCtx.base);
    assert.equal((await adminClient.login(adminUser.email, adminPassword)).status, 303);
    const refundAttempt = await adminClient.post(`/admin/commandes/${encodeURIComponent(first.order.id)}/rembourser`, { confirmation: first.order.reference });
    assert.equal(refundAttempt.status, 303);
    assert.equal(refundAttempt.location, `/admin/commandes/${encodeURIComponent(first.order.id)}?erreur=payment_provider_error`);
    assert.equal(orderStatus(first.order.id), 'provisioned');
    assert.equal(mepayeCtx.db.prepare('SELECT status FROM payments WHERE order_id = ?').get(first.order.id).status, 'paid');
  } finally {
    await mepayeCtx.close();
  }
});

test('MePAYE production : un paiement marqué test n’est jamais livré', async () => {
  const webhookSecret = 'whsec_mepaye_prod_factice';
  const remote = new Map();
  const fakeMepaye = {
    name: 'mepaye',
    demo: false,
    async createCheckout({ order }) {
      const providerRef = 'pay_prod_test_1';
      remote.set(providerRef, {
        id: providerRef,
        externalReference: order.reference,
        amount: order.total_cents,
        currency: order.currency,
        payment_status: 'paid',
        status: 'PAID',
        test: true,
      });
      return { providerRef, redirectUrl: `https://pay.mepaye.test/checkout/${providerRef}` };
    },
    async getPayment(paymentId) {
      return { ...remote.get(String(paymentId)) };
    },
    async refund() {
      throw Object.assign(new Error('Non automatisé.'), { code: 'MEPAYE_REFUND_UNSUPPORTED' });
    },
  };
  const prodCtx = await startTestApp({
    configOverrides: {
      appEnv: 'production',
      production: true,
      paymentProvider: 'mepaye',
      mepayeApiKey: 'mp_live_factice',
      mepayeWebhookSecret: webhookSecret,
      mepayeBaseUrl: 'https://mepaye.test',
    },
    paymentProvider: fakeMepaye,
    supplier: { name: 'stub', demo: false, async orderPackage() { throw new Error('Non attendu.'); } },
  });
  try {
    const client = new Client(prodCtx.base);
    const checkoutPage = await client.get('/commande?offre=demo-portugal-1go-7j');
    assert.equal(checkoutPage.status, 200);
    const created = await client.post('/commande', { offre: 'demo-portugal-1go-7j', email: 'prod-mepaye@example.test', terms: '1' });
    assert.equal(created.status, 303);
    const order = prodCtx.db.prepare("SELECT * FROM orders WHERE email = 'prod-mepaye@example.test' ORDER BY created_at DESC LIMIT 1").get();
    assert.equal(order.status, 'pending_payment');
    const body = JSON.stringify({
      event: 'payment.succeeded',
      data: { id: 'pay_prod_test_1', externalReference: order.reference, status: 'PAID', amount: order.total_cents, currency: 'EUR', test: true },
    });
    const webhook = await client.request('POST', '/api/webhooks/mepaye', {
      body,
      headers: {
        'content-type': 'application/json',
        'x-mepaye-signature': `sha256=${hmacSha256Hex(webhookSecret, body)}`,
        'x-mepaye-event': 'payment.succeeded',
      },
    });
    assert.equal(webhook.status, 400);
    assert.equal(prodCtx.db.prepare('SELECT status FROM orders WHERE id = ?').get(order.id).status, 'pending_payment');
    assert.equal(prodCtx.db.prepare('SELECT COUNT(*) AS n FROM esims WHERE order_id = ?').get(order.id).n, 0);
  } finally {
    await prodCtx.close();
  }
});

test('garde-fous de production : catalogue de démonstration refusé', () => {
  const prodConfig = loadConfig({
    APP_ENV: 'production', APP_URL: 'https://exemple.test', APP_ENCRYPTION_KEY: crypto.randomBytes(32).toString('base64'),
    PAYMENT_PROVIDER: 'stripe', STRIPE_SECRET_KEY: 'sk_test_factice', STRIPE_WEBHOOK_SECRET: 'whsec_factice',
    SUPPLIER_PROVIDER: 'airalo', AIRALO_CLIENT_ID: 'id_factice', AIRALO_CLIENT_SECRET: 'secret_factice',
  });
  assert.deepEqual(validateRuntimeConfig(prodConfig), []);
  assert.throws(() => assertCatalogAllowedInProduction(db, prodConfig), (error) => error.code === 'DEMO_CATALOG_IN_PRODUCTION');
});

test('webhook EchoRoam : signature requise et reprise idempotente après échec de livraison', async () => {
  const webhookSecret = 'secret_webhook_echoroam_factice';
  let attempts = 0;
  const fakeEchoRoam = {
    name: 'echoroam',
    demo: false,
    async findOrderByReference() { return null; },
    async orderPackage({ order }) {
      attempts += 1;
      if (attempts === 1) {
        throw Object.assign(new Error('En préparation.'), { code: 'SUPPLIER_PENDING' });
      }
      const lpa = 'LPA:1$smdp.test$CODE-WEBHOOK';
      return {
        supplierOrderId: 'B-WEBHOOK-1',
        supplierSimId: '8965012602090587001',
        delivery: {
          provider: 'echoroam', demo: false, iccid: '8965012602090587001', lpa, qrPayload: lpa,
          smdpAddress: 'smdp.test', matchingId: 'CODE-WEBHOOK', activationCode: 'CODE-WEBHOOK', apn: 'internet',
          providerQrCodeUrl: null, installUrl: 'https://echoroam.test/install?iccid=8965012602090587001',
          directAppleUrl: null, directAndroidUrl: null,
          manualInstructions: 'Instructions de test.', note: 'eSIM EchoRoam de test.',
        },
      };
    },
  };
  const echoCtx = await startTestApp({
    configOverrides: {
      supplierProvider: 'echoroam',
      echoroamApiKey: 'wk_test_factice',
      echoroamBaseUrl: 'https://echoroam.test/api/open/v1',
      echoroamWebhookSecret: webhookSecret,
    },
    supplier: fakeEchoRoam,
  });
  try {
    const client = new Client(echoCtx.base);
    const placed = await placeDemoOrder(client, 'demo-portugal-1go-7j', 'webhook-echoroam@example.test');
    await confirmDemoOrder(client, placed);
    const orderRow = () => echoCtx.db.prepare('SELECT * FROM orders WHERE email = ? ORDER BY created_at DESC LIMIT 1').get('webhook-echoroam@example.test');
    for (let i = 0; i < 40 && orderRow()?.status !== 'provision_failed'; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    const order = orderRow();
    assert.equal(order.status, 'provision_failed');
    assert.equal(attempts, 1);

    const sendWebhook = (payload, secret = webhookSecret) => {
      const body = JSON.stringify(payload);
      const t = Math.floor(Date.now() / 1000);
      return client.request('POST', '/api/webhooks/echoroam', {
        body,
        headers: {
          'content-type': 'application/json',
          'echoroam-signature': `t=${t},v1=${hmacSha256Hex(secret, `${t}.${body}`)}`,
        },
      });
    };

    const invalid = await sendWebhook({ type: 'esim.fulfilled', transactionId: order.reference }, 'mauvais_secret');
    assert.equal(invalid.status, 401);
    assert.equal(orderRow().status, 'provision_failed');
    assert.equal(attempts, 1);
    assert.equal((await sendWebhook({ type: 'webhook.test' })).status, 200);
    assert.equal(attempts, 1);

    const fulfilled = await sendWebhook({ type: 'esim.fulfilled', transactionId: order.reference, orderNo: 'B-WEBHOOK-1' });
    assert.equal(fulfilled.status, 200);
    assert.equal(attempts, 2);
    assert.equal(orderRow().status, 'provisioned');
    const esim = echoCtx.db.prepare('SELECT * FROM esims WHERE order_id = ?').get(order.id);
    assert.equal(esim.supplier, 'echoroam');
    assert.equal(decryptJson(esim.delivery_enc, echoCtx.config.encryptionKey).iccid, '8965012602090587001');

    const replay = await sendWebhook({ type: 'esim.fulfilled', transactionId: order.reference, orderNo: 'B-WEBHOOK-1' });
    assert.equal(replay.status, 200);
    assert.equal(attempts, 2, 'le rejeu ne doit pas recommander une eSIM');
  } finally {
    await echoCtx.close();
  }
});
