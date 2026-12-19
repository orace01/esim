import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const LEGAL_SLUGS = [
  'mentions-legales',
  'cgv',
  'confidentialite',
  'cookies',
  'remboursement',
  'usage-acceptable',
  'dpa',
];

function read(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function stripPragmas(sql) {
  return sql
    .split(/\r?\n/)
    .filter((line) => !/^\s*PRAGMA\b/i.test(line))
    .join('\n')
    .trimStart();
}

function assetVersion(relPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPath))).digest('hex').slice(0, 10);
}

export function buildGenerated() {
  const schemaSql = read('src/schema.sql');
  const legal = {};
  for (const slug of LEGAL_SLUGS) {
    legal[slug] = read(`legal/${slug}.md`);
  }
  const assets = {
    css: assetVersion('public/static/styles.css'),
    js: assetVersion('public/static/app.js'),
  };
  const out = `// Généré par scripts/build-generated.js depuis src/schema.sql, legal/*.md et public/static/*.
// Ne pas modifier à la main : lancer « npm run build:content » après toute mise à jour.

export const SCHEMA_SQL = ${JSON.stringify(schemaSql)};

export const SCHEMA_DO_SQL = ${JSON.stringify(stripPragmas(schemaSql))};

export const LEGAL_CONTENT = ${JSON.stringify(legal, null, 2)};

export const ASSET_VERSIONS = ${JSON.stringify(assets, null, 2)};
`;
  return { out, legal, assets, schemaSql };
}

const isMain = process.argv[1] && new URL(`file://${process.argv[1]}`).href === import.meta.url;
if (isMain) {
  const { out } = buildGenerated();
  fs.writeFileSync(path.join(ROOT, 'src/generated.js'), out, 'utf8');
  console.log(JSON.stringify({ event: 'content.generated', file: 'src/generated.js' }));
}
