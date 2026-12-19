import readline from 'node:readline';
import { openDb } from '../src/db-node.js';
import { loadConfig, loadEnvFiles, validateRuntimeConfig } from '../src/config.js';
import { createUser } from '../src/services/auth.js';
import { audit } from '../src/db.js';

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const onData = (char) => {
      if (char === '\n' || char === '\r' || char === '\u0004') {
        process.stdin.setRawMode(false);
        process.stdin.pause();
        process.stdout.write('\n');
        rl.close();
      } else if (char === '\u0003') {
        process.stdout.write('\n');
        process.exit(130);
      } else {
        readline.clearLine(process.stdout, 0);
        readline.cursorTo(process.stdout, 0);
        process.stdout.write(question);
      }
    };
    process.stdout.write(question);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on('data', onData);
    rl.question(question, (answer) => {
      process.stdin.removeListener('data', onData);
      resolve(answer);
    });
  });
}

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error('Usage : npm run create-admin -- <email>');
    process.exit(1);
  }
  loadEnvFiles();
  const config = loadConfig();
  const errors = validateRuntimeConfig(config);
  if (errors.length) {
    const blocking = errors.filter((e) => !e.includes('Airalo') && !e.includes('Stripe'));
    if (blocking.length) {
      console.error(blocking.join('\n'));
      process.exit(1);
    }
  }
  const db = openDb(config.databasePath);
  const password = await askHidden('Mot de passe administrateur (10 caractères minimum, non affiché) : ');
  const confirm = await askHidden('Confirmer le mot de passe : ');
  if (password !== confirm) {
    console.error('Les mots de passe ne correspondent pas.');
    process.exit(1);
  }
  const user = await createUser(db, { email, password, role: 'admin' });
  audit(db, { actorRole: 'cli', action: 'user.admin_created', entityType: 'user', entityId: user.id, metadata: { role: 'admin' } });
  console.log(JSON.stringify({ event: 'admin.created', email: user.email, role: user.role }));
  db.close();
}

main().catch((error) => {
  console.error(error.code === 'EMAIL_TAKEN' ? 'Un compte existe déjà pour cet e-mail.' : (error.message || 'Erreur'));
  process.exit(1);
});
