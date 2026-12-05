import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const sql1 = fs.readFileSync(
  path.join(root, 'supabase/migrations/202612050001_initial_schema.sql'),
  'utf8'
);
const sql2 = fs.readFileSync(
  path.join(root, 'supabase/migrations/202612050002_full_production_schema.sql'),
  'utf8'
);
const allSql = sql1 + '\n' + sql2;

function walkFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walkFiles(full);
    return [full];
  });
}

describe('database schema, RLS policies, and client secret checks', () => {
  it('defines all required normalized tables and views', () => {
    for (const token of [
      'public.profiles',
      'public.complaints',
      'public.complaint_images',
      'public.departments',
      'public.officers',
      'public.assignments',
      'public.status_history',
      'public.comments',
      'public.votes',
      'public.notifications',
      'public.feedback',
      'public.districts',
      'public.taluks',
      'public.activity_logs',
    ]) {
      expect(allSql).toContain(token);
    }
  });

  it('enforces RLS on all base tables and prevents privilege escalation', () => {
    for (const table of [
      'profiles',
      'departments',
      'districts',
      'taluks',
      'officers',
      'assignments',
      'complaints',
      'complaint_images',
      'complaint_status_history',
      'complaint_votes',
      'notifications',
      'feedback',
      'complaint_comments',
      'admin_audit_logs',
    ]) {
      expect(allSql).toContain(`alter table public.${table} enable row level security`);
    }

    expect(allSql).toContain('prevent_role_self_elevation');
    expect(allSql).toContain('public_complaints_feed');
    expect(allSql).toContain('reopen_own_complaint');
    expect(allSql).toContain('mask_complaint_public_coords');
  });

  it('never references service_role keys anywhere in src/', () => {
    const srcFiles = walkFiles(path.join(root, 'src'));
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content.toLowerCase()).not.toContain('service_role');
      expect(content).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
    }
  });

  it('includes bundled GeoJSON files for Karnataka and Raichur', () => {
    const distPath = path.join(root, 'public/geo/karnataka-districts.geojson');
    const talukPath = path.join(root, 'public/geo/raichur-taluks.geojson');
    expect(fs.existsSync(distPath)).toBe(true);
    expect(fs.existsSync(talukPath)).toBe(true);

    const distGeo = JSON.parse(fs.readFileSync(distPath, 'utf8'));
    const talukGeo = JSON.parse(fs.readFileSync(talukPath, 'utf8'));
    expect(distGeo.features.length).toBeGreaterThanOrEqual(27);
    expect(talukGeo.features.length).toBe(5);
  });
});
