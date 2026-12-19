import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { startTestApp, Client } from './helpers.js';
import { _internals } from '../src/app.js';

const {
  isWorkersDevHost, xRobotsTagForHost, absoluteAppUrl, escapeXml,
  normalizeUrlPath, sitemapLastmod, buildSitemapXml,
} = _internals;

let ctx;

before(async () => { ctx = await startTestApp(); });
after(async () => { await ctx.close(); });

function rawRequest(path, { method = 'GET', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const target = new URL(ctx.base);
    const req = http.request({
      hostname: target.hostname, port: target.port, path, method, headers,
    }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: Buffer.concat(chunks).toString('utf8'),
      }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('SEO helpers : hôte workers.dev, URL absolues, XML et normalisation de chemin', () => {
  assert.equal(isWorkersDevHost('treksim.treksim.workers.dev'), true);
  assert.equal(isWorkersDevHost('TREKSIM.WORKERS.DEV:443'), true);
  assert.equal(isWorkersDevHost('workers.dev'), true);
  assert.equal(isWorkersDevHost('example.com'), false);
  assert.equal(isWorkersDevHost('workers.dev.evil.test'), false);
  assert.equal(isWorkersDevHost('evilworkers.dev'), false);
  assert.equal(isWorkersDevHost(''), false);
  assert.equal(xRobotsTagForHost('a.b.workers.dev'), 'noindex, nofollow');
  assert.equal(xRobotsTagForHost('example.com'), null);

  assert.equal(absoluteAppUrl({ appUrl: 'https://exemple.test/' }, '/destinations'), 'https://exemple.test/destinations');
  assert.equal(absoluteAppUrl({ appUrl: 'https://exemple.test' }, '/'), 'https://exemple.test/');

  assert.equal(escapeXml(`a&b<c>"d"'e`), 'a&amp;b&lt;c&gt;&quot;d&quot;&apos;e');

  assert.equal(normalizeUrlPath('/'), '/');
  assert.equal(normalizeUrlPath('/destinations/'), '/destinations');
  assert.equal(normalizeUrlPath('//destinations'), '/destinations');
  assert.equal(normalizeUrlPath('/esim//portugal/'), '/esim/portugal');
  assert.equal(normalizeUrlPath('https://exemple.test//x'), 'https://exemple.test//x');

  assert.equal(sitemapLastmod('2026-01-02T03:04:05.000Z'), '2026-01-02T03:04:05.000Z');
  assert.equal(sitemapLastmod('pas-une-date'), null);
  assert.equal(sitemapLastmod(''), null);

  const xml = buildSitemapXml({ appUrl: 'https://exemple.test' }, [
    { slug: 'a&b', updated_at: '2026-01-02T03:04:05.000Z' },
    { slug: 'sans-date', updated_at: 'invalide' },
  ]);
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<loc>https:\/\/exemple\.test\/esim\/a%26b<\/loc><lastmod>2026-01-02T03:04:05\.000Z<\/lastmod>/);
  assert.match(xml, /<loc>https:\/\/exemple\.test\/esim\/sans-date<\/loc><\/url>/);
  assert.ok(!xml.includes('a&b'));
});

test('canonical et robots par gabarit public ; aucune canonical sur le privé', async () => {
  const client = new Client(ctx.base);

  const home = await client.get('/');
  assert.equal(home.status, 200);
  assert.match(home.text, new RegExp(`<link rel="canonical" href="${ctx.base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/">`));
  assert.doesNotMatch(home.text, /name="robots"/);

  const destinations = await client.get('/destinations');
  assert.match(destinations.text, /<link rel="canonical" href="[^"]*\/destinations">/);
  assert.doesNotMatch(destinations.text, /name="robots"/);

  const sorted = await client.get('/destinations?tri=prix');
  assert.match(sorted.text, /<link rel="canonical" href="[^"]*\/destinations">/);
  assert.doesNotMatch(sorted.text, /name="robots"/);

  const region = await client.get('/destinations?region=Europe');
  assert.match(region.text, /<link rel="canonical" href="[^"]*\/destinations">/);
  assert.match(region.text, /<meta name="robots" content="noindex, follow">/);
  assert.doesNotMatch(region.text, /rel="canonical" href="[^"]*\?region=/);

  const search = await client.get('/destinations?q=Japon');
  assert.match(search.text, /<meta name="robots" content="noindex, follow">/);
  assert.match(search.text, /<link rel="canonical" href="[^"]*\/destinations">/);
  assert.doesNotMatch(search.text, /rel="canonical" href="[^"]*\?q=/);

  const destination = await client.get('/esim/portugal');
  assert.equal(destination.status, 200);
  assert.match(destination.text, /<link rel="canonical" href="[^"]*\/esim\/portugal">/);
  assert.doesNotMatch(destination.text, /name="robots"/);

  const contact = await client.get('/contact?commande=TRK-TEST');
  assert.match(contact.text, /<link rel="canonical" href="[^"]*\/contact">/);

  for (const slug of ['mentions-legales', 'cgv', 'confidentialite', 'cookies', 'remboursement', 'usage-acceptable', 'dpa']) {
    const legal = await client.get(`/legal/${slug}`);
    assert.equal(legal.status, 200, slug);
    assert.match(legal.text, /<meta name="robots" content="noindex, nofollow">/, slug);
    assert.doesNotMatch(legal.text, /rel="canonical"/, slug);
  }

  const login = await client.get('/connexion');
  assert.match(login.text, /<meta name="robots" content="noindex, nofollow">/);
  assert.doesNotMatch(login.text, /rel="canonical"/);
});

test('sitemap.xml : contenu, lastmod réel, exclusions ; robots.txt déclare le sitemap', async () => {
  const client = new Client(ctx.base);
  const sitemap = await client.get('/sitemap.xml');
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get('content-type'), /^application\/xml/);
  assert.match(sitemap.text, /<loc>[^<]*<\/loc>/);
  assert.ok(sitemap.text.includes(`${ctx.base}/`));
  assert.ok(sitemap.text.includes(`${ctx.base}/destinations`));
  assert.ok(sitemap.text.includes(`${ctx.base}/contact`));
  assert.ok(sitemap.text.includes(`${ctx.base}/esim/portugal`));
  assert.ok(!sitemap.text.includes('/legal/'));
  assert.ok(!sitemap.text.includes('/admin'));
  assert.ok(!sitemap.text.includes('?q='));
  assert.ok(!sitemap.text.includes('/compte'));

  const active = ctx.db.prepare('SELECT COUNT(*) AS n FROM destinations WHERE is_active = 1').get().n;
  const urlCount = (sitemap.text.match(/<url>/g) || []).length;
  assert.equal(urlCount, active + 3);

  const portugal = ctx.db.prepare("SELECT updated_at FROM destinations WHERE slug = 'portugal'").get();
  assert.ok(sitemap.text.includes(`<lastmod>${new Date(portugal.updated_at).toISOString()}</lastmod>`));

  const robots = await client.get('/robots.txt');
  assert.equal(robots.status, 200);
  assert.ok(robots.text.includes(`Sitemap: ${ctx.base}/sitemap.xml`));
});

test('sitemap.xml : destination inactive exclue et slug échappé en XML', async () => {
  const isolated = await startTestApp();
  try {
    isolated.db.prepare("UPDATE destinations SET is_active = 0 WHERE slug = 'france'").run();
    isolated.db.prepare("UPDATE destinations SET slug = 'a&b<c>' WHERE slug = 'portugal'").run();
    const client = new Client(isolated.base);
    const sitemap = await client.get('/sitemap.xml');
    assert.equal(sitemap.status, 200);
    assert.ok(!sitemap.text.includes('/esim/france<'));
    assert.ok(!sitemap.text.includes('a&b<c>'));
    assert.ok(sitemap.text.includes('a%26b%3Cc%3E'));
  } finally {
    await isolated.close();
  }
});

test('X-Robots-Tag uniquement sur l’hôte *.workers.dev (réponses HTML)', async () => {
  const workers = await rawRequest('/', { headers: { host: 'treksim.treksim.workers.dev' } });
  assert.equal(workers.status, 200);
  assert.equal(workers.headers['x-robots-tag'], 'noindex, nofollow');

  const normal = await rawRequest('/');
  assert.equal(normal.status, 200);
  assert.equal(normal.headers['x-robots-tag'], undefined);

  const workersRobots = await rawRequest('/robots.txt', { headers: { host: 'treksim.treksim.workers.dev' } });
  assert.equal(workersRobots.headers['x-robots-tag'], undefined);

  const workersLegal = await rawRequest('/legal/cgv', { headers: { host: 'treksim.treksim.workers.dev' } });
  assert.equal(workersLegal.headers['x-robots-tag'], 'noindex, nofollow');
  assert.match(workersLegal.body, /<meta name="robots" content="noindex, nofollow">/);
});

test('normalisation : HEAD sans corps, slash final et doubles slashes en 308, API inchangée', async () => {
  const headHome = await rawRequest('/', { method: 'HEAD' });
  assert.equal(headHome.status, 200);
  assert.equal(headHome.body, '');
  assert.match(headHome.headers['content-type'], /text\/html/);

  const headDestinations = await rawRequest('/destinations', { method: 'HEAD' });
  assert.equal(headDestinations.status, 200);
  assert.equal(headDestinations.body, '');

  const headSitemap = await rawRequest('/sitemap.xml', { method: 'HEAD' });
  assert.equal(headSitemap.status, 200);
  assert.equal(headSitemap.body, '');

  const client = new Client(ctx.base);
  const slash = await client.get('/destinations/');
  assert.equal(slash.status, 308);
  assert.equal(slash.location, '/destinations');

  const slashDestination = await client.get('/esim/portugal/');
  assert.equal(slashDestination.status, 308);
  assert.equal(slashDestination.location, '/esim/portugal');

  const doubleSlash = await rawRequest('//destinations?region=Europe');
  assert.equal(doubleSlash.status, 308);
  assert.equal(doubleSlash.headers.location, '/destinations?region=Europe');

  const doubleSlashInner = await rawRequest('/esim//portugal');
  assert.equal(doubleSlashInner.status, 308);
  assert.equal(doubleSlashInner.headers.location, '/esim/portugal');

  const apiSlash = await client.get('/api/orders/jeton-invalide/status/');
  assert.equal(apiSlash.status, 404);
  assert.notEqual(apiSlash.status, 308);
});
