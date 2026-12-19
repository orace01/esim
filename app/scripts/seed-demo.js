import { DEMO_DESTINATIONS, DEMO_PACKAGE_BLUEPRINTS, seedDemo } from '../src/services/seed-demo.js';
import { openDb } from '../src/db-node.js';
import { loadConfig, loadEnvFiles, validateRuntimeConfig } from '../src/config.js';

export { DEMO_DESTINATIONS, DEMO_PACKAGE_BLUEPRINTS, seedDemo };

const isMain = process.argv[1] && new URL(`file://${process.argv[1]}`).href === import.meta.url && !process.env.VERCEL;
if (isMain) {
  loadEnvFiles();
  const config = loadConfig();
  if (config.production) {
    console.error('Refus : le catalogue de démonstration ne doit pas être chargé en production.');
    process.exit(1);
  }
  const errors = validateRuntimeConfig(config);
  if (errors.length && !errors.every((e) => e.includes('Airalo') || e.includes('Stripe'))) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  const db = openDb(config.databasePath);
  const result = seedDemo(db);
  console.log(JSON.stringify({ event: 'seed.demo.done', ...result }));
  db.close();
}
