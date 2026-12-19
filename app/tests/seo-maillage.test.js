import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, Client } from './helpers.js';
import {
  CURATED_DESTINATION_SLUGS,
  listDestinations,
  sortDestinationsByCuratedSelection,
} from '../src/services/orders.js';

let ctx;

before(async () => { ctx = await startTestApp(); });
after(async () => { await ctx.close(); });

function esimHrefsInOrder(html) {
  const seen = [];
  for (const match of html.matchAll(/href="\/esim\/([^"/]+)"/g)) {
    if (!seen.includes(match[1])) seen.push(match[1]);
  }
  return seen;
}

test('B-12 : constante curatoriale = 12 slugs primaires B-07, sans doublon ni suffixe -region', () => {
  assert.deepEqual([...CURATED_DESTINATION_SLUGS], [
    'japon',
    'etats-unis',
    'france',
    'espagne',
    'italie',
    'thailande',
    'maroc',
    'canada',
    'turquie',
    'royaume-uni',
    'portugal',
    'europe-30-areas',
  ]);
  assert.equal(new Set(CURATED_DESTINATION_SLUGS).size, 12);
  for (const slug of CURATED_DESTINATION_SLUGS) {
    assert.match(slug, /^[a-z0-9-]+$/);
    assert.ok(!slug.endsWith('-region'), slug);
  }
});

test('B-12 : le tri pur met la sélection en tête, conserve le repli et ne mute pas l’entrée', () => {
  const input = [
    { slug: 'afghanistan' },
    { slug: 'portugal' },
    { slug: 'allemagne' },
    { slug: 'france' },
    { slug: 'japon' },
    { slug: 'canada' },
  ];
  const sorted = sortDestinationsByCuratedSelection(input);
  assert.deepEqual(sorted.map((row) => row.slug), [
    'japon',
    'france',
    'canada',
    'portugal',
    'afghanistan',
    'allemagne',
  ]);
  assert.deepEqual(input.map((row) => row.slug), [
    'afghanistan',
    'portugal',
    'allemagne',
    'france',
    'japon',
    'canada',
  ]);
});

test('B-12 : en base seedée, la sélection curatoriale présente ouvre la liste', () => {
  const rows = listDestinations(ctx.db);
  const present = rows.map((row) => row.slug).filter((slug) => CURATED_DESTINATION_SLUGS.includes(slug));
  // `europe-30-areas` (prod) est absente du catalogue de démo : ignorée, pas d’erreur.
  assert.deepEqual(present, CURATED_DESTINATION_SLUGS.filter((slug) => slug !== 'europe-30-areas'));
  assert.deepEqual(rows.slice(0, 5).map((row) => row.slug), ['japon', 'etats-unis', 'france', 'espagne', 'italie']);
  assert.ok(!rows.slice(0, 12).some((row) => row.slug === 'afghanistan'));
});

test('B-12 : accueil FR — raccourcis et cartes commencent par la sélection curatoriale', async () => {
  const client = new Client(ctx.base);
  const home = await client.get('/');
  assert.equal(home.status, 200);
  const hrefs = esimHrefsInOrder(home.text);
  assert.deepEqual(hrefs.slice(0, 5), ['japon', 'etats-unis', 'france', 'espagne', 'italie']);
  assert.deepEqual(hrefs.slice(0, 11), CURATED_DESTINATION_SLUGS.filter((slug) => slug !== 'europe-30-areas'));
});

test('B-12 : accueil EN — mêmes slugs, noms localisés EN dans les raccourcis', async () => {
  const client = new Client(ctx.base);
  client.cookies.set('treksim_lang', 'en');
  const home = await client.get('/');
  assert.equal(home.status, 200);
  assert.deepEqual(esimHrefsInOrder(home.text).slice(0, 5), ['japon', 'etats-unis', 'france', 'espagne', 'italie']);
  const quick = home.text.match(/<div class="quick-destinations">([\s\S]*?)<\/div>/)?.[1] ?? '';
  assert.match(quick, />Japan</);
  assert.match(quick, />United States</);
  assert.match(quick, />Spain</);
  assert.doesNotMatch(quick, />Japon</);
  assert.match(home.text, /aria-label="TrekSIM, home"/);
});

test('B-12 : /destinations par défaut suit la sélection ; tri explicite A→Z inchangé', async () => {
  const client = new Client(ctx.base);
  const byDefault = await client.get('/destinations');
  assert.deepEqual(
    esimHrefsInOrder(byDefault.text).slice(0, 5),
    ['japon', 'etats-unis', 'france', 'espagne', 'italie'],
  );
  const byName = await client.get('/destinations?tri=az');
  assert.equal(esimHrefsInOrder(byName.text)[0], 'afghanistan');
});

test('B-12 : ancres corrigées FR+EN (footer support, marque, fil d’Ariane, navigation interne)', async () => {
  const fr = new Client(ctx.base);
  const homeFr = await fr.get('/');
  assert.match(homeFr.text, /<a href="\/contact">Contacter le support<\/a>/);
  assert.match(homeFr.text, /aria-label="TrekSIM, accueil"/);
  const ficheFr = await fr.get('/esim/japon');
  assert.match(ficheFr.text, /aria-label="Fil d’Ariane"/);
  assert.match(ficheFr.text, /<nav class="country-anchor-nav" aria-label="Sur cette page">/);

  const en = new Client(ctx.base);
  en.cookies.set('treksim_lang', 'en');
  const homeEn = await en.get('/');
  assert.match(homeEn.text, /<a href="\/contact">Contact support<\/a>/);
  const ficheEn = await en.get('/esim/japon');
  assert.match(ficheEn.text, /aria-label="Breadcrumb"/);
  assert.match(ficheEn.text, /<nav class="country-anchor-nav" aria-label="On this page">/);
  assert.doesNotMatch(ficheEn.text, /aria-label="Fil d’Ariane"/);
});

test('B-12 : /legal/dpa reste orpheline volontaire (brouillon noindex), comptes inchangés', async () => {
  const client = new Client(ctx.base);
  const home = await client.get('/');
  assert.doesNotMatch(home.text, /href="\/legal\/dpa"/);
  const dpa = await client.get('/legal/dpa');
  assert.equal(dpa.status, 200);
  assert.match(dpa.text, /<meta name="robots" content="noindex, nofollow">/);

  const active = ctx.db.prepare('SELECT COUNT(*) AS n FROM destinations WHERE is_active = 1').get().n;
  const list = await client.get('/destinations');
  assert.equal(esimHrefsInOrder(list.text).length, active);
  const sitemap = await client.get('/sitemap.xml');
  assert.equal(sitemap.status, 200);
  assert.equal((sitemap.text.match(/<loc>/g) || []).length, active + 3);
});
