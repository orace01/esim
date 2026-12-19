import { openDb } from '../src/db-node.js';
import { loadConfig, loadEnvFiles, validateRuntimeConfig } from '../src/config.js';
import { createPaymentProvider } from '../src/integrations/payment/index.js';
import { reconcilePendingMepayePayments } from '../src/services/payments.js';

async function main() {
  loadEnvFiles();
  const config = loadConfig();
  const errors = validateRuntimeConfig(config);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  if (config.paymentProvider !== 'mepaye') {
    console.log(JSON.stringify({ event: 'payments.sync_skipped', provider: config.paymentProvider }));
    return;
  }
  const db = openDb(config.databasePath);
  try {
    const provider = createPaymentProvider(config);
    const summary = await reconcilePendingMepayePayments(db, config, provider, { limit: 50 });
    console.log(JSON.stringify({ event: 'payments.mepaye_synced', ...summary }));
  } finally {
    db.close();
  }
}

main().catch((error) => {
  console.error(error.code || error.message || 'Erreur');
  process.exit(1);
});
