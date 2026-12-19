import { loadConfig, loadEnvFiles, validateRuntimeConfig } from './config.js';
import { openDb } from './db-node.js';
import { createApp } from './app.js';
import { logger } from './lib/logger.js';
import { getSetting } from './db.js';
import { createSupplier } from './integrations/supplier/index.js';
import { createPaymentProvider } from './integrations/payment/index.js';
import { assertCatalogAllowedInProduction } from './services/catalog.js';
import { syncEchoRoamCatalog } from './services/sync-echoroam.js';
import { seedDemo } from '../scripts/seed-demo.js';

export async function createRuntime({ autoSeedDemo = false } = {}) {
  loadEnvFiles();
  const config = loadConfig();
  const errors = validateRuntimeConfig(config);
  if (errors.length) {
    for (const error of errors) logger.error('config.invalid', { message: error });
    throw Object.assign(new Error('Configuration invalide'), { code: 'INVALID_CONFIG', errors });
  }
  const db = openDb(config.databasePath);
  const supplier = createSupplier(config);
  try {
    if (autoSeedDemo && !config.production) {
      const count = db.prepare('SELECT COUNT(*) AS n FROM destinations').get().n;
      if (count === 0 && config.supplierProvider === 'fixture') {
        seedDemo(db);
        logger.info('catalog.demo_autoseeded', { destinations: 12 });
      } else if (count === 0 && config.supplierProvider === 'echoroam' && config.echoroamApiKey) {
        try {
          const fxMicros = Number(getSetting(db, 'fx_usd_eur_micros', '920000')) || 920000;
          const plans = await supplier.fetchPlans();
          const stats = syncEchoRoamCatalog(db, plans, { fxUsdEur: fxMicros / 1_000_000 });
          logger.info('catalog.echoroam_autosynced', { packages: stats.packagesAvailable, destinations: stats.destinations });
        } catch (error) {
          logger.error('catalog.echoroam_autosync_failed', { code: error?.code || 'SYNC_FAILED' });
        }
      }
    }
    assertCatalogAllowedInProduction(db, config);
  } catch (error) {
    db.close();
    throw error;
  }
  const paymentProvider = createPaymentProvider(config);
  const app = createApp({ config, db, supplier, paymentProvider });
  return { config, db, supplier, paymentProvider, app };
}
