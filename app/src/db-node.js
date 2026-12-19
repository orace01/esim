import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { SCHEMA_SQL } from './generated.js';

const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql');

function schemaForNode() {
  // Le fichier schema.sql reste la source lue par Node (le build généré sert au Worker).
  return fs.readFileSync(schemaPath, 'utf8');
}

export function openDb(databasePath) {
  if (databasePath !== ':memory:') {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  }
  const db = new DatabaseSync(databasePath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  const schema = schemaForNode();
  db.exec(schema);
  return db;
}

export { SCHEMA_SQL };
