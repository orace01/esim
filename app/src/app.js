import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import QRCode from 'qrcode';
import QRCodeCore from 'qrcode/lib/core/qrcode.js';
import SvgTag from 'qrcode/lib/renderer/svg-tag.js';
import { APP_ROOT, COOKIE_CSRF, COOKIE_CURRENCY, COOKIE_LANG, COOKIE_SESSION, TERMS_VERSION } from './config.js';
import { fill, resolveLang, translate, translateTitle } from './lib/i18n.js';
import { CURRENCIES, formatMoneyFromEur, getFxRates, resolveCurrency } from './lib/currencies.js';
import { audit, getSetting, newId, nowIso, tx } from './db.js';
import { randomToken, sha256Hex, timingSafeEqualStr } from './lib/crypto.js';
import { logger } from './lib/logger.js';
import { renderMarkdown } from './lib/markdown.js';
import { createUser, authenticate, createSession, destroySession, getSessionUser, isStaff, isAdmin, EMAIL_RE, normalizeEmail } from './services/auth.js';
import { listDestinations, searchDestinations, listDestinationRegions, getDestinationBySlug, listPackagesForDestination, getPackageBySku, createOrder, getOrderById, findOrderByAccessToken, listUserOrders, listOrdersForAdmin, getOrderPayments, getOrderEsim, getOrderJob, getOrderAudit, listPaymentEventsForOrder } from './services/orders.js';
import { initiatePayment, settlePayment, markPaymentFailed, confirmFixturePayment, refundOrder, syncMepayePayment } from './services/payments.js';
import { attemptProvisioning, readDelivery } from './services/provisioning.js';
import { createSupportTicket, listTickets, updateTicket } from './services/support.js';
import { getCatalogStats, listAdminDestinations, listAdminPackages, updatePackageSalePrice, setPackageActive, setDestinationActive, listUsersForAdmin, updateUserRole } from './services/catalog.js';
import { verifyStripeSignature } from './integrations/payment/stripe.js';
import { verifyMepayeSignature } from './integrations/payment/mepaye.js';
import { verifyEchoRoamSignature } from './integrations/supplier/echoroam.js';
import { escapeHtml } from './web/html.js';
import { LEGAL_CONTENT } from './generated.js';
import { layout } from './web/views/layout.js';
import { errorPage } from './web/views/error.js';
import { homePage, destinationsPage, destinationPage, checkoutPage, contactPage, legalPage, demoPaymentPage } from './web/views/public.js';
import { publicOrderPage, accountOrderPage, loginPage, registerPage, accountPage } from './web/views/order.js';
import { adminDashboardPage, adminOrdersPage, adminOrderDetailPage, adminCatalogPage, adminUsersPage, adminSupportPage, adminAuditPage } from './web/views/admin.js';

const LEGAL_DOCS = {
  'mentions-legales': 'Mentions légales',
  cgv: 'Conditions générales de vente',
  confidentialite: 'Politique de confidentialité',
  cookies: 'Politique cookies',
  remboursement: 'Politique de remboursement',
  'usage-acceptable': 'Politique d’usage acceptable',
  dpa: 'Accord de traitement des données (DPA)',
};

const STATIC_FILES = {
  '/static/styles.css': { file: 'static/styles.css', type: 'text/css; charset=utf-8' },
  '/static/app.js': { file: 'static/app.js', type: 'text/javascript; charset=utf-8' },
};

const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

export class HttpError extends Error {
  constructor(status, message, code = 'HTTP_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (!key) continue;
    try { out[key] = decodeURIComponent(value); } catch { out[key] = value; }
  }
  return out;
}

function cookieHeader(name, value, { maxAge, secure, httpOnly = true, sameSite = 'Lax', path: p = '/' } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${p}`, `SameSite=${sameSite}`];
  if (httpOnly) parts.push('HttpOnly');
  if (secure) parts.push('Secure');
  if (maxAge !== undefined) parts.push(`Max-Age=${Math.max(0, Math.floor(maxAge))}`);
  return parts.join('; ');
}

function clientIp(req, config) {
  const cloudflareIp = req.headers['cf-connecting-ip'];
  if (typeof cloudflareIp === 'string' && cloudflareIp.trim()) return cloudflareIp.trim();
  if (config.trustProxy) {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function ipHash(ip) {
  return sha256Hex(`treksim-ip:${ip}`).slice(0, 32);
}

function createRateLimiter() {
  const buckets = new Map();
  function hit(key, max, windowMs) {
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    if (bucket.count >= max) {
      return { allowed: false, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
    }
    bucket.count += 1;
    if (buckets.size > 5000) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    }
    return { allowed: true };
  }
  return { hit, reset: () => buckets.clear() };
}

function sanitizeNext(value, fallback = '/compte') {
  const next = String(value || '');
  if (next.startsWith('/') && !next.startsWith('//') && !next.includes('\\') && !/[\r\n]/.test(next)) return next;
  return fallback;
}

function requestHost(req, config) {
  if (config?.trustProxy && req?.headers?.['x-forwarded-host']) {
    return String(req.headers['x-forwarded-host']).split(',')[0].trim();
  }
  return String(req?.headers?.host || '');
}

function isWorkersDevHost(host) {
  const value = String(host || '').trim().toLowerCase();
  if (!value) return false;
  const hostname = value.startsWith('[') ? value.slice(1, value.indexOf(']')) : value.split(':')[0];
  return hostname === 'workers.dev' || hostname.endsWith('.workers.dev');
}

function xRobotsTagForHost(host) {
  return isWorkersDevHost(host) ? 'noindex, nofollow' : null;
}

function absoluteAppUrl(config, pathname = '/') {
  const base = String(config?.appUrl || '').replace(/\/+$/, '');
  const path = String(pathname || '/').startsWith('/') ? String(pathname) : `/${pathname}`;
  return `${base}${path}`;
}

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeUrlPath(rawPath) {
  const value = String(rawPath || '');
  if (!value.startsWith('/')) return value;
  let normalized = value.replace(/\/{2,}/g, '/');
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, '');
  return normalized || '/';
}

function sitemapLastmod(updatedAt) {
  if (!updatedAt) return null;
  const date = new Date(String(updatedAt));
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function buildSitemapXml(config, destinations = []) {
  const entries = [
    { loc: absoluteAppUrl(config, '/') },
    { loc: absoluteAppUrl(config, '/destinations') },
    { loc: absoluteAppUrl(config, '/contact') },
    ...destinations.map((destination) => ({
      loc: absoluteAppUrl(config, `/esim/${encodeURIComponent(String(destination.slug || ''))}`),
      lastmod: sitemapLastmod(destination.updated_at),
    })),
  ];
  const urls = entries.map((entry) => `  <url><loc>${escapeXml(entry.loc)}</loc>${entry.lastmod ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>` : ''}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

function parsePriceToCents(value) {
  const raw = String(value ?? '').trim().replace(',', '.');
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(raw)) return null;
  const cents = Math.round(Number(raw) * 100);
  return Number.isInteger(cents) && cents > 0 ? cents : null;
}

function publicErrorCode(error, fallback = 'error') {
  const code = String(error?.code || '').toLowerCase();
  return /^[a-z0-9_]{2,60}$/.test(code) ? code : fallback;
}

async function readRawBody(req, limit = 64 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new HttpError(413, 'Contenu de la requête trop volumineux.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readForm(req, limit = 64 * 1024) {
  const raw = await readRawBody(req, limit);
  if (raw.length === 0) return {};
  const params = new URLSearchParams(raw.toString('utf8'));
  const out = {};
  for (const [key, value] of params) if (!(key in out)) out[key] = value;
  return out;
}

async function buildQrDataUrl(payload) {
  if (!payload) return null;
  try {
    return await QRCode.toDataURL(payload, { errorCorrectionLevel: 'M', margin: 1, width: 264 });
  } catch {
    // Le build navigateur de qrcode exige un canvas ; dans Workers on rend le QR en SVG.
    try {
      const qr = QRCodeCore.create(payload, { errorCorrectionLevel: 'M' });
      const svg = SvgTag.render(qr, { margin: 1, width: 264 });
      return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
    } catch {
      return null;
    }
  }
}

export function createApp({ config, db, supplier, paymentProvider, logger: log = logger, background = null }) {
  const limiter = createRateLimiter();
  const publicDir = path.join(APP_ROOT, 'public');
  const mepayeReturnSync = new Map();
  let pumping = null;

  async function pumpJobs() {
    if (pumping) return pumping;
    pumping = (async () => {
      const jobs = db.prepare(`
        SELECT * FROM jobs WHERE type = 'provision_esim'
        AND (status = 'queued' OR (status = 'failed' AND attempts < 3))
        ORDER BY created_at ASC LIMIT 25
      `).all();
      for (const job of jobs) {
        try {
          await attemptProvisioning(db, config, supplier, job.order_id);
        } catch (error) {
          log.error('provisioning.pump_failed', { orderId: job.order_id, code: publicErrorCode(error) });
        }
      }
    })().catch((error) => {
      log.error('provisioning.pump_error', { code: publicErrorCode(error) });
    }).finally(() => { pumping = null; });
    return pumping;
  }

  const runInBackground = background || ((promise) => {
    Promise.resolve(promise).catch((error) => {
      log.error('background.task_failed', { code: publicErrorCode(error) });
    });
  });

  function schedulePump() {
    runInBackground(pumpJobs());
  }

  async function syncPendingMepayeOnVisit(order) {
    if (config.paymentProvider !== 'mepaye' || order.payment_provider !== 'mepaye' || order.status !== 'pending_payment') return;
    const payment = db.prepare("SELECT * FROM payments WHERE order_id = ? AND provider = 'mepaye' ORDER BY created_at DESC LIMIT 1").get(order.id);
    if (!payment?.provider_ref) return;
    const now = Date.now();
    const last = mepayeReturnSync.get(payment.provider_ref) || 0;
    if (now - last < 3000) return;
    mepayeReturnSync.set(payment.provider_ref, now);
    if (mepayeReturnSync.size > 2000) {
      for (const [ref, at] of mepayeReturnSync) if (now - at > 60000) mepayeReturnSync.delete(ref);
    }
    try {
      const result = await syncMepayePayment(db, config, paymentProvider, { paymentId: payment.provider_ref });
      if (result.newlyPaid) schedulePump();
    } catch (error) {
      log.warn('payment.mepaye_return_sync_failed', { orderId: order.id, code: publicErrorCode(error) });
    }
  }

  function baseResponseHelpers(res, ctx) {
    function writeHead(status, headers = {}) {
      const merged = { ...SECURITY_HEADERS, ...headers };
      if (!merged['Content-Type']) merged['Content-Type'] = 'text/html; charset=utf-8';
      const cookies = [...(ctx.cookies || [])];
      if (ctx.setCsrfCookie && ctx.csrfToken) {
        cookies.push(cookieHeader(COOKIE_CSRF, ctx.csrfToken, { secure: config.production || config.appUrl.startsWith('https://'), httpOnly: true, sameSite: 'Lax', maxAge: 60 * 60 * 24 * 7 }));
      }
      if (cookies.length) merged['Set-Cookie'] = cookies;
      res.writeHead(status, merged);
    }
    function html(status, body, headers = {}) {
      const merged = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...headers };
      if (ctx.workersDevHost && !Object.keys(merged).some((key) => key.toLowerCase() === 'x-robots-tag')) {
        merged['X-Robots-Tag'] = 'noindex, nofollow';
      }
      writeHead(status, merged);
      res.end(body);
    }
    function redirect(location, status = 303, headers = {}) {
      writeHead(status, { Location: location, 'Cache-Control': 'no-store', ...headers });
      res.end();
    }
    function json(status, payload, headers = {}) {
      writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
      res.end(JSON.stringify(payload));
    }
    function render({ status = 200, title, description = '', content, user = ctx.user, noindex = false, robots = '', canonical = '', bodyClass = '', headers = {} }) {
      const demoCatalog = !config.production && getSetting(db, 'catalog_source', 'inconnu') === 'demo';
      html(status, layout({ title: translateTitle(ctx.lang, title), description, user, csrfToken: ctx.csrfToken, demoCatalog, content, noindex, robots, canonical, bodyClass, lang: ctx.lang, currency: ctx.currency, currentPath: ctx.currentPath }), headers);
    }
    function renderError(status, title, message, headers = {}) {
      html(status, layout({ title, description: message, user: ctx.user, csrfToken: ctx.csrfToken, demoCatalog: !config.production && getSetting(db, 'catalog_source', 'inconnu') === 'demo', content: errorPage({ status, title, message }), noindex: true, lang: ctx.lang, currency: ctx.currency, currentPath: ctx.currentPath }), headers);
    }
    return { writeHead, html, redirect, json, render, renderError };
  }

  function verifyCsrf(req, ctx, form) {
    const cookieToken = ctx.requestCookies[COOKIE_CSRF];
    const submitted = String(form._csrf || '');
    if (!cookieToken || !submitted || !timingSafeEqualStr(cookieToken, submitted)) {
      throw new HttpError(403, 'Votre session de formulaire a expiré. Rechargez la page et réessayez.', 'CSRF');
    }
    const origin = req.headers.origin;
    if (origin) {
      let originHost = '';
      try { originHost = new URL(origin).host; } catch { originHost = ''; }
      const expectedHost = config.trustProxy && req.headers['x-forwarded-host'] ? String(req.headers['x-forwarded-host']).split(',')[0].trim() : req.headers.host;
      if (!originHost || originHost !== expectedHost) {
        throw new HttpError(403, 'Origine de la requête non autorisée.', 'CSRF_ORIGIN');
      }
    }
  }

  function rateLimitOrThrow(ctx, key, max, windowMs) {
    const result = limiter.hit(key, max, windowMs);
    if (result.allowed) return;
    const error = new HttpError(429, 'Trop de tentatives. Merci de patienter avant de réessayer.', 'RATE_LIMITED');
    error.retryAfter = result.retryAfter;
    throw error;
  }

  function requireUser(res, ctx, helpers, nextPath) {
    if (ctx.user) return ctx.user;
    helpers.redirect(`/connexion?next=${encodeURIComponent(nextPath)}`);
    return null;
  }

  function requireStaff(res, ctx, helpers, nextPath) {
    const user = requireUser(res, ctx, helpers, nextPath);
    if (!user) return null;
    if (!isStaff(user)) {
      helpers.renderError(403, 'Accès refusé', 'Cette section est réservée à l’équipe support et aux administrateurs.');
      return null;
    }
    return user;
  }

  function qrForOrder(orderId) {
    const result = readDelivery(db, config, orderId);
    if (!result) return { delivery: null, payload: null };
    return { delivery: result.delivery, payload: result.delivery.qrPayload || result.delivery.lpa || null };
  }

  async function handle(req, res) {
    const rawMethod = req.method || 'GET';
    // HEAD est traité comme GET ; le corps est supprimé dans handler().
    const method = rawMethod === 'HEAD' ? 'GET' : rawMethod;
    const rawUrl = String(req.url || '/');
    const rawPathEnd = rawUrl.search(/[?#]/);
    const rawPath = rawPathEnd === -1 ? rawUrl : rawUrl.slice(0, rawPathEnd);
    const normalizedPath = normalizeUrlPath(rawPath);
    const isApiPath = rawPath === '/api' || rawPath.startsWith('/api/');
    if ((rawMethod === 'GET' || rawMethod === 'HEAD') && !isApiPath && normalizedPath !== rawPath) {
      const location = `${normalizedPath}${rawUrl.slice(rawPath.length)}`;
      res.writeHead(308, { ...SECURITY_HEADERS, Location: location, 'Cache-Control': 'no-store' });
      res.end();
      return;
    }
    const url = new URL(req.url, 'http://internal.local');
    const pathname = url.pathname;
    const query = url.searchParams;
    const cookies = parseCookies(req.headers.cookie);
    const ip = clientIp(req, config);

    // Static assets and health endpoints do not need cookies or sessions.
    if (method === 'GET' && STATIC_FILES[pathname]) {
      const entry = STATIC_FILES[pathname];
      const body = await fs.promises.readFile(path.join(publicDir, entry.file));
      res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': entry.type, 'Cache-Control': 'public, max-age=300', 'Content-Length': body.length });
      res.end(body);
      return;
    }
    if (pathname === '/favicon.ico' && method === 'GET') {
      res.writeHead(204, SECURITY_HEADERS);
      res.end();
      return;
    }
    if (pathname === '/healthz' && method === 'GET') {
      try {
        db.prepare('SELECT 1 AS ok').get();
        res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, service: 'treksim' }));
      } catch {
        res.writeHead(503, { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: false }));
      }
      return;
    }
    if (pathname === '/robots.txt' && method === 'GET') {
      const body = `User-agent: *\nDisallow: /admin\nDisallow: /compte\nDisallow: /order\nDisallow: /commande\nDisallow: /demo-paiement\nDisallow: /api/\nSitemap: ${absoluteAppUrl(config, '/sitemap.xml')}\n`;
      res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
      res.end(body);
      return;
    }
    if (pathname === '/sitemap.xml' && method === 'GET') {
      const destinations = db.prepare('SELECT slug, updated_at FROM destinations WHERE is_active = 1 ORDER BY slug ASC').all();
      const body = buildSitemapXml(config, destinations);
      res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
      res.end(body);
      return;
    }

    let csrfToken = cookies[COOKIE_CSRF] || '';
    const lang = resolveLang(cookies[COOKIE_LANG], req.headers['accept-language']);
    const currency = resolveCurrency(cookies[COOKIE_CURRENCY]);
    const fxRates = getFxRates(db);
    const ui = { lang, currency, fxRates, t: (key) => translate(lang, key) };
    const ctx = {
      user: getSessionUser(db, cookies[COOKIE_SESSION]),
      csrfToken,
      requestCookies: cookies,
      cookies: [],
      setCsrfCookie: false,
      workersDevHost: isWorkersDevHost(requestHost(req, config)),
      lang,
      currency,
      fxRates,
      ui,
      currentPath: `${pathname}${url.search}`,
    };
    if (!ctx.csrfToken) {
      ctx.csrfToken = randomToken(32);
      ctx.setCsrfCookie = true;
    }
    const h = baseResponseHelpers(res, ctx);
    const setSession = (rawToken, maxAge) => {
      const secure = config.production || config.appUrl.startsWith('https://');
      ctx.cookies.push(cookieHeader(COOKIE_SESSION, rawToken, { secure, httpOnly: true, sameSite: 'Lax', maxAge }));
    };
    const clearSession = () => {
      const secure = config.production || config.appUrl.startsWith('https://');
      ctx.cookies.push(cookieHeader(COOKIE_SESSION, '', { secure, httpOnly: true, sameSite: 'Lax', maxAge: 0 }));
    };
    const rotateCsrf = () => {
      ctx.csrfToken = randomToken(32);
      ctx.setCsrfCookie = true;
    };

    // ---------- Préférences langue / devise ----------
    if (method === 'GET' && (pathname.startsWith('/langue/') || pathname === '/devise' || pathname.startsWith('/devise/'))) {
      const securePref = config.production || config.appUrl.startsWith('https://');
      if (pathname.startsWith('/langue/')) {
        const value = pathname.slice('/langue/'.length);
        if (value === 'fr' || value === 'en') {
          ctx.cookies.push(cookieHeader(COOKIE_LANG, value, { secure: securePref, sameSite: 'Lax', maxAge: 31536000 }));
        }
      } else {
        const value = resolveCurrency(pathname.split('/')[2] || query.get('devise'));
        if (CURRENCIES[value]) {
          ctx.cookies.push(cookieHeader(COOKIE_CURRENCY, value, { secure: securePref, sameSite: 'Lax', maxAge: 31536000 }));
        }
      }
      h.redirect(sanitizeNext(query.get('next') || '/'));
      return;
    }

    // ---------- Stripe webhook (raw body, no CSRF, signature verified) ----------
    if (pathname === '/api/webhooks/stripe' && method === 'POST') {
      if (config.paymentProvider !== 'stripe' || !config.stripeWebhookSecret) {
        h.json(404, { error: 'not_found' });
        return;
      }
      const raw = await readRawBody(req, 1024 * 1024);
      const rawText = raw.toString('utf8');
      const verified = verifyStripeSignature(rawText, req.headers['stripe-signature'], config.stripeWebhookSecret);
      const payloadHash = sha256Hex(raw);
      if (!verified.valid) {
        log.warn('webhook.stripe.invalid_signature', { reason: verified.reason });
        h.json(400, { error: 'invalid_signature' });
        return;
      }
      const event = verified.event;
      if (!event?.id || !event?.type) {
        h.json(400, { error: 'invalid_event' });
        return;
      }
      try {
        const obj = event.data?.object || {};
        if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
          const orderId = obj.metadata?.order_id || null;
          const result = settlePayment(db, {
            provider: 'stripe',
            providerRef: obj.id,
            orderId,
            eventId: event.id,
            eventType: event.type,
            amountCents: obj.amount_total,
            currency: obj.currency,
            paymentIntentRef: obj.payment_intent || null,
            payloadHash,
            signatureValid: true,
          });
          if (result.newlyPaid) schedulePump();
          h.json(200, { received: true });
          return;
        }
        if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
          markPaymentFailed(db, { provider: 'stripe', providerRef: obj.id, eventId: event.id, eventType: event.type, payloadHash });
          h.json(200, { received: true });
          return;
        }
        h.json(200, { received: true, ignored: true });
      } catch (error) {
        log.error('webhook.stripe.processing_failed', { eventId: event.id, type: event.type, code: error.code || 'WEBHOOK_ERROR' });
        h.json(error.code === 'AMOUNT_MISMATCH' || error.code === 'INVALID_SIGNATURE' ? 400 : 500, { error: 'processing_failed' });
      }
      return;
    }

    // ---------- MePAYE webhook (raw body, no CSRF, signature verified) ----------
    if (pathname === '/api/webhooks/mepaye' && method === 'POST') {
      if (config.paymentProvider !== 'mepaye' || !config.mepayeWebhookSecret) {
        h.json(404, { error: 'not_found' });
        return;
      }
      const raw = await readRawBody(req, 1024 * 1024);
      const verified = verifyMepayeSignature(raw, req.headers['x-mepaye-signature'], config.mepayeWebhookSecret);
      if (!verified.valid) {
        log.warn('webhook.mepaye.invalid_signature', { reason: verified.reason });
        h.json(401, { error: 'invalid_signature' });
        return;
      }
      const event = verified.event;
      const eventName = String(event?.event || '');
      const providerPaymentId = String(event?.data?.id || '');
      const headerEvent = req.headers['x-mepaye-event'];
      if (!eventName || !providerPaymentId || (headerEvent && String(headerEvent) !== eventName)) {
        h.json(400, { error: 'invalid_event' });
        return;
      }
      if (eventName !== 'payment.succeeded' && eventName !== 'payment.failed') {
        h.json(200, { received: true, ignored: true });
        return;
      }
      try {
        const result = await syncMepayePayment(db, config, paymentProvider, { paymentId: providerPaymentId });
        if (result.newlyPaid) schedulePump();
        h.json(200, { received: true });
      } catch (error) {
        log.error('webhook.mepaye.processing_failed', { paymentId: providerPaymentId, event: eventName, code: publicErrorCode(error) });
        const clientError = ['AMOUNT_MISMATCH', 'ORDER_PROVIDER_MISMATCH', 'PAYMENT_ID_MISMATCH', 'REFERENCE_MISMATCH', 'TEST_PAYMENT_IN_PRODUCTION'].includes(error.code);
        h.json(clientError ? 400 : error.code === 'PAYMENT_NOT_FOUND' ? 404 : 500, { error: error.code === 'PAYMENT_NOT_FOUND' ? 'payment_not_found' : 'processing_failed' });
      }
      return;
    }

    // ---------- EchoRoam webhook (raw body, HMAC verified, idempotent retry) ----------
    if (pathname === '/api/webhooks/echoroam' && method === 'POST') {
      if (config.supplierProvider !== 'echoroam' || !config.echoroamWebhookSecret) {
        h.json(404, { error: 'not_found' });
        return;
      }
      const raw = await readRawBody(req, 1024 * 1024);
      const verified = verifyEchoRoamSignature(raw, req.headers['echoroam-signature'], config.echoroamWebhookSecret);
      if (!verified.valid) {
        log.warn('webhook.echoroam.invalid_signature', { reason: verified.reason });
        h.json(401, { error: 'invalid_signature' });
        return;
      }
      let event;
      try {
        event = JSON.parse(raw.toString('utf8'));
      } catch {
        h.json(400, { error: 'invalid_event' });
        return;
      }
      const eventType = String(event?.type || event?.event || event?.eventType || event?.name || '');
      if (eventType === 'webhook.test') {
        h.json(200, { received: true });
        return;
      }
      if (eventType !== 'esim.fulfilled') {
        h.json(200, { received: true, ignored: true });
        return;
      }
      try {
        const containers = [event, event?.data, event?.obj, event?.order]
          .filter((value) => value && typeof value === 'object');
        const candidates = [];
        for (const container of containers) {
          candidates.push(container, container.esim, Array.isArray(container.esimList) ? container.esimList[0] : null);
        }
        const pick = (...keys) => {
          for (const candidate of candidates) {
            if (!candidate || typeof candidate !== 'object') continue;
            for (const key of keys) {
              if (candidate[key] !== undefined && candidate[key] !== null && String(candidate[key]).trim()) return String(candidate[key]).trim();
            }
          }
          return '';
        };
        const transactionId = pick('transactionId', 'transaction_id');
        const supplierOrderId = pick('orderNo', 'order_no', 'orderId', 'order_id');
        const iccid = pick('iccid');
        let order = null;
        if (transactionId) {
          order = db.prepare('SELECT * FROM orders WHERE reference = ?').get(transactionId) || null;
        }
        if (!order && supplierOrderId) {
          order = db.prepare(`
            SELECT o.* FROM esims e JOIN orders o ON o.id = e.order_id
            WHERE e.supplier = 'echoroam' AND (e.supplier_order_id = ? OR e.supplier_sim_id = ?)
          `).get(supplierOrderId, supplierOrderId) || null;
        }
        if (!order && iccid) {
          order = db.prepare(`
            SELECT o.* FROM esims e JOIN orders o ON o.id = e.order_id
            WHERE e.supplier = 'echoroam' AND (e.supplier_sim_id = ? OR e.supplier_order_id = ?)
          `).get(iccid, iccid) || null;
        }
        if (!order) {
          log.warn('webhook.echoroam.order_not_found', { hasTransactionId: Boolean(transactionId), hasSupplierOrderId: Boolean(supplierOrderId), hasIccid: Boolean(iccid) });
          h.json(200, { received: true, ignored: true });
          return;
        }
        await attemptProvisioning(db, config, supplier, order.id);
        h.json(200, { received: true });
      } catch (error) {
        log.error('webhook.echoroam.processing_failed', { code: publicErrorCode(error) });
        h.json(500, { error: 'processing_failed' });
      }
      return;
    }

    // ---------- Order status polling API ----------
    if (method === 'GET' && pathname.startsWith('/api/orders/') && pathname.endsWith('/status')) {
      rateLimitOrThrow(ctx, `poll:${ip}`, 240, 10 * 60 * 1000);
      const token = decodeURIComponent(pathname.slice('/api/orders/'.length, -'/status'.length));
      const order = findOrderByAccessToken(db, token);
      if (!order) {
        h.json(404, { error: 'not_found' });
        return;
      }
      h.json(200, { status: order.status, updatedAt: order.updated_at });
      return;
    }

    // ---------- Home ----------
    if (method === 'GET' && pathname === '/') {
      const homeDestinations = listDestinations(db);
      const homeRegions = listDestinationRegions(db);
      const homeCount = homeRegions.reduce((sum, region) => sum + Number(region.count || 0), 0) || homeDestinations.length;
      h.render({
        title: fill(ctx.ui.t('title_home'), {}),
        description: fill(ctx.ui.t('meta_home'), { count: homeCount }),
        canonical: absoluteAppUrl(config, '/'),
        content: homePage({ destinations: homeDestinations, regions: homeRegions, searchParams: query, user: ctx.user, ui: ctx.ui }),
      });
      return;
    }

    // ---------- Destinations ----------
    if (method === 'GET' && pathname === '/destinations') {
      const q = String(query.get('q') || '').trim().slice(0, 80);
      const regions = listDestinationRegions(db);
      const requestedRegion = String(query.get('region') || '').trim().slice(0, 60);
      const region = regions.some((r) => r.region === requestedRegion) ? requestedRegion : '';
      const sort = ['az', 'prix'].includes(query.get('tri')) ? query.get('tri') : '';
      let destinations = searchDestinations(db, q, { region });
      if (sort === 'az') {
        destinations = [...destinations].sort((a, b) => a.name_fr.localeCompare(b.name_fr, 'fr'));
      } else if (sort === 'prix') {
        destinations = [...destinations].sort((a, b) => {
          const diff = (a.from_price_cents ?? Number.MAX_SAFE_INTEGER) - (b.from_price_cents ?? Number.MAX_SAFE_INTEGER);
          return diff || a.name_fr.localeCompare(b.name_fr, 'fr');
        });
      }
      const total = regions.reduce((sum, r) => sum + Number(r.count || 0), 0);
      h.render({
        title: q
          ? fill(ctx.ui.t('title_destinations_search'), { query: q })
          : region
            ? fill(ctx.ui.t('title_destinations_region'), { region })
            : ctx.ui.t('title_destinations'),
        description: q
          ? fill(ctx.ui.t('meta_destinations_search'), { count: destinations.length, query: q })
          : region
            ? fill(ctx.ui.t('meta_destinations_region'), { count: destinations.length, region })
            : fill(ctx.ui.t('meta_destinations'), { count: total }),
        canonical: absoluteAppUrl(config, '/destinations'),
        robots: q || region ? 'noindex, follow' : '',
        content: destinationsPage({ destinations, total, regions, region, query: q, sort, user: ctx.user, searchParams: query, ui: ctx.ui }),
      });
      return;
    }
    const esimMatch = method === 'GET' && pathname.match(/^\/esim\/([^/]+)$/);
    if (esimMatch) {
      let slug;
      try { slug = decodeURIComponent(esimMatch[1]); } catch { throw new HttpError(400, 'Adresse invalide.'); }
      const destination = getDestinationBySlug(db, slug);
      if (!destination) {
        h.renderError(404, 'Destination introuvable', 'Cette destination n’est pas disponible dans le catalogue.');
        return;
      }
      const packages = listPackagesForDestination(db, destination.id);
      const relatedDestinations = listDestinations(db, destination.region ? { region: destination.region } : {})
        .filter((item) => item.id !== destination.id)
        .slice(0, 6);
      const displayName = ctx.ui.lang === 'en' ? (destination.name_en || destination.name_fr) : destination.name_fr;
      let metaDescription;
      if (!packages.length) {
        metaDescription = fill(ctx.ui.t('meta_destination_no_offer'), { name: displayName });
      } else {
        const fromPriceCents = Math.min(...packages.map((pkg) => Number(pkg.sale_price_cents)));
        const validityDays = packages.map((pkg) => Number(pkg.validity_days)).filter((day) => day > 0);
        const validity = !validityDays.length
          ? ctx.ui.t('validity_according')
          : Math.min(...validityDays) === Math.max(...validityDays)
            ? `${Math.min(...validityDays)} ${ctx.ui.t('days_word')}`
            : fill(ctx.ui.t('validity_range'), { min: Math.min(...validityDays), max: Math.max(...validityDays) });
        metaDescription = fill(ctx.ui.t('meta_destination'), {
          name: displayName,
          count: packages.length,
          from: formatMoneyFromEur(fromPriceCents, ctx.ui),
          validity,
        });
      }
      h.render({
        title: fill(ctx.ui.t('title_destination'), { name: displayName }),
        description: metaDescription,
        canonical: absoluteAppUrl(config, `/esim/${encodeURIComponent(destination.slug)}`),
        content: destinationPage({ destination, packages, relatedDestinations, searchParams: query, ui: ctx.ui, baseUrl: config.appUrl }),
        bodyClass: packages.length ? 'destination-page has-mobile-buy-bar' : 'destination-page',
      });
      return;
    }

    // ---------- Checkout ----------
    if (method === 'GET' && pathname === '/commande') {
      const sku = String(query.get('offre') || '');
      const pkg = getPackageBySku(db, sku);
      if (!pkg) {
        h.renderError(404, 'Offre introuvable', 'Cette offre n’existe pas ou n’est plus disponible. Choisissez une autre offre depuis le catalogue.');
        return;
      }
      const noticeMap = { cancelled: 'Paiement interrompu. Aucune somme n’a été débitée.' };
      const errorMap = {
        invalid_email: 'Adresse e-mail invalide.',
        terms_required: 'Vous devez accepter les conditions de vente pour continuer.',
        payment_unavailable: 'Le paiement n’est pas disponible pour le moment. Aucun débit n’a été effectué.',
      };
      h.render({
        title: `Commander — ${pkg.label} ${pkg.destination_name}`,
        description: `Commande de l’offre eSIM ${pkg.label} pour ${pkg.destination_name}.`,
        noindex: true,
        content: checkoutPage({
          pkg,
          email: '',
          user: ctx.user,
          notice: noticeMap[query.get('ok')] || null,
          error: errorMap[query.get('erreur')] || null,
          csrfToken: ctx.csrfToken,
          ui: ctx.ui,
        }),
      });
      return;
    }
    if (method === 'POST' && pathname === '/commande') {
      const form = await readForm(req);
      verifyCsrf(req, ctx, form);
      rateLimitOrThrow(ctx, `order:${ip}`, 20, 10 * 60 * 1000);
      const sku = String(form.offre || '');
      const email = normalizeEmail(form.email || '');
      if (!EMAIL_RE.test(email) || email.length > 254) {
        h.redirect(`/commande?offre=${encodeURIComponent(sku)}&erreur=invalid_email`);
        return;
      }
      if (form.terms !== '1') {
        h.redirect(`/commande?offre=${encodeURIComponent(sku)}&erreur=terms_required`);
        return;
      }
      let created;
      try {
        created = createOrder(db, config, { sku, email, userId: ctx.user?.id || null, currency: ctx.currency, fxRates: ctx.fxRates });
      } catch (error) {
        if (error.code === 'PACKAGE_UNAVAILABLE') {
          h.redirect('/destinations?erreur=invalid_offer');
          return;
        }
        if (error.code === 'INVALID_EMAIL') {
          h.redirect(`/commande?offre=${encodeURIComponent(sku)}&erreur=invalid_email`);
          return;
        }
        throw error;
      }
      const { order, rawToken } = created;
      let checkout;
      try {
        checkout = await initiatePayment(db, config, paymentProvider, order, rawToken);
      } catch (error) {
        log.error('payment.init_failed', { orderId: order.id, provider: config.paymentProvider, code: publicErrorCode(error) });
        const failedAt = nowIso();
        tx(db, () => {
          db.prepare("UPDATE payments SET status = 'failed', updated_at = ? WHERE order_id = ? AND status = 'created'").run(failedAt, order.id);
          db.prepare("UPDATE orders SET status = 'cancelled', failure_code = 'PAYMENT_INIT_FAILED', updated_at = ? WHERE id = ?").run(failedAt, order.id);
          db.prepare(`INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at) VALUES (NULL, 'system', 'payment.init_failed', 'order', ?, ?, ?)`)
            .run(order.id, JSON.stringify({ provider: config.paymentProvider, code: publicErrorCode(error) }), failedAt);
        });
        h.redirect(`/commande?offre=${encodeURIComponent(sku)}&erreur=payment_unavailable`);
        return;
      }
      h.redirect(checkout.redirectUrl);
      return;
    }

    // ---------- Demo payment (fixture provider only, never production) ----------
    const demoPayMatch = pathname.match(/^\/demo-paiement\/([^/]+)$/);
    if (demoPayMatch && (method === 'GET' || method === 'POST')) {
      if (config.production || !config.allowFixturePayments || config.paymentProvider !== 'fixture') {
        h.renderError(404, 'Page introuvable', 'Le paiement de démonstration n’est pas disponible.');
        return;
      }
      const providerRef = decodeURIComponent(demoPayMatch[1]);
      const payment = db.prepare("SELECT * FROM payments WHERE provider = 'fixture' AND provider_ref = ?").get(providerRef);
      if (!payment) {
        h.renderError(404, 'Paiement introuvable', 'Ce paiement de démonstration n’existe pas.');
        return;
      }
      const order = getOrderById(db, payment.order_id);
      if (method === 'GET') {
        const token = String(query.get('t') || '');
        const tokenOrder = findOrderByAccessToken(db, token);
        if (!tokenOrder || tokenOrder.id !== order.id) {
          h.renderError(404, 'Lien de paiement invalide', 'Le lien de paiement ne correspond pas à cette commande.');
          return;
        }
        if (payment.status === 'paid') {
          h.redirect(`/order/${encodeURIComponent(token)}`);
          return;
        }
        h.render({
          title: `Paiement de démonstration — ${order.reference}`,
          noindex: true,
          content: demoPaymentPage({ payment, order, token, csrfToken: ctx.csrfToken, ui: ctx.ui }),
        });
        return;
      }
      const form = await readForm(req);
      verifyCsrf(req, ctx, form);
      const token = String(form.t || '');
      const tokenOrder = findOrderByAccessToken(db, token);
      if (!tokenOrder || tokenOrder.id !== order.id) {
        throw new HttpError(403, 'Lien de paiement invalide.', 'INVALID_PAYMENT_TOKEN');
      }
      if (form.action === 'cancel') {
        if (payment.status === 'pending') {
          markPaymentFailed(db, { provider: 'fixture', providerRef, eventId: `fixture-${providerRef}-cancelled`, eventType: 'fixture.payment_cancelled' });
        }
        h.redirect(`/order/${encodeURIComponent(token)}?ok=cancelled`);
        return;
      }
      if (form.action !== 'confirm') {
        throw new HttpError(400, 'Action de paiement invalide.');
      }
      try {
        await confirmFixturePayment(db, config, providerRef);
      } catch (error) {
        if (error.code === 'INVALID_STATE') {
          h.redirect(`/order/${encodeURIComponent(token)}`);
          return;
        }
        throw error;
      }
      await pumpJobs();
      h.redirect(`/order/${encodeURIComponent(token)}`);
      return;
    }

    // ---------- Public order tracking (capability token) ----------
    const orderMatch = method === 'GET' && pathname.match(/^\/order\/([^/]+)$/);
    if (orderMatch) {
      let token;
      try { token = decodeURIComponent(orderMatch[1]); } catch { throw new HttpError(400, 'Lien invalide.'); }
      let order = findOrderByAccessToken(db, token);
      if (!order) {
        h.renderError(404, 'Commande introuvable', 'Ce lien de commande est invalide ou a expiré. Vérifiez l’adresse reçue après le paiement.');
        return;
      }
      if (order.status === 'pending_payment') {
        await syncPendingMepayeOnVisit(order);
        order = getOrderById(db, order.id);
      }
      const payments = getOrderPayments(db, order.id);
      const latestPayment = payments[0] || null;
      let delivery = null;
      let qrDataUrl = null;
      if (order.status === 'provisioned') {
        const qr = qrForOrder(order.id);
        delivery = qr.delivery;
        qrDataUrl = await buildQrDataUrl(qr.payload);
      }
      h.render({
        title: `Commande ${order.reference}`,
        noindex: true,
        content: publicOrderPage({ order, delivery, qrDataUrl, payment: latestPayment, publicToken: token, searchParams: query, ui: ctx.ui }),
      });
      return;
    }

    // ---------- Contact / support ----------
    if (method === 'GET' && pathname === '/contact') {
      const ref = String(query.get('ref') || '');
      const successRef = /^SUP-[A-Z0-9]{8}$/.test(ref) ? ref : null;
      h.render({
        title: 'Support et contact',
        description: 'Contactez le support TrekSIM pour une question sur une commande, l’installation d’une eSIM ou un remboursement.',
        canonical: absoluteAppUrl(config, '/contact'),
        content: contactPage({ user: ctx.user, successRef, error: null, values: { order_reference: query.get('commande') || '' }, csrfToken: ctx.csrfToken, ui: ctx.ui }),
      });
      return;
    }
    if (method === 'POST' && pathname === '/contact') {
      const form = await readForm(req);
      verifyCsrf(req, ctx, form);
      rateLimitOrThrow(ctx, `contact:${ip}`, 5, 10 * 60 * 1000);
      const values = {
        email: String(form.email || '').slice(0, 254),
        order_reference: String(form.order_reference || '').slice(0, 40),
        subject: String(form.subject || '').slice(0, 150),
        message: String(form.message || '').slice(0, 4000),
      };
      try {
        const ticket = createSupportTicket(db, {
          email: values.email,
          orderReference: values.order_reference,
          category: String(form.category || 'general'),
          subject: values.subject,
          message: values.message,
          userId: ctx.user?.id || null,
        });
        h.redirect(`/contact?ref=${encodeURIComponent(ticket.reference)}`);
      } catch (error) {
        const messages = {
          INVALID_EMAIL: 'Adresse e-mail invalide.',
          INVALID_SUBJECT: 'L’objet doit contenir au moins 3 caractères.',
          INVALID_MESSAGE: 'Le message doit contenir au moins 10 caractères.',
        };
        h.html(400, layout({
          title: 'Support et contact',
          user: ctx.user,
          csrfToken: ctx.csrfToken,
          lang: ctx.lang,
          currency: ctx.currency,
          currentPath: ctx.currentPath,
          demoCatalog: !config.production && getSetting(db, 'catalog_source', 'inconnu') === 'demo',
          content: contactPage({ user: ctx.user, successRef: null, error: messages[error.code] || 'Votre demande n’a pas pu être enregistrée.', values, csrfToken: ctx.csrfToken, ui: ctx.ui }),
        }));
      }
      return;
    }

    // ---------- Legal pages ----------
    const legalMatch = method === 'GET' && pathname.match(/^\/legal\/([a-z0-9-]+)$/);
    if (legalMatch) {
      const slug = legalMatch[1];
      const title = LEGAL_DOCS[slug];
      if (!title || !Object.prototype.hasOwnProperty.call(LEGAL_CONTENT, slug)) {
        h.renderError(404, 'Document introuvable', 'Ce document juridique n’est pas disponible.');
        return;
      }
      const markdown = LEGAL_CONTENT[slug];
      h.render({
        title,
        description: `${title} — TrekSIM (version de travail).`,
        noindex: true,
        content: legalPage({ title, html: renderMarkdown(markdown.replace(/^\s*#\s+[^\n]*\n+/, '')), ui: ctx.ui }),
        bodyClass: 'legal-page',
      });
      return;
    }

    // ---------- Authentication ----------
    if (method === 'GET' && pathname === '/inscription') {
      if (ctx.user) { h.redirect('/compte'); return; }
      h.render({ title: 'Créer un compte', noindex: true, content: registerPage({ csrfToken: ctx.csrfToken, ui: ctx.ui }) });
      return;
    }
    if (method === 'POST' && pathname === '/inscription') {
      const form = await readForm(req);
      verifyCsrf(req, ctx, form);
      rateLimitOrThrow(ctx, `register:${ip}`, 5, 60 * 60 * 1000);
      const email = normalizeEmail(form.email || '');
      const password = String(form.password || '');
      const confirm = String(form.password_confirm || '');
      const values = { email: String(form.email || '').slice(0, 254) };
      if (password !== confirm) {
        h.html(400, layout({ title: 'Créer un compte', noindex: true, user: ctx.user, csrfToken: ctx.csrfToken, lang: ctx.lang, currency: ctx.currency, currentPath: ctx.currentPath, demoCatalog: !config.production && getSetting(db, 'catalog_source', 'inconnu') === 'demo', content: registerPage({ error: 'Les deux mots de passe ne correspondent pas.', values, csrfToken: ctx.csrfToken, ui: ctx.ui }) }));
        return;
      }
      try {
        const user = await createUser(db, { email, password, role: 'member' });
        audit(db, { actorId: user.id, actorRole: 'member', action: 'user.registered', entityType: 'user', entityId: user.id, metadata: {} });
        const session = createSession(db, user.id, { ttlDays: config.sessionTtlDays, ipHash: ipHash(ip), userAgent: req.headers['user-agent'] || '' });
        setSession(session.rawToken, session.maxAgeSeconds);
        rotateCsrf();
        h.redirect('/compte?ok=bienvenue');
      } catch (error) {
        const messages = {
          EMAIL_TAKEN: 'Un compte existe déjà avec cet e-mail. Connectez-vous ou utilisez une autre adresse.',
          INVALID_EMAIL: 'Adresse e-mail invalide.',
          INVALID_PASSWORD: 'Le mot de passe doit contenir entre 10 et 128 caractères.',
        };
        if (!messages[error.code]) throw error;
        h.html(400, layout({ title: 'Créer un compte', noindex: true, user: ctx.user, csrfToken: ctx.csrfToken, lang: ctx.lang, currency: ctx.currency, currentPath: ctx.currentPath, demoCatalog: !config.production && getSetting(db, 'catalog_source', 'inconnu') === 'demo', content: registerPage({ error: messages[error.code], values, csrfToken: ctx.csrfToken, ui: ctx.ui }) }));
      }
      return;
    }
    if (method === 'GET' && pathname === '/connexion') {
      const next = sanitizeNext(query.get('next'), '/compte');
      if (ctx.user) { h.redirect(next); return; }
      h.render({ title: 'Connexion', noindex: true, content: loginPage({ next, csrfToken: ctx.csrfToken, ui: ctx.ui }) });
      return;
    }
    if (method === 'POST' && pathname === '/connexion') {
      const form = await readForm(req);
      verifyCsrf(req, ctx, form);
      const email = normalizeEmail(form.email || '');
      const next = sanitizeNext(form.next, '/compte');
      rateLimitOrThrow(ctx, `login:${ip}:${sha256Hex(email).slice(0, 16)}`, 8, 15 * 60 * 1000);
      const user = await authenticate(db, email, String(form.password || ''));
      if (!user) {
        h.html(401, layout({ title: 'Connexion', noindex: true, user: ctx.user, csrfToken: ctx.csrfToken, lang: ctx.lang, currency: ctx.currency, currentPath: ctx.currentPath, demoCatalog: !config.production && getSetting(db, 'catalog_source', 'inconnu') === 'demo', content: loginPage({ next, error: 'E-mail ou mot de passe incorrect.', values: { email: String(form.email || '').slice(0, 254) }, csrfToken: ctx.csrfToken, ui: ctx.ui }) }));
        return;
      }
      const previous = cookies[COOKIE_SESSION];
      if (previous) destroySession(db, previous);
      const session = createSession(db, user.id, { ttlDays: config.sessionTtlDays, ipHash: ipHash(ip), userAgent: req.headers['user-agent'] || '' });
      audit(db, { actorId: user.id, actorRole: user.role, action: 'user.login', entityType: 'user', entityId: user.id, metadata: {} });
      setSession(session.rawToken, session.maxAgeSeconds);
      rotateCsrf();
      h.redirect(next);
      return;
    }
    if (method === 'POST' && pathname === '/deconnexion') {
      const form = await readForm(req);
      verifyCsrf(req, ctx, form);
      const raw = cookies[COOKIE_SESSION];
      if (raw) destroySession(db, raw);
      clearSession();
      rotateCsrf();
      h.redirect('/?ok=deconnecte');
      return;
    }

    // ---------- Account ----------
    if (method === 'GET' && pathname === '/compte') {
      const user = requireUser(res, ctx, h, '/compte');
      if (!user) return;
      h.render({
        title: 'Mon compte',
        noindex: true,
        content: accountPage({ user, orders: listUserOrders(db, user.id), searchParams: query, ui: ctx.ui }),
      });
      return;
    }
    const accountOrderMatch = method === 'GET' && pathname.match(/^\/compte\/commandes\/([^/]+)$/);
    if (accountOrderMatch) {
      const user = requireUser(res, ctx, h, pathname);
      if (!user) return;
      let order = getOrderById(db, decodeURIComponent(accountOrderMatch[1]));
      if (!order || order.user_id !== user.id) {
        h.renderError(404, 'Commande introuvable', 'Cette commande n’existe pas ou n’est pas rattachée à votre compte.');
        return;
      }
      if (order.status === 'pending_payment') {
        await syncPendingMepayeOnVisit(order);
        order = getOrderById(db, order.id);
      }
      let delivery = null;
      let qrDataUrl = null;
      if (order.status === 'provisioned') {
        const qr = qrForOrder(order.id);
        delivery = qr.delivery;
        qrDataUrl = await buildQrDataUrl(qr.payload);
      }
      h.render({
        title: `Commande ${order.reference}`,
        noindex: true,
        content: accountOrderPage({ order, delivery, qrDataUrl, searchParams: query, ui: ctx.ui }),
      });
      return;
    }

    // ---------- Admin ----------
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      const user = requireStaff(res, ctx, h, pathname + (method === 'GET' ? url.search : ''));
      if (!user) return;

      if (method === 'GET' && pathname === '/admin') {
        const ordersByStatusRows = db.prepare('SELECT status, COUNT(*) AS n FROM orders GROUP BY status').all();
        const ordersByStatus = Object.fromEntries(ordersByStatusRows.map((r) => [r.status, r.n]));
        const stats = {
          ordersTotal: db.prepare('SELECT COUNT(*) AS n FROM orders').get().n,
          revenueCents: db.prepare("SELECT COALESCE(SUM(total_cents), 0) AS s FROM orders WHERE status IN ('paid','provisioning','provisioned','provision_failed')").get().s,
          provisionFailed: db.prepare("SELECT COUNT(*) AS n FROM orders WHERE status = 'provision_failed'").get().n,
          openTickets: db.prepare("SELECT COUNT(*) AS n FROM support_tickets WHERE status IN ('open','pending')").get().n,
          ordersByStatus,
          catalog: getCatalogStats(db),
        };
        const recentOrders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 10').all();
        const recentAudit = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 12').all();
        h.render({ title: 'Administration — Tableau de bord', noindex: true, content: adminDashboardPage({ stats, recentOrders, recentAudit, user, searchParams: query, csrfToken: ctx.csrfToken }) });
        return;
      }

      if (method === 'GET' && pathname === '/admin/commandes') {
        const filters = { status: String(query.get('statut') || ''), q: String(query.get('q') || '').trim().slice(0, 100) };
        if (filters.status && !['pending_payment', 'paid', 'provisioning', 'provisioned', 'provision_failed', 'refund_pending', 'refunded', 'cancelled'].includes(filters.status)) filters.status = '';
        const orders = listOrdersForAdmin(db, filters);
        h.render({ title: 'Administration — Commandes', noindex: true, content: adminOrdersPage({ orders, filters, user, searchParams: query, csrfToken: ctx.csrfToken }) });
        return;
      }

      const adminOrderMatch = pathname.match(/^\/admin\/commandes\/([^/]+)(?:\/(relancer|rembourser))?$/);
      if (adminOrderMatch) {
        const orderId = decodeURIComponent(adminOrderMatch[1]);
        const action = adminOrderMatch[2] || null;
        const order = getOrderById(db, orderId);
        if (!order) {
          h.renderError(404, 'Commande introuvable', 'Cette commande n’existe pas.');
          return;
        }
        if (method === 'GET' && !action) {
          h.render({
            title: `Administration — Commande ${order.reference}`,
            noindex: true,
            content: adminOrderDetailPage({
              order,
              payments: getOrderPayments(db, order.id),
              job: getOrderJob(db, order.id),
              esim: getOrderEsim(db, order.id),
              audit: getOrderAudit(db, order.id),
              events: listPaymentEventsForOrder(db, order.id),
              user,
              searchParams: query,
              csrfToken: ctx.csrfToken,
            }),
          });
          return;
        }
        if (method === 'POST' && action === 'relancer') {
          const form = await readForm(req);
          verifyCsrf(req, ctx, form);
          if (!['paid', 'provision_failed'].includes(order.status)) {
            h.redirect(`/admin/commandes/${encodeURIComponent(order.id)}?erreur=provisioning_retry_invalid_state`);
            return;
          }
          const result = await attemptProvisioning(db, config, supplier, order.id);
          if (result?.status === 'provisioned') h.redirect(`/admin/commandes/${encodeURIComponent(order.id)}?ok=provisioning_retried`);
          else h.redirect(`/admin/commandes/${encodeURIComponent(order.id)}?erreur=provisioning_failed`);
          return;
        }
        if (method === 'POST' && action === 'rembourser') {
          const form = await readForm(req);
          verifyCsrf(req, ctx, form);
          try {
            await refundOrder(db, config, paymentProvider, user, order.id, String(form.confirmation || ''));
            h.redirect(`/admin/commandes/${encodeURIComponent(order.id)}?ok=refunded`);
          } catch (error) {
            log.warn('order.refund_failed', { orderId: order.id, actorId: user.id, code: publicErrorCode(error) });
            const known = ['FORBIDDEN', 'NOT_FOUND', 'INVALID_STATE', 'NO_PAYMENT', 'CONFIRMATION_MISMATCH'];
            const code = known.includes(error.code) ? error.code.toLowerCase() : 'payment_provider_error';
            h.redirect(`/admin/commandes/${encodeURIComponent(order.id)}?erreur=${code}`);
          }
          return;
        }
        h.renderError(405, 'Action non autorisée', 'Cette action n’est pas disponible.');
        return;
      }

      if (method === 'GET' && pathname === '/admin/catalogue') {
        const destinations = listAdminDestinations(db);
        const requested = String(query.get('destination') || '');
        const selectedDestinationId = destinations.some((d) => d.id === requested) ? requested : '';
        h.render({
          title: 'Administration — Catalogue',
          noindex: true,
          content: adminCatalogPage({
            destinations,
            packages: listAdminPackages(db, { destinationId: selectedDestinationId }),
            selectedDestinationId,
            stats: getCatalogStats(db),
            user,
            searchParams: query,
            csrfToken: ctx.csrfToken,
          }),
        });
        return;
      }

      const adminPackageMatch = pathname.match(/^\/admin\/offres\/([^/]+)\/(prix|statut)$/);
      if (method === 'POST' && adminPackageMatch) {
        const form = await readForm(req);
        verifyCsrf(req, ctx, form);
        const packageId = decodeURIComponent(adminPackageMatch[1]);
        const action = adminPackageMatch[2];
        const pkg = db.prepare('SELECT id FROM packages WHERE id = ?').get(packageId);
        if (!pkg) { h.renderError(404, 'Offre introuvable', 'Cette offre n’existe pas.'); return; }
        if (action === 'prix') {
          if (!isAdmin(user)) { h.renderError(403, 'Accès refusé', 'Seul un administrateur peut modifier les prix.'); return; }
          const cents = parsePriceToCents(form.prix);
          if (cents === null) {
            h.redirect(`/admin/catalogue?erreur=invalid_price`);
            return;
          }
          try {
            updatePackageSalePrice(db, user, packageId, cents, String(form.motif || ''));
            h.redirect('/admin/catalogue?ok=price_updated');
          } catch (error) {
            const known = ['FORBIDDEN', 'NOT_FOUND', 'INVALID_PRICE', 'PRICE_BELOW_FLOOR', 'REASON_REQUIRED'];
            const code = known.includes(error.code) ? error.code.toLowerCase() : 'error';
            h.redirect(`/admin/catalogue?erreur=${code}`);
          }
          return;
        }
        try {
          const active = String(form.active || '') === '1';
          setPackageActive(db, user, packageId, active);
          h.redirect('/admin/catalogue?ok=package_updated');
        } catch (error) {
          const known = ['FORBIDDEN', 'NOT_FOUND', 'LAST_PACKAGE'];
          const code = known.includes(error.code) ? error.code.toLowerCase() : 'error';
          h.redirect(`/admin/catalogue?erreur=${code}`);
        }
        return;
      }

      const adminDestinationMatch = pathname.match(/^\/admin\/destinations\/([^/]+)\/statut$/);
      if (method === 'POST' && adminDestinationMatch) {
        const form = await readForm(req);
        verifyCsrf(req, ctx, form);
        try {
          setDestinationActive(db, user, decodeURIComponent(adminDestinationMatch[1]), String(form.active || '') === '1');
          h.redirect('/admin/catalogue?ok=destination_updated');
        } catch (error) {
          const known = ['FORBIDDEN', 'NOT_FOUND'];
          h.redirect(`/admin/catalogue?erreur=${known.includes(error.code) ? error.code.toLowerCase() : 'error'}`);
        }
        return;
      }

      if (method === 'GET' && pathname === '/admin/utilisateurs') {
        h.render({ title: 'Administration — Utilisateurs', noindex: true, content: adminUsersPage({ users: listUsersForAdmin(db), user, searchParams: query, csrfToken: ctx.csrfToken }) });
        return;
      }
      const adminUserMatch = pathname.match(/^\/admin\/utilisateurs\/([^/]+)\/role$/);
      if (method === 'POST' && adminUserMatch) {
        const form = await readForm(req);
        verifyCsrf(req, ctx, form);
        try {
          updateUserRole(db, user, decodeURIComponent(adminUserMatch[1]), String(form.role || ''));
          h.redirect('/admin/utilisateurs?ok=role_updated');
        } catch (error) {
          const known = ['FORBIDDEN', 'NOT_FOUND', 'INVALID_ROLE', 'SELF_ROLE_CHANGE', 'LAST_ADMIN'];
          h.redirect(`/admin/utilisateurs?erreur=${known.includes(error.code) ? error.code.toLowerCase() : 'error'}`);
        }
        return;
      }

      if (method === 'GET' && pathname === '/admin/support') {
        const status = String(query.get('statut') || '');
        const filters = { status: ['open', 'pending', 'resolved', 'closed'].includes(status) ? status : '' };
        h.render({ title: 'Administration — Support', noindex: true, content: adminSupportPage({ tickets: listTickets(db, filters), filters, user, searchParams: query, csrfToken: ctx.csrfToken }) });
        return;
      }
      const adminTicketMatch = pathname.match(/^\/admin\/support\/([^/]+)$/);
      if (method === 'POST' && adminTicketMatch) {
        const form = await readForm(req);
        verifyCsrf(req, ctx, form);
        try {
          updateTicket(db, user, decodeURIComponent(adminTicketMatch[1]), { status: String(form.status || ''), priority: String(form.priority || '') });
          h.redirect('/admin/support?ok=ticket_updated');
        } catch (error) {
          const known = ['FORBIDDEN', 'NOT_FOUND'];
          h.redirect(`/admin/support?erreur=${known.includes(error.code) ? error.code.toLowerCase() : 'error'}`);
        }
        return;
      }

      if (method === 'GET' && pathname === '/admin/audit') {
        const logs = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 200').all();
        h.render({ title: 'Administration — Journal d’audit', noindex: true, content: adminAuditPage({ logs, user, searchParams: query, csrfToken: ctx.csrfToken }) });
        return;
      }

      h.renderError(404, 'Page introuvable', 'Cette page d’administration n’existe pas.');
      return;
    }

    // ---------- 404 ----------
    const wantsJson = pathname.startsWith('/api/');
    if (wantsJson) h.json(404, { error: 'not_found' });
    else h.renderError(404, 'Page introuvable', 'La page demandée n’existe pas ou a été déplacée.');
  }

  async function handler(req, res) {
    if (req.method === 'HEAD' && typeof res.end === 'function') {
      const originalEnd = res.end.bind(res);
      res.end = (...args) => {
        const callback = args.find((arg) => typeof arg === 'function');
        return callback ? originalEnd(callback) : originalEnd();
      };
    }
    try {
      await handle(req, res);
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      if (status >= 500) {
        log.error('request.failed', { method: req.method, path: String(req.url || '').split('?')[0], code: error.code || 'INTERNAL_ERROR' });
      }
      if (res.headersSent) {
        res.destroy();
        return;
      }
      const headers = { ...SECURITY_HEADERS, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' };
      const robotsTag = xRobotsTagForHost(requestHost(req, config));
      if (robotsTag) headers['X-Robots-Tag'] = robotsTag;
      if (error instanceof HttpError) {
        if (String(req.url || '').startsWith('/api/')) {
          delete headers['X-Robots-Tag'];
          headers['Content-Type'] = 'application/json; charset=utf-8';
          if (error.retryAfter) headers['Retry-After'] = String(error.retryAfter);
          res.writeHead(status, headers);
          res.end(JSON.stringify({ error: String(error.code || 'error').toLowerCase() }));
          return;
        }
        if (error.retryAfter) headers['Retry-After'] = String(error.retryAfter);
        const demoCatalog = !config.production && getSetting(db, 'catalog_source', 'inconnu') === 'demo';
        const body = layout({
          title: status === 429 ? 'Trop de tentatives' : status === 403 ? 'Requête refusée' : 'Erreur',
          user: null,
          csrfToken: '',
          demoCatalog,
          content: errorPage({ status, title: status === 429 ? 'Trop de tentatives' : status === 403 ? 'Requête refusée' : 'Erreur', message: error.message || 'Une erreur est survenue.' }),
          noindex: true,
        });
        res.writeHead(status, headers);
        res.end(body);
        return;
      }
      const body = layout({
        title: 'Erreur interne',
        user: null,
        csrfToken: '',
        demoCatalog: !config.production && getSetting(db, 'catalog_source', 'inconnu') === 'demo',
        content: errorPage({ status: 500, title: 'Erreur interne', message: 'Une erreur inattendue est survenue. Aucune donnée sensible n’a été affichée. Merci de réessayer plus tard.' }),
        noindex: true,
      });
      res.writeHead(500, headers);
      res.end(body);
    }
  }

  return { handler, pumpJobs, limiter };
}

export const _internals = { parseCookies, cookieHeader, sanitizeNext, parsePriceToCents, createRateLimiter, requestHost, isWorkersDevHost, xRobotsTagForHost, absoluteAppUrl, escapeXml, normalizeUrlPath, sitemapLastmod, buildSitemapXml };
