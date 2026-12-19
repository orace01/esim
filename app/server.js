import http from 'node:http';
import { loadConfig, loadEnvFiles, validateRuntimeConfig } from './src/config.js';
import { openDb } from './src/db-node.js';
import { logger } from './src/lib/logger.js';
import { createApp } from './src/app.js';
import { createSupplier } from './src/integrations/supplier/index.js';
import { createPaymentProvider } from './src/integrations/payment/index.js';
import { assertCatalogAllowedInProduction } from './src/services/catalog.js';
import { createRuntime } from './src/runtime.js';

export function buildServer({ config, db }) {
  const supplier = createSupplier(config);
  const paymentProvider = createPaymentProvider(config);
  const app = createApp({ config, db, supplier, paymentProvider });
  const server = http.createServer(app.handler);
  return { server, app };
}

async function main() {
  loadEnvFiles();
  const config = loadConfig();
  const errors = validateRuntimeConfig(config);
  if (errors.length) {
    for (const error of errors) logger.error('config.invalid', { message: error });
    process.exit(1);
  }
  const db = openDb(config.databasePath);
  try {
    assertCatalogAllowedInProduction(db, config);
  } catch (error) {
    logger.error('catalog.invalid_for_production', { code: error.code || 'CATALOG_ERROR' });
    db.close();
    process.exit(1);
  }
  const { server, app } = buildServer({ config, db });
  const timer = setInterval(() => { app.pumpJobs(); }, 5000);
  timer.unref();
  server.listen(config.port, () => {
    logger.info('server.started', { port: config.port, appEnv: config.appEnv, paymentProvider: config.paymentProvider, supplierProvider: config.supplierProvider });
  });
  const shutdown = (signal) => {
    logger.info('server.stopping', { signal });
    clearInterval(timer);
    server.close(() => {
      try { db.close(); } catch { /* ignore */ }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

async function handleEchoRoamRelay(req, res) {
  const relayToken = process.env.ECHOROAM_RELAY_TOKEN || '';
  const apiKey = process.env.ECHOROAM_API_KEY || '';
  const json = (status, payload) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(payload));
  };
  if (!relayToken || !apiKey || req.headers['x-relay-token'] !== relayToken) {
    json(401, { error: 'unauthorized' });
    return;
  }
  const method = req.method || 'GET';
  if (!['GET', 'POST'].includes(method)) {
    json(405, { error: 'method_not_allowed' });
    return;
  }
  try {
    const url = new URL(req.url || '/', 'http://relay.internal');
    const suffix = url.pathname.slice('/api/relay/echoroam'.length) || '/';
    let decoded = suffix;
    try { decoded = decodeURIComponent(suffix); } catch { json(400, { error: 'invalid_path' }); return; }
    if (/(^|\/)\.\.(\/|$)/.test(decoded)) {
      json(400, { error: 'invalid_path' });
      return;
    }
    const target = `https://echoroam.com/api/open/v1${decoded.startsWith('/') ? decoded : `/${decoded}`}${url.search}`;
    let body;
    if (method !== 'GET') {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      body = Buffer.concat(chunks);
    }
    const upstream = await fetch(target, {
      method,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'User-Agent': 'TrekSIM/1.0 (+https://esim-gamma-drab.vercel.app)',
        ...(body && body.length ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body && body.length ? { body } : {}),
      signal: AbortSignal.timeout(30000),
    });
    const text = await upstream.text();
    res.writeHead(upstream.status, {
      'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(text);
  } catch (error) {
    json(502, { error: 'relay_failed', code: error?.code || error?.name || 'ERROR' });
  }
}

let serverlessRuntime = null;

function getServerlessRuntime() {
  if (!serverlessRuntime) {
    serverlessRuntime = Promise.resolve()
      .then(() => createRuntime({ autoSeedDemo: true }))
      .catch((error) => {
        serverlessRuntime = null;
        throw error;
      });
  }
  return serverlessRuntime;
}

export default async function handler(req, res) {
  try {
    const pathname = new URL(req.url || '/', 'http://internal.local').pathname;
    if (pathname === '/api/relay/echoroam' || pathname.startsWith('/api/relay/echoroam/')) {
      await handleEchoRoamRelay(req, res);
      return;
    }
    const runtime = await getServerlessRuntime();
    await runtime.app.handler(req, res);
  } catch (error) {
    logger.error('serverless.request_failed', { code: error.code || 'SERVERLESS_ERROR' });
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('Service temporairement indisponible.');
    } else {
      res.end();
    }
  }
}

const isMain = process.argv[1] && new URL(`file://${process.argv[1]}`).href === import.meta.url;
if (isMain && !process.env.VERCEL) {
  main().catch((error) => {
    logger.error('server.fatal', { code: error.code || 'FATAL' });
    process.exit(1);
  });
}
