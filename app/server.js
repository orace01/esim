import http from 'node:http';
import { loadConfig, loadEnvFiles, validateRuntimeConfig } from './src/config.js';
import { openDb } from './src/db.js';
import { logger } from './src/lib/logger.js';
import { createApp } from './src/app.js';
import { createSupplier } from './src/integrations/supplier/index.js';
import { createPaymentProvider } from './src/integrations/payment/index.js';
import { assertCatalogAllowedInProduction } from './src/services/catalog.js';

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

const isMain = process.argv[1] && new URL(`file://${process.argv[1]}`).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    logger.error('server.fatal', { code: error.code || 'FATAL' });
    process.exit(1);
  });
}
