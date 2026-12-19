import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, Client } from './helpers.js';
import { escapeHtml } from '../src/web/html.js';
import { translate } from '../src/lib/i18n.js';
import { formatMoneyFromEur } from '../src/lib/currencies.js';
import { getDestinationBySlug, listPackagesForDestination } from '../src/services/orders.js';
import { buildDestinationStructuredData, destinationPage } from '../src/web/views/destination.js';

let ctx;

before(async () => { ctx = await startTestApp(); });
after(async () => { await ctx.close(); });

function decodeHtml(value) {
  return String(value ?? '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function metaDescription(html) {
  const match = html.match(/<meta name="description" content="([^"]*)">/);
  assert.ok(match, 'meta description absente');
  return decodeHtml(match[1]);
}

function pageTitle(html) {
  const match = html.match(/<title>([^<]*)<\/title>/);
  assert.ok(match, 'title absent');
  return decodeHtml(match[1]);
}

function jsonLdBlocks(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1]));
}

function assertNoTemplatePlaceholder(text, label) {
  assert.doesNotMatch(text, /\{[a-z_]+\}/, `${label} contient un placeholder non rempli : ${text}`);
}

test('B-08 : meta descriptions FR distinctes et factuelles (accueil, liste, région, recherche, destination)', async () => {
  const client = new Client(ctx.base);
  const activeCount = ctx.db.prepare('SELECT COUNT(*) AS n FROM destinations WHERE is_active = 1').get().n;
  const europeCount = ctx.db.prepare("SELECT COUNT(*) AS n FROM destinations WHERE is_active = 1 AND region = 'Europe'").get().n;

  const home = metaDescription((await client.get('/')).text);
  assert.ok(home.includes(`${activeCount} destinations`), home);
  assertNoTemplatePlaceholder(home, 'accueil');

  const list = metaDescription((await client.get('/destinations')).text);
  assert.ok(list.includes(`${activeCount} destinations eSIM`), list);
  assertNoTemplatePlaceholder(list, 'liste');

  const region = metaDescription((await client.get('/destinations?region=Europe')).text);
  assert.ok(region.includes(`${europeCount} destinations eSIM en Europe`), region);
  assertNoTemplatePlaceholder(region, 'région');

  const searchPage = await client.get('/destinations?q=Japon');
  const search = metaDescription(searchPage.text);
  assert.match(search.text ?? search, /Japon/);
  assert.match(searchPage.text, /<meta name="robots" content="noindex, follow">/);
  assertNoTemplatePlaceholder(search, 'recherche');

  const destination = getDestinationBySlug(ctx.db, 'portugal');
  const packages = listPackagesForDestination(ctx.db, destination.id);
  const fromCents = Math.min(...packages.map((pkg) => Number(pkg.sale_price_cents)));
  const expectedFrom = formatMoneyFromEur(fromCents, { lang: 'fr', currency: 'EUR', fxRates: null });
  const fiche = metaDescription((await client.get('/esim/portugal')).text);
  assert.ok(fiche.includes('Portugal'), fiche);
  assert.ok(fiche.includes(`${packages.length} offre(s)`), fiche);
  assert.ok(fiche.includes(expectedFrom), fiche);
  assert.ok(fiche.includes('jours'), fiche);
  assertNoTemplatePlaceholder(fiche, 'destination');

  assert.equal(new Set([home, list, region, search, fiche]).size, 5);
});

test('B-08 : titres et descriptions EN via le dictionnaire sur les gabarits publics', async () => {
  const client = new Client(ctx.base);
  client.cookies.set('treksim_lang', 'en');

  const home = await client.get('/');
  assert.match(home.text, /<html lang="en">/);
  assert.equal(pageTitle(home.text), 'Travel eSIMs & international data plans — TrekSIM');
  assert.ok(metaDescription(home.text).startsWith('Travel eSIM data plans:'));
  assertNoTemplatePlaceholder(metaDescription(home.text), 'accueil EN');

  const list = await client.get('/destinations');
  assert.equal(pageTitle(list.text), 'eSIM destinations — TrekSIM');
  assert.ok(metaDescription(list.text).startsWith(`${ctx.db.prepare('SELECT COUNT(*) AS n FROM destinations WHERE is_active = 1').get().n} eSIM destinations:`));
  assertNoTemplatePlaceholder(metaDescription(list.text), 'liste EN');

  const japon = await client.get('/esim/japon');
  assert.equal(pageTitle(japon.text), 'eSIM Japan — data plans — TrekSIM');
  const meta = metaDescription(japon.text);
  assert.ok(meta.includes('Japan'), meta);
  assert.ok(meta.includes('plan(s) from'), meta);
  assertNoTemplatePlaceholder(meta, 'destination EN');
  assertNoTemplatePlaceholder(pageTitle(japon.text), 'title EN');
});

test('B-09 : JSON-LD FR strictement égal aux données servies (Product/Offer EUR, BreadcrumbList, FAQPage)', async () => {
  const client = new Client(ctx.base);
  const page = await client.get('/esim/portugal');
  assert.equal(page.status, 200);

  const blocks = jsonLdBlocks(page.text);
  assert.equal(blocks.length, 1);
  const [graph] = blocks;
  assert.equal(graph['@context'], 'https://schema.org');
  assert.equal(graph['@graph'].length, 3);
  const [product, breadcrumb, faq] = graph['@graph'];
  assert.equal(product['@id'], `${ctx.base}/esim/portugal#product`);
  assert.equal(product.url, `${ctx.base}/esim/portugal`);

  const destination = getDestinationBySlug(ctx.db, 'portugal');
  const packages = listPackagesForDestination(ctx.db, destination.id);
  assert.equal(product['@type'], 'Product');
  assert.equal(product.name, 'eSIM Portugal');
  assert.equal(product.description, destination.summary_fr);
  assert.equal(product.category, destination.region);
  assert.equal(product.offers.length, packages.length);
  packages.forEach((pkg, index) => {
    const offer = product.offers[index];
    assert.equal(offer['@type'], 'Offer');
    assert.equal(offer.name, pkg.label);
    assert.equal(offer.sku, pkg.sku);
    assert.equal(offer.price, (Number(pkg.sale_price_cents) / 100).toFixed(2));
    assert.equal(offer.priceCurrency, 'EUR');
    assert.equal(offer.availability, 'https://schema.org/InStock');
    assert.equal(offer.url, `${ctx.base}/esim/portugal`);
  });
  const rawJson = JSON.stringify(graph);
  assert.doesNotMatch(rawJson, /aggregateRating|"@type":"Review"|"@type":"AggregateRating"/);

  assert.equal(breadcrumb['@type'], 'BreadcrumbList');
  assert.deepEqual(
    breadcrumb.itemListElement.map(({ position, name, item }) => ({ position, name, item })),
    [
      { position: 1, name: 'Accueil', item: `${ctx.base}/` },
      { position: 2, name: 'Destinations', item: `${ctx.base}/destinations` },
      { position: 3, name: 'Portugal', item: `${ctx.base}/esim/portugal` },
    ],
  );
  assert.ok(page.text.includes(escapeHtml('Accueil')));
  assert.ok(page.text.includes(escapeHtml('Portugal')));

  assert.equal(faq['@type'], 'FAQPage');
  assert.equal(faq.mainEntity.length, 4);
  const expectedFaq = [
    ['faq1_q', 'faq1_a'],
    ['faq2_q', 'faq2_a'],
    ['faq3_q', 'faq3_a'],
  ];
  expectedFaq.forEach(([questionKey, answerKey], index) => {
    assert.equal(faq.mainEntity[index]['@type'], 'Question');
    assert.equal(faq.mainEntity[index].name, translate('fr', questionKey));
    assert.equal(faq.mainEntity[index].acceptedAnswer['@type'], 'Answer');
    assert.equal(faq.mainEntity[index].acceptedAnswer.text, translate('fr', answerKey));
    assert.ok(page.text.includes(escapeHtml(translate('fr', questionKey))), questionKey);
  });
  assert.equal(faq.mainEntity[3].name, translate('fr', 'faq4_q'));
  assert.equal(
    faq.mainEntity[3].acceptedAnswer.text,
    `${translate('fr', 'faq4_a_pre')}${translate('fr', 'faq4_link')}.`,
  );
});

test('B-09 : JSON-LD en session EN reste en prix EUR (devises retirées)', async () => {
  const client = new Client(ctx.base);
  client.cookies.set('treksim_lang', 'en');
  client.cookies.set('treksim_currency', 'USD');
  const page = await client.get('/esim/japon');
  assert.equal(page.status, 200);
  assert.doesNotMatch(page.text, /\$US/);
  assert.match(page.text, /€/);

  const [graph] = jsonLdBlocks(page.text);
  const [product, breadcrumb, faq] = graph['@graph'];
  const destination = getDestinationBySlug(ctx.db, 'japon');
  const packages = listPackagesForDestination(ctx.db, destination.id);
  assert.equal(product.name, 'eSIM Japan');
  assert.equal(product.description, destination.summary_en);
  assert.equal(product.offers.length, packages.length);
  assert.ok(product.offers.every((offer) => offer.priceCurrency === 'EUR'));
  assert.equal(product.offers[0].price, (Number(packages[0].sale_price_cents) / 100).toFixed(2));
  assert.equal(product.offers[0].name, '1 GB — 7 days');
  assert.deepEqual(breadcrumb.itemListElement.map((item) => item.name), ['Home', 'Destinations', 'Japan']);
  assert.equal(faq.mainEntity[0].name, translate('en', 'faq1_q'));
  assert.equal(faq.mainEntity[0].acceptedAnswer.text, translate('en', 'faq1_a'));
  assert.equal(faq.mainEntity[3].name, translate('en', 'faq4_q'));
});

test('B-09 : sans offre active ou sans base URL, aucune offre inventée ni URL relative', () => {
  const destination = { slug: 'portugal', name_fr: 'Portugal', name_en: 'Portugal', region: 'Europe', summary_fr: 'Résumé réel.' };
  const ui = { lang: 'fr', currency: 'EUR', fxRates: null, t: (key) => translate('fr', key) };
  const data = buildDestinationStructuredData({ destination, packages: [], ui, baseUrl: 'https://exemple.test/' });
  const [product] = data['@graph'];
  assert.equal(product['@type'], 'Product');
  assert.ok(!('offers' in product));
  assert.equal(product.url, 'https://exemple.test/esim/portugal');
  assert.equal(buildDestinationStructuredData({ destination, packages: [], ui, baseUrl: '' }), null);
});

test('B-09 : échappement JSON-LD — un résumé hostile ne peut pas fermer le script', () => {
  const destination = {
    slug: 'portugal',
    name_fr: 'Portugal </script><script>alert(1)</script>',
    name_en: 'Portugal',
    region: 'Europe',
    summary_fr: 'Résumé </script><img src=x onerror=alert(1)> réel.',
    summary_en: '',
    country_code: 'PT',
  };
  const html = destinationPage({
    destination,
    packages: [],
    relatedDestinations: [],
    searchParams: new URLSearchParams(),
    baseUrl: 'https://exemple.test',
  });
  assert.equal((html.match(/<\/script>/g) || []).length, 1);
  const [graph] = jsonLdBlocks(html);
  assert.equal(graph['@graph'][0].description, destination.summary_fr);
});

test('B-02 (contenu) : hébergeur Cloudflare dans les textes légaux, placeholders et noindex conservés', async () => {
  const client = new Client(ctx.base);
  for (const slug of ['mentions-legales', 'confidentialite', 'dpa']) {
    const page = await client.get(`/legal/${slug}`);
    assert.equal(page.status, 200, slug);
    assert.match(page.text, /Cloudflare/, slug);
    assert.doesNotMatch(page.text, /440 N Barranca/, slug);
    assert.doesNotMatch(page.text, /Hébergement[\s\S]{0,40}Vercel Inc\./, slug);
    assert.match(page.text, /À CONFIRMER/, slug);
    assert.match(page.text, /<meta name="robots" content="noindex, nofollow">/, slug);
    assert.doesNotMatch(page.text, /rel="canonical"/, slug);
  }
  const mentions = await client.get('/legal/mentions-legales');
  assert.match(mentions.text, /relais technique du fournisseur eSIM est hébergé par Vercel/);
});
