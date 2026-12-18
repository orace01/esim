import { loadConfig, loadEnvFiles, validateRuntimeConfig } from './config.js';
import { openDb } from './db.js';
import { createApp } from './app.js';
import { logger } from './lib/logger.js';
import { createSupplier } from './integrations/supplier/index.js';
import { createPaymentProvider } from './integrations/payment/index.js';
import { assertCatalogAllowedInProduction } from './services/catalog.js';
import { seedDemo } from '../scripts/seed-demo.js';

export function createRuntime({ autoSeedDemo = false } = {}) {
  loadEnvFiles();
  const config = loadConfig();
  const errors = validateRuntimeConfig(config);
  if (errors.length) {
    for (const error of errors) logger.error('config.invalid', { message: error });
    throw Object.assign(new Error('Configuration invalide'), { code: 'INVALID_CONFIG', errors });
  }
  const db = openDb(config.databasePath);
  try {
    if (
      autoSeedDemo &&
      !config.production &&
      config.paymentProvider === 'fixture' &&
      config.supplierProvider === 'fixture'
    ) {
      const count = db.prepare('SELECT COUNT(*) AS n FROM destinations').get().n;
      if (count === 0) {
        seedDemo(db);
        logger.info('catalog.demo_autoseeded', { destinations: 12 });
      }
    }
    assertCatalogAllowedInProduction(db, config);
  } catch (error) {
    db.close();
    throw error;
  }
  const supplier = createSupplier(config);
  const paymentProvider = createPaymentProvider(config);
  const app = createApp({ config, db, supplier, paymentProvider });
  return { config, db, supplier, paymentProvider, app };
}
