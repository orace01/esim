import test from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, Client, placeDemoOrder, confirmDemoOrder } from './helpers.js';
import { openDb } from '../src/db-node.js';
import { resolveLang } from '../src/lib/i18n.js';
import { convertEurCentsToMinor, formatMoneyFromEur, getFxRates, resolveCurrency } from '../src/lib/currencies.js';

test('devises : résolution, conversion JPY/XOF et taux réglables', () => {
  assert.equal(resolveCurrency('usd'), 'USD');
  assert.equal(resolveCurrency('XXX'), 'EUR');
  assert.equal(resolveCurrency(''), 'EUR');
  // 4,90 EUR -> USD (1,08), JPY (170, zéro décimale), XOF (655,957, zéro décimale)
  assert.equal(convertEurCentsToMinor(490, 'USD', null), 529);
  assert.equal(convertEurCentsToMinor(490, 'JPY', null), 833);
  assert.equal(convertEurCentsToMinor(490, 'XOF', null), 3214);
  assert.equal(convertEurCentsToMinor(490, 'EUR', null), 490);
  assert.match(formatMoneyFromEur(490, { lang: 'en', currency: 'USD', fxRates: null }), /\$4\.90|\$5\.29/);
  assert.match(formatMoneyFromEur(490, { lang: 'fr', currency: 'EUR', fxRates: null }), /4,90/);

  const db = openDb(':memory:');
  try {
    db.prepare("INSERT INTO settings (key, value, updated_at, updated_by) VALUES ('fx_per_eur_usd', '1.20', '2026-12-19T00:00:00.000Z', 'test')").run();
    const rates = getFxRates(db);
    assert.equal(rates.USD, 1.2);
    assert.equal(rates.EUR, 1);
    assert.equal(convertEurCentsToMinor(1000, 'USD', rates), 1200);
  } finally {
    db.close();
  }
});

test('langue : cookie prioritaire, sinon Accept-Language, sinon FR', () => {
  assert.equal(resolveLang('en', 'fr-FR'), 'en');
  assert.equal(resolveLang('fr', 'en-US'), 'fr');
  assert.equal(resolveLang('', 'en-US,en;q=0.9'), 'en');
  assert.equal(resolveLang('xx', 'fr-FR'), 'fr');
  assert.equal(resolveLang(undefined, ''), 'fr');
});

test('site : switch langue EN et devise USD, commande en USD livrée en anglais', async () => {
  const ctx = await startTestApp();
  try {
    const client = new Client(ctx.base);

    // Route de préférence devise : 303 + cookie posé.
    const pref = await client.request('GET', '/devise/USD?next=/destinations');
    assert.equal(pref.status, 303);
    assert.equal(pref.location, '/destinations');
    assert.equal(client.cookies.get('treksim_currency'), 'USD');

    // Page commande en USD : 4,90 EUR -> 5,29 $US (format fr-FR par défaut).
    const checkout = await client.get('/commande?offre=demo-portugal-1go-7j');
    assert.equal(checkout.status, 200);
    assert.match(checkout.text, /5,29/);
    assert.match(checkout.text, /\$US/);
    assert.doesNotMatch(checkout.text, /4,90/);

    // Bascule langue EN : accueil traduit, attribut lang suit.
    client.cookies.set('treksim_lang', 'en');
    const home = await client.get('/');
    assert.equal(home.status, 200);
    assert.match(home.text, /<html lang="en">/);
    assert.match(home.text, /ready before you leave/);
    assert.match(home.text, /Popular destinations/);

    // Commande complète en USD, livraison affichée en anglais.
    const placed = await placeDemoOrder(client, 'demo-portugal-1go-7j', 'usd-order@example.test');
    const { page } = await confirmDemoOrder(client, placed);
    const order = ctx.db.prepare("SELECT * FROM orders WHERE email = 'usd-order@example.test' ORDER BY created_at DESC LIMIT 1").get();
    assert.equal(order.currency, 'USD');
    assert.equal(order.total_cents, 529);
    assert.equal(order.status, 'provisioned');
    assert.match(page.text, /Your eSIM is ready/);
    assert.match(page.text, /\$5\.29/);
  } finally {
    await ctx.close();
  }
});

test('sélecteur toujours visible, admin forcé en français sur /admin', async () => {
  const { layout } = await import('../src/web/views/layout.js');
  const admin = { email: 'boss@example.test', role: 'admin' };
  const publique = layout({ title: 'Test', user: admin, lang: 'en', currency: 'USD', currentPath: '/', content: '' });
  assert.match(publique, /pref-switcher/);
  assert.match(publique, /<html lang="en">/);
  assert.match(publique, /currency-select/);
  const backoffice = layout({ title: 'Admin', user: admin, lang: 'en', currency: 'USD', currentPath: '/admin', content: '' });
  assert.match(backoffice, /pref-switcher/);
  assert.match(backoffice, /<html lang="fr">/);
});
