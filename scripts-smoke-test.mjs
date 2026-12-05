import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const required = [
  'package.json',
  'README.md',
  'PROJECT-OVERVIEW.md',
  'TESTING.md',
  'DEVELOPMENT_STATUS.md',
  'docs/GEOJSON_SOURCES.md',
  'public/geo/karnataka-districts.geojson',
  'public/geo/raichur-taluks.geojson',
  'supabase/migrations/202612050001_initial_schema.sql',
  'supabase/migrations/202612050002_full_production_schema.sql',
  'src/middleware.ts',
  'src/app/page.tsx',
  'src/app/map/page.tsx',
  'src/app/citizen/report/page.tsx',
  'src/app/citizen/complaints/page.tsx',
  'src/app/admin/page.tsx',
  'src/app/admin/complaints/page.tsx',
  'src/app/globals.css',
  'src/components/CivicMap.tsx',
  'src/lib/store.ts',
  'src/lib/data.ts',
  'src/lib/validation.ts',
];

const missing = required.filter((f) => !fs.existsSync(path.join(root, f)));
if (missing.length) {
  console.error('Missing required files:', missing.join(', '));
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const sql1 = fs.readFileSync(
  path.join(root, 'supabase/migrations/202612050001_initial_schema.sql'),
  'utf8'
);
const sql2 = fs.readFileSync(
  path.join(root, 'supabase/migrations/202612050002_full_production_schema.sql'),
  'utf8'
);
const sql = sql1 + '\n' + sql2;

for (const token of [
  'profiles',
  'complaints',
  'complaint_images',
  'departments',
  'officers',
  'assignments',
  'status_history',
  'comments',
  'votes',
  'notifications',
  'feedback',
  'districts',
  'taluks',
  'activity_logs',
]) {
  if (!sql.includes('public.' + token)) {
    throw new Error('Schema is missing ' + token);
  }
}

if (!pkg.scripts?.build || !pkg.scripts?.dev || !pkg.scripts?.test) {
  throw new Error('Missing required npm scripts');
}

console.log(
  'CivicConnect smoke test passed: all modular App Router pages, GeoJSON files, security helpers, and database migrations are present.'
);
