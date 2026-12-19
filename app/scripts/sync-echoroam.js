import { loadConfig, loadEnvFiles } from '../src/config.js';
import { openDb } from '../src/db-node.js';
import { createEchoRoamSupplier } from '../src/integrations/supplier/echoroam.js';
import { computeEchoRoamSalePriceCents, mapEchoRoamPackages, syncEchoRoamCatalog } from '../src/services/sync-echoroam.js';

export { computeEchoRoamSalePriceCents, mapEchoRoamPackages, syncEchoRoamCatalog };

async function main() {
  loadEnvFiles();
  const config = loadConfig();
  if (!config.echoroamApiKey) {
    console.error('Synchronisation EchoRoam impossible : ECHOROAM_API_KEY manquant.');
    process.exit(1);
  }
  try {
    const parsed = new URL(config.echoroamBaseUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('invalid');
  } catch {
    console.error('Synchronisation EchoRoam impossible : ECHOROAM_BASE_URL invalide.');
    process.exit(1);
  }
  const db = openDb(config.databasePath);
  try {
    const fxMicros = Number(db.prepare("SELECT value FROM settings WHERE key = 'fx_usd_eur_micros'").get()?.value || 920000);
    const supplier = createEchoRoamSupplier(config);
    const plans = await supplier.fetchPlans();
    const stats = syncEchoRoamCatalog(db, plans, { fxUsdEur: fxMicros / 1_000_000, dryRun: process.argv.includes('--dry-run') });
    console.log(JSON.stringify({ event: 'catalog.sync.done', supplier: 'echoroam', ...stats }));
  } catch (error) {
    console.error(JSON.stringify({ event: 'catalog.sync.failed', supplier: 'echoroam', code: error?.code || 'SYNC_FAILED' }));
    process.exitCode = 1;
  } finally {
    db.close();
  }
}

const isMain = process.argv[1] && new URL(`file://${process.argv[1]}`).href === import.meta.url;
if (isMain) {
  main();
}
