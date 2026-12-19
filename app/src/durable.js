import { loadConfig, validateRuntimeConfig } from './config.js';
import { audit } from './db.js';
import { createDoDb } from './db-do.js';
import { SCHEMA_DO_SQL } from './generated.js';
import { createApp } from './app.js';
import { logger } from './lib/logger.js';
import { timingSafeEqualStr } from './lib/crypto.js';
import { createSupplier } from './integrations/supplier/index.js';
import { createPaymentProvider } from './integrations/payment/index.js';
import { assertCatalogAllowedInProduction } from './services/catalog.js';
import { seedDemo } from './services/seed-demo.js';
import { normalizeEmail, createUser } from './services/auth.js';
import { reconcilePendingMepayePayments } from './services/payments.js';
import { syncEchoRoamCatalog } from './services/sync-echoroam.js';
import { handleFetchRequest } from './worker-http.js';

function json(status, payload, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders },
  });
}

export class TrekSimDO {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.runtime = null;
    this.initError = null;
    this.catalogSyncPromise = null;
  }

  ensureRuntime() {
    if (this.runtime) return this.runtime;
    if (this.initError) throw this.initError;
    try {
      const config = loadConfig(this.env);
      const errors = validateRuntimeConfig(config);
      if (errors.length) {
        for (const message of errors) logger.error('config.invalid', { message });
        throw Object.assign(new Error('Configuration invalide'), { code: 'INVALID_CONFIG' });
      }
      const db = createDoDb(this.ctx.storage);
      db.exec(SCHEMA_DO_SQL);
      if (config.autoSeedDemo && !config.production && config.supplierProvider === 'fixture') {
        const count = db.prepare('SELECT COUNT(*) AS n FROM destinations').get().n;
        if (count === 0) {
          seedDemo(db);
          logger.info('catalog.demo_autoseeded', { destinations: 12 });
        }
      }
      assertCatalogAllowedInProduction(db, config);
      const supplier = createSupplier(config);
      const paymentProvider = createPaymentProvider(config);
      const background = typeof this.ctx.waitUntil === 'function'
        ? (promise) => this.ctx.waitUntil(promise)
        : null;
      const app = createApp({ config, db, supplier, paymentProvider, background });
      this.runtime = { config, db, supplier, paymentProvider, app };
      return this.runtime;
    } catch (error) {
      this.initError = error;
      throw error;
    }
  }

  async ensureCatalog(rt) {
    if (rt.config.supplierProvider !== 'echoroam' || !rt.config.echoroamApiKey) return;
    const count = rt.db.prepare('SELECT COUNT(*) AS n FROM destinations').get().n;
    if (count > 0) return;
    if (!this.catalogSyncPromise) {
      this.catalogSyncPromise = (async () => {
        try {
          const fxMicros = Number(rt.db.prepare("SELECT value FROM settings WHERE key = 'fx_usd_eur_micros'").get()?.value || 920000);
          const plans = await rt.supplier.fetchPlans();
          const stats = syncEchoRoamCatalog(rt.db, plans, { fxUsdEur: fxMicros / 1_000_000 });
          logger.info('catalog.echoroam_autosynced', { packages: stats.packagesAvailable, destinations: stats.destinations });
        } catch (error) {
          const code = String(error?.code || error?.name || 'SYNC_FAILED').slice(0, 60);
          logger.error('catalog.echoroam_autosync_failed', { code, upstreamStatus: error?.upstreamStatus || null });
          this.catalogSyncPromise = null;
        }
      })();
    }
    await this.catalogSyncPromise;
  }

  async handleBootstrap(request) {
    const expected = String(this.env.ADMIN_BOOTSTRAP_TOKEN || '');
    if (!expected) return new Response('Not Found', { status: 404 });
    const header = String(request.headers.get('authorization') || '');
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token || !timingSafeEqualStr(token, expected)) return json(401, { error: 'unauthorized' });

    const raw = await request.text();
    if (raw.length > 4096) return json(413, { error: 'payload_too_large' });
    let body;
    try { body = JSON.parse(raw || '{}'); } catch { return json(400, { error: 'invalid_json' }); }
    if (!body || typeof body !== 'object') return json(400, { error: 'invalid_json' });

    const rt = this.ensureRuntime();
    const existingAdmins = rt.db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'").get().n;
    if (existingAdmins > 0) return json(409, { error: 'admin_exists' });

    const email = normalizeEmail(body.email);
    const password = String(body.password || '');
    try {
      const user = await createUser(rt.db, { email, password, role: 'admin' });
      audit(rt.db, { actorId: user.id, actorRole: 'admin', action: 'user.admin_bootstrapped', entityType: 'user', entityId: user.id, metadata: { source: 'bootstrap' } });
      logger.info('admin.bootstrapped', { userId: user.id });
      return json(201, { ok: true, user: { id: user.id, email: user.email, role: user.role } });
    } catch (error) {
      const known = ['INVALID_EMAIL', 'INVALID_PASSWORD'];
      if (known.includes(error.code)) return json(400, { error: error.code });
      if (error.code === 'EMAIL_TAKEN') return json(409, { error: 'email_taken' });
      logger.error('admin.bootstrap_failed', { code: error.code || 'ERROR' });
      return json(500, { error: 'bootstrap_failed' });
    }
  }

  async handleCron(pathname) {
    const rt = this.ensureRuntime();
    if (pathname === '/__internal/cron/jobs') {
      await rt.app.pumpJobs();
      return json(200, { ok: true, task: 'jobs' });
    }
    if (pathname === '/__internal/cron/mepaye') {
      if (rt.config.paymentProvider !== 'mepaye') return json(200, { ok: true, task: 'mepaye', skipped: true });
      const summary = await reconcilePendingMepayePayments(rt.db, rt.config, rt.paymentProvider, { limit: 20 });
      if (summary.paid > 0) await rt.app.pumpJobs();
      logger.info('cron.mepaye', summary);
      return json(200, { ok: true, task: 'mepaye', ...summary });
    }
    if (pathname === '/__internal/cron/echoroam') {
      if (rt.config.supplierProvider !== 'echoroam' || !rt.config.echoroamApiKey) {
        return json(200, { ok: true, task: 'echoroam', skipped: true });
      }
      const fxMicros = Number(rt.db.prepare("SELECT value FROM settings WHERE key = 'fx_usd_eur_micros'").get()?.value || 920000);
      const plans = await rt.supplier.fetchPlans();
      const stats = syncEchoRoamCatalog(rt.db, plans, { fxUsdEur: fxMicros / 1_000_000 });
      logger.info('cron.echoroam', stats);
      return json(200, { ok: true, task: 'echoroam', ...stats });
    }
    return json(404, { error: 'not_found' });
  }

  async fetch(request) {
    const url = new URL(request.url);
    try {
      if (url.pathname === '/api/admin/bootstrap' && request.method === 'POST') {
        return await this.handleBootstrap(request);
      }
      if (url.pathname.startsWith('/__internal/cron/') && request.method === 'POST') {
        try {
          return await this.handleCron(url.pathname);
        } catch (error) {
          logger.error('cron.failed', { path: url.pathname, code: error?.code || error?.name || 'ERROR' });
          return json(500, { error: 'cron_failed' });
        }
      }
      const rt = this.ensureRuntime();
      await this.ensureCatalog(rt);
      return await handleFetchRequest(rt.app, request);
    } catch (error) {
      logger.error('worker.request_failed', { path: url.pathname, code: error?.code || error?.name || 'ERROR' });
      return new Response('Service temporairement indisponible.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
  }
}
