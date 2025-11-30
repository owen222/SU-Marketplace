# INF2003-P4_47-ECommerce — SU Marketplace

This repository is a React + Vite e-commerce front-end that integrates with Supabase (Postgres + Edge Functions) and MongoDB (used by Supabase Edge Functions). This manual explains environment setup, configuration, and how to run the app locally and deploy supporting functions.

---

**Contents:**
- Project overview
- Prerequisites
- Environment variables and example `.env`
- Running locally (frontend + functions)
- Deploying to Supabase
- Useful commands
- Troubleshooting

---

**Project Overview**

- Frontend: React + Vite + TypeScript. Uses `@supabase/supabase-js` for Supabase client and invokes Edge Functions for Mongo operations.
- Backend adapters: Supabase database (Postgres) and Supabase Edge Functions (Deno) that talk to MongoDB.
- Directory highlights:
	- `src/` — React app source
	- `src/integrations/supabase/client.ts` — Supabase client, reads `VITE_SUPABASE_*` env vars
	- `src/integrations/mongo/mongoService.ts` — client wrappers that call Supabase Edge Functions (invoke RPC-like functions)
	- `supabase/functions/` — Edge Functions (Deno) used to read/write MongoDB (`mongo-create`, `mongo-read`, etc.)

---

**Prerequisites**

- Node.js (v18+ recommended)
- npm (or pnpm/yarn) — this guide uses `npm`
- A Supabase project (for Postgres, Auth, Edge Functions)
- Supabase CLI (optional but recommended to run and deploy Edge Functions locally)
- A MongoDB instance (Atlas or self-hosted) and its connection string

---

**Install required tools:**

PowerShell example (Windows):

```powershell
# Install Supabase CLI (if you don't have it) — choose an installer from https://supabase.com/docs/guides/cli
# Example using npm (system-wide install may require admin privileges):
npm install -g supabase

# Install project dependencies
npm install
```
---

**Environment variables**

Create a `.env` file at the project root (do NOT commit it). Minimal variables used by the frontend and functions in this repo:

```env
# Frontend (Vite) — required by `src/integrations/supabase/client.ts`
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-public-anon-key

# (Optional) If the project uses server-side service keys for certain scripts/Edge Function local runs
# SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Supabase Edge Functions (set on Supabase Dashboard / or local env) — required by functions that talk to Mongo
MONGODB_URI=mongodb+srv://user:password@cluster0.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB_NAME=your_db_name

# If you use other 3rd-party services, set their keys here as well.
```

Notes:
- The frontend expects `VITE_`-prefixed env vars because Vite statically exposes those during build.
- Edge Functions read `MONGODB_URI` and `MONGODB_DB_NAME` via Deno.env.

---

**Running the frontend locally**

1. Install dependencies (shown earlier)
2. Create `.env` with the variables above.
3. Start dev server:

```powershell
npm run dev
```

Open http://localhost:8080 (or the URL shown in the terminal).

---

**Supabase Edge Functions (local + deploy)**

This repo contains Edge Functions under `supabase/functions/`. Those functions are Deno TypeScript and use the `mongodb` driver to connect to your MongoDB instance.

Local testing (recommended flow):

1. Login and link your Supabase project (one time):

```powershell
supabase login
supabase link --project-ref <your-project-ref>
```

2. To run a single function locally (serve mode), use:

```powershell
# From repo root
supabase functions serve --env .env

# Or serve a specific function folder
supabase functions serve mongo-create --env .env
```

3. From the frontend, the `mongoService` will call the function via `supabase.functions.invoke('mongo-create', ...)`.

---

**Deploy functions to Supabase:**

```powershell
supabase functions deploy mongo-create --project-ref <your-project-ref>
supabase functions deploy mongo-read --project-ref <your-project-ref>
# repeat for other functions (mongo-update, mongo-delete, etc.)
```

Make sure the Supabase project has environment variables set for `MONGODB_URI` and `MONGODB_DB_NAME` (Dashboard → Settings → Environment Variables) so deployed functions can connect to MongoDB.

Deploying and configuration checklist

- Create a Supabase project and get `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Create a MongoDB instance, note the connection string (`MONGODB_URI`) and database name.
- Add `MONGODB_URI` and `MONGODB_DB_NAME` to your deployed Supabase Functions environment via the Supabase Dashboard.
- Deploy Edge Functions with `supabase functions deploy`.

Seeded accounts

- Existing user account records used for development/testing are available in the repository dataset file: `supabase/datasets/users.csv`.
- Admin credentials (convenience account for local/dev only):
	- **email:** `admin@gmail.com`
	- **password:** `admin123`

---

**Useful commands**

- Install deps: `npm install`
- Start dev server: `npm run dev`
- Build: `npm run build`
- Preview production build: `npm run preview`
- Run ESLint: `npm run lint`
- Supabase CLI examples:
	- `supabase login`
	- `supabase link --project-ref <ref>`
	- `supabase functions serve --env .env`
	- `supabase functions deploy <name> --project-ref <ref>`

---

**Troubleshooting**

- If frontend can't reach Supabase: verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are correct and present in `.env`.
- If functions fail to connect to Mongo: verify `MONGODB_URI` and `MONGODB_DB_NAME` are set in function environment (locally and in Supabase Dashboard for deployed functions).
- For function logs, use the Supabase Dashboard → Edge Functions logs, or run `supabase functions serve` locally and watch the console for errors.
