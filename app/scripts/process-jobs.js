import { openDb } from '../src/db-node.js';
import { loadConfig, loadEnvFiles, validateRuntimeConfig } from '../src/config.js';
import { createSupplier } from '../src/integrations/supplier/index.js';
import { attemptProvisioning } from '../src/services/provisioning.js';

async function main() {
  loadEnvFiles();
  const config = loadConfig();
  const errors = validateRuntimeConfig(config);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  const db = openDb(config.databasePath);
  const supplier = createSupplier(config);
  const retryFailed = process.argv.includes('--retry-failed');
  const maxAttempts = 3;
  const rows = retryFailed
    ? db.prepare("SELECT * FROM jobs WHERE type = 'provision_esim' AND (status = 'queued' OR (status = 'failed' AND attempts < ?)) ORDER BY created_at ASC LIMIT 50").all(maxAttempts)
    : db.prepare("SELECT * FROM jobs WHERE type = 'provision_esim' AND status = 'queued' ORDER BY created_at ASC LIMIT 50").all();
  const summary = { examined: rows.length, provisioned: 0, failed: 0 };
  for (const job of rows) {
    const result = await attemptProvisioning(db, config, supplier, job.order_id);
    if (result?.status === 'provisioned') summary.provisioned += 1;
    else if (result?.status === 'provision_failed') summary.failed += 1;
  }
  console.log(JSON.stringify({ event: 'jobs.processed', ...summary }));
  db.close();
}

main().catch((error) => {
  console.error(error.code || error.message || 'Erreur');
  process.exit(1);
});
