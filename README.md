# CivicConnect

A Karnataka-focused academic public grievance and civic issue reporting application, with Raichur district as the primary service area.

## Current build mode

The included interface has a **local demonstration mode** that works without third-party credentials. It stores demo complaints in the browser's `localStorage`; the built-in Citizen and Administrator workspace switcher is for local demonstration only. It is not production authentication and local demo records are not shared across devices.

A Supabase PostgreSQL schema, authentication profile trigger, row-level security policies, private media bucket and seed departments are included under `supabase/migrations/`. Production authentication/data integration must be configured and wired before public launch. Never treat the demo workspace switcher as secure role authorization.

## Requirements

- Node.js 20.9 or later
- npm
- A modern browser

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. `.env.local` can remain with placeholder values for local demo mode; do not add secrets to GitHub.

## Demo

- Citizen workspace: open the profile/settings control and choose **Citizen demo**.
- Administrator workspace: open the profile/settings control and choose **Administrator demo**.
- Create a complaint in the citizen workspace; it appears in the local complaint list and administrator workspace in the same browser.
- Change its status from the complaint detail panel in administrator workspace.
- The Karnataka issue map uses OpenStreetMap tiles, district-center locators and a Raichur-focused view. District boundary GeoJSON is fetched from the community dataset at runtime; if unavailable, map markers and the basemap remain available.

Seed complaint entries are clearly demonstration data, not verified reports of current civic problems.

## Supabase setup (production integration prerequisite)

1. Create a Supabase project.
2. Copy the project URL and publishable/anon key into `.env.local` using `.env.example` names.
3. Apply `supabase/migrations/202612050001_initial_schema.sql` using Supabase SQL Editor or Supabase CLI.
4. Configure email authentication and allowed redirect URLs for localhost and your eventual Vercel domain.
5. Create the first administrator through a trusted, one-time SQL operation after signing up the intended admin user. Example (replace the UUID with the verified auth user ID):

```sql
update public.profiles set role='admin' where id='REPLACE-WITH-AUTH-USER-UUID';
```

Do not expose a service-role key in browser code or any `NEXT_PUBLIC_` variable.

**Important:** The current UI is local-demo-backed. Supabase schema and security foundation are supplied, but the UI's sign-in, complaint CRUD, storage upload and live subscriptions still need to be connected to Supabase before treating this as a multi-user production system. The demo role switcher must be removed/disabled for production.

## Map and geographic scope

- Default focus: Raichur district, Karnataka.
- District navigation: the 31 district names represented in the app's district selector and map locator layer.
- The map uses OpenStreetMap tiles and a community-maintained Karnataka district GeoJSON at runtime. Verify dataset boundaries and attribution against official Karnataka GIS / Survey of India data before operational use. The app is an academic project, not a government GIS source.
- Raichur taluk options are included as a starter list: Raichur, Manvi, Sindhanur, Lingasugur and Devadurga. Confirm current administrative naming and boundaries before claiming official coverage.

## Scripts

- `npm run dev` — local development server
- `npm run build` — production build
- `npm run start` — production server
- `npm run typecheck` — TypeScript check
- `npm run lint` — ESLint

## Deployment

Push the project to GitHub, import it into Vercel, add the Supabase environment variables in Vercel Project Settings, deploy, then configure Supabase Auth redirect URLs for the deployed domain. Do not deploy until production authentication and database integration are completed and tested.

## Academic disclaimer

CivicConnect is a student demonstration system. Complaints are not forwarded to any government authority. Do not submit real sensitive personal information or rely on this application for emergency response.
