# Deploying CropSense

CropSense is a static React SPA plus a Python FastAPI API. Both ship together in **one Vercel
project** as two [services](https://vercel.com/docs/services): the API answers `/api/*`, the SPA
answers everything else, and both sit behind one domain.

> **Nothing in this guide has been executed for you.** No domain was purchased, no DNS record
> was changed and no account was created. Every value that depends on your account (Vercel's
> A record and CNAME target) must be copied from the provider's dashboard — the values shown as
> examples are the providers' documented defaults, not your project's. The local checks in this
> guide were run against `vercel dev --local`; no production deployment has been made.

---

## 1. Target architecture

```mermaid
flowchart LR
    U[Farmer's browser] -->|HTTPS| CDN[Vercel project<br/>cropsense.co.in]
    CDN -->|"/api/*"| API[service: cropsense-api<br/>FastAPI]
    CDN -->|"everything else"| APP[service: frontend<br/>static dist/]
    APP -->|same-origin fetch<br/>/api/*| CDN
    API --> DB[(SQLite in /tmp<br/>per instance, ephemeral)]
    API -->|weather| OM[Open-Meteo<br/>external, keyless]
    APP -->|Tesseract.js / pdf.js<br/>in the browser| OCR[On-device OCR]
```

| Piece | Where | Why |
| --- | --- | --- |
| Frontend (`frontend/`) | Vercel service `frontend`, root `frontend` | Static build of `dist/`, CDN-served, SPA rewrites and cache headers in the root `vercel.json` |
| Backend (`backend/`) | Vercel service `cropsense-api`, root `backend`, framework `fastapi` | Same deployment and domain as the SPA, so the browser calls `/api` with no CORS |
| Database | SQLite under `/tmp` inside the function | Zero extra services; see the durability warning below |
| OCR | The visitor's browser | No server CPU, no image upload |
| Weather | Open-Meteo, called by the API | Free, keyless |

### How routing is wired

The repository root `vercel.json` is the single source of truth:

| File | Role |
| --- | --- |
| `vercel.json` (root) | `services` + the public routing table. The only Vercel config in the repository |

Each service's build command, output directory, rewrites and headers sit inside its `services`
entry in that one file, so nothing is duplicated. Section 7 explains what a standalone frontend
project needs instead.

```jsonc
{
  "services": {
    "cropsense-api": { "root": "backend", "framework": "fastapi" },
    "frontend": {
      "root": "frontend",
      "framework": "vite",
      "buildCommand": "npm run build",
      "outputDirectory": "dist",
      "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }], // SPA fallback
      "headers": [ /* /sw.js no-cache, /index.html no-cache, /assets/* immutable */ ]
    }
  },
  "rewrites": [
    { "source": "/api/(.*)", "destination": { "service": "cropsense-api" } },
    { "source": "/(.*)",     "destination": { "service": "frontend" } }
  ]
}
```

| Request | Handled by | The service sees |
| --- | --- | --- |
| `GET /market` | `frontend` | `/market` → rewritten to `/index.html`, the SPA boots |
| `GET /assets/index-*.js` | `frontend` | the real file (Vercel checks the filesystem before rewrites) |
| `GET /api/health` | `cropsense-api` | `/api/health`, unchanged |
| `POST /api/recommendations` | `cropsense-api` | `/api/recommendations`, unchanged |

Two consequences worth knowing:

- **No API base URL is configured anywhere.** `frontend/src/lib/api.js` uses
  `import.meta.env.VITE_API_BASE_URL` when set, and otherwise `http://127.0.0.1:8000/api` in dev
  and the same-origin `/api` in a production build. Both services share one origin, so the web
  app's calls never leave the site and no CORS preflight happens. The Android build is the
  exception: it runs on Capacitor's own origin and calls the API cross-origin (§5).
- **No service bindings are declared.** The only cross-service call is browser → API, and
  browser code cannot read runtime bindings. The API itself calls nothing but Open-Meteo.

### Free-tier reality check (Vercel Hobby, verified December 2026)

- Services are in **beta on all plans**; each service builds separately and shares the
  deployment's domain, Firewall and deployment protection.
- Each service is billed and limited like Vercel Functions (Active CPU, memory, invocation
  duration) with Fluid compute. A slow OCR-sized Python request still has a function limit.
- Hobby usage is metered, not unlimited (roughly 100 GB fast data transfer and 1M CDN requests
  per month). Exceeding it affects availability until the next cycle.
- **There is no persistent disk.** The function bundle is read-only and only `/tmp` is writable,
  which is why `backend/app/config.py` moves the SQLite file to `/tmp` when `VERCEL` is set.

**Consequence:** fine for a demo, evaluation or portfolio link. `/tmp` is per instance and
cleared on cold start, so saved recommendations and imported market prices disappear; two
instances do not share a database. For real farmer data, set `DATABASE_URL` to a managed
Postgres (§5): `psycopg` is already in `backend/requirements.txt`, `backend/app/database.py`
maps bare `postgres://` / `postgresql://` URLs to it and applies serverless pool settings, and
the schema is created on first request. The market-price importer writes to whatever
`DATABASE_URL` points at, so the same script fills that Postgres (§3).

---

## 2. Choose and register the domain

The three preferred names were checked against the registries (RDAP) on 3 December 2026:

| Domain | Registry result | Registered | Expires | Registrar |
| --- | --- | --- | --- | --- |
| `cropsense.in` | registered | 2025-11-06 | 2028-11-06 | GoDaddy |
| `cropsense.tech` | registered | 2025-03-03 | 2027-03-03 | Namify |
| `cropsense.app` | registered | 2026-04-30 | 2027-04-30 | Name.com |

All three are taken. Registry lookups for these names returned no record (i.e. likely
available, confirm at a registrar before paying):

| Domain | Note |
| --- | --- |
| `cropsense.co.in` | Closest India-specific option; `.co.in` is administered by NIXI |
| `mycropsense.in` | Keeps the `.in` ccTLD |
| `getcropsense.com` | `.com`, strongest for international recognition |
| `cropsense.farm` | Descriptive agricultural TLD |
| `cropsense.ag` | Short agricultural TLD |

**Recommendation for an India-focused platform:** `cropsense.in` is the most trustworthy name
for Indian farmers and the best for local SEO, but it is registered until November 2028 — a
broker/owner approach may cost far more than a new registration. If that is not worth it,
register **`cropsense.co.in`** (India identity, normally cheap) or **`mycropsense.in`**. Use
`.tech` or `.app` only if the brand matters more than the country association.

Buying steps (any registrar — Cloudflare Registrar, GoDaddy, Namecheap, BigRock):

1. Create/lock in an account and search the name.
2. Register for at least one year; enable auto-renew and WHOIS privacy.
3. Do **not** buy hosting from the registrar — Vercel hosts this app.
4. Keep the registrar's DNS panel open; §6 adds the records there.

The rest of this guide uses `cropsense.co.in` as the example domain. Substitute your own name
everywhere.

---

## 3. Deploy the single project to Vercel

1. Push the repository to GitHub (already done: `main`).
2. Vercel Dashboard: **Add New → Project**, import the repository.
3. Configure — the important part is the **root**:
   - **Root Directory:** leave it empty (the repository root). `vercel.json` describes both
     services by their own `root`; if this is set to `frontend`, the services block is ignored
     and you get only the SPA.
   - **Framework Preset: Services.** A project builds its `services` only when this is selected
     and `vercel.json` has a `services` key. If the detected default (Vite) stays selected, the
     `services` block is ignored: you get the SPA alone and `/api/*` answers with `index.html`
     instead of JSON.
   - **Build Command / Output Directory:** leave empty; they come from the `frontend` service.
     Project-level build settings do not apply when `services` is present — each service owns
     its own settings.
   - If the dropdown has no **Services** entry, deploy with the default, then set
     **Project → Settings → Build and Deployment → Framework Preset → Services**, save, and
     redeploy from **Deployments → ⋯ → Redeploy**.
4. Environment variables: **none are required**. Optional ones are in §5.
5. Deploy. The build runs `npm install` + `npm run build` in `frontend/` and installs
   `backend/requirements.txt` for the API service.
6. Verify the `*.vercel.app` URL before touching DNS:

   ```bash
   curl -s https://<project>.vercel.app/api/health
   # {"status":"ok","database":"ok","version":"0.2.0","crops_available":15,...}

   curl -s https://<project>.vercel.app/api/market-prices/coverage
   # {"records":0,"earliest_date":null,...} on a fresh deployment

   curl -sI https://<project>.vercel.app/market | head -1   # 200, HTML
   ```

   If `/api/health` answers with HTML instead of JSON, the Framework Preset is not `Services`,
   or the Root Directory is set to `frontend`. Fix that, then redeploy.

### Optional: load market prices

The importer is a local script that writes whatever database `DATABASE_URL` points at. A
services deployment gives you no shell inside the function, so run the import from your own
machine with `DATABASE_URL` pointing at the durable database. With that set, the rows stay put
across cold starts and every instance reads the same prices.

```bash
cd backend
python scripts/import_market_data.py --parquet-dir data/raw/parquet --since 2026-01-01 --replace
```

The dataset is not in the repository (`backend/data/raw/` is git-ignored), so place the
per-year Parquet files there first, or pass `--csv-dir` / `--zip`. Parquet mode needs pyarrow,
which is not in `requirements.txt` because the deployed API never reads Parquet:
`pip install -r requirements-import.txt`. The statements are portable:
named binds, a stage table whose key columns are never `NULL`, `CAST(... AS NUMERIC)` before
`ROUND`, and a `price_date` cast that is added only for Postgres.

Without prices the market page shows its empty state — the rest of the app is unaffected.

### Known limitation: interactive API docs

FastAPI serves `/docs`, `/redoc` and `/openapi.json` at the root, but the catch-all rewrite
hands every non-`/api` path to the SPA, so those URLs show the app instead of the API docs.
The API is fully usable; if you want the docs public, mount them under the API prefix (for
example `FastAPI(openapi_url="/api/openapi.json", docs_url="/api/docs")`).

---

## 4. Run the services locally

```bash
vercel dev --local     # -L; no Vercel login or link needed
```

or, for the plain app without Vercel routing:

```bash
cd backend && uvicorn app.main:app --reload        # http://127.0.0.1:8000
cd frontend && npm run dev                         # http://127.0.0.1:5173
```

`vercel dev` starts both services on one port and gives FastAPI a writable database. Expect one
difference from production: the `frontend` service is proxied to the **Vite dev server**, not
to `dist/`, so there is no static file layer to check first and every path — including
`/assets/*.js` and `/favicon.svg` — comes back as the HTML shell. Vercel gives the filesystem
precedence before rewrites in a deployment, so assets and the SPA fallback both behave
correctly there; to check static files locally, use `npm run build && npm run preview` in
`frontend/`.

On Windows, `vercel dev` needs to create directory symlinks in its builder cache the first time
it runs; without Developer Mode that fails with `EPERM: operation not permitted, symlink`. Turn
on **Settings → System → For developers → Developer Mode** (or run it from WSL/macOS/Linux).

---

## 5. Environment variables

| Where | Variable | Needed | Value |
| --- | --- | --- | --- |
| Vercel project | `MARKET_STALE_DAYS` | No | `7` (the default) |
| Vercel project | `DATABASE_URL` | No | Leave unset for `/tmp` SQLite; set a Postgres URL for durable storage — use the provider's pooled string, e.g. `postgresql://user:password@<project>-pooler.<region>.provider/<db>?sslmode=require`. Bare `postgres://` and `postgresql://` URLs are accepted |
| Vercel project | `CORS_ORIGINS` | Only for Android | The web app is same-origin and needs nothing. An Android build runs on Capacitor's default origin `https://localhost` and calls this API cross-origin, so set `CORS_ORIGINS=https://localhost` (add `https://<your-domain>` too if another origin calls the API) before shipping an app build |
| Vercel project | `VITE_API_BASE_URL` | No | Do **not** set it here — the production build already uses same-origin `/api` |

Settings that are required only by the standalone frontend project in §7:
`VITE_API_BASE_URL` on that project's Vercel settings, and `CORS_ORIGINS` on the API host.

The API service's Python version is pinned by `backend/.python-version` (`3.12`, one of the
3.12/3.13/3.14 versions Vercel currently offers). Without that file Vercel follows its platform
default — 3.12 today — which can move under you. Change the pin there rather than with a
`PYTHON_VERSION` variable, which only Render reads (§7).

`.env` files are git-ignored; set values in the dashboards, never in the repository.
`backend/.env.example` documents the shape of each one.

For local runs the backend reads `backend/.env` itself, so the API and the scripts see a value
there without exporting it; an exported variable still wins. A key that is misspelled
(`DATABASE_URI`, `POSTGRES_URL`) or a `DATABASE_URL` with no value stops startup with an error
that names the file. An `.env` with no `DATABASE_URL` line prints a one-line
warning and uses the local SQLite file, so the fallback is never silent.

With `DATABASE_URL` set, tables are created by `init_db()` on the first request, so a fresh
Postgres database needs no migration step. Connections are checked before use and server-side
prepared statements are disabled, which is what PgBouncer-style pooled endpoints require.
SQLite remains the default for local runs and the test suite.

---

## 6. Connect the domain

1. Vercel → your project → **Settings → Domains → Add**.
2. Add `cropsense.co.in` **and** `www.cropsense.co.in` (add both; Vercel redirects one to the
   other once you pick a primary).
3. Vercel shows the exact records to create. For an apex domain it is an **A record**, and the
   IP is specific to your project:

   | Type | Name | Value |
   | --- | --- | --- |
   | `A` | `@` (apex) | the IP shown on your project's domain card — commonly `76.76.21.21`, but newer projects may show a different address such as `216.198.79.1` |
   | `CNAME` | `www` | the target shown on the card, e.g. `<project-hash>.vercel-dns-017.com` |

   Copy from the card, not from any guide: verification checks the exact value your project
   expects, and a stale IP leaves the domain in "Invalid Configuration".
4. Add the records at your registrar's DNS panel. Delete any parking A/CNAME records on `@`
   and `www` first.
5. Back in Vercel, click **Refresh**/**Verify**. Status becomes **Valid Configuration** once
   DNS propagates (minutes, up to 48 hours).
6. HTTPS: Vercel issues and renews the certificate automatically after verification — no
   action needed. The padlock appearing on `https://cropsense.co.in` is the confirmation.
7. **www redirect:** in the Domains list choose your primary (e.g. `cropsense.co.in`) and set
   the other domain to redirect to it. Vercel then answers `www` with a 308 to the apex.

There is no separate API hostname to configure: the API is `https://cropsense.co.in/api`, so
`api.cropsense.co.in` is unnecessary in this setup.

---

## 7. Standalone frontend project (alternative, still supported)

If you would rather host the SPA as its own Vercel project — the layout this repository used
before services — the API needs a separate host; `render.yaml` is a Render Blueprint for exactly
that. That project does not read the root `vercel.json`, so it needs a small config of its own
(step 4).

1. Vercel: **Add New → Project** → import the repository.
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite (auto-detected)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Set one environment variable, because this build no longer shares an origin with the API:

   | Key | Value |
   | --- | --- |
   | `VITE_API_BASE_URL` | `https://<api-host>/api` |

   Vite inlines this at build time — **redeploy after changing it**, and note that Android
   builds need the same variable pointing at the deployed API (see the README).
3. On the API host, allow the site's origin (both apex and `www` while a redirect settles):

   ```bash
   CORS_ORIGINS=https://cropsense.co.in,https://www.cropsense.co.in
   ```

4. Add `frontend/vercel.json` for that project only. The Vite preset supplies the build command
   and output directory, but Vercel does not infer that this is a single-page app, so it needs
   the catch-all rewrite and the cache headers:

   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }],
     "headers": [
       { "source": "/sw.js", "headers": [{ "key": "Cache-Control", "value": "no-cache, no-store, must-revalidate" }] },
       { "source": "/index.html", "headers": [{ "key": "Cache-Control", "value": "no-cache" }] },
       { "source": "/assets/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] }
     ]
   }
   ```

   Without the rewrite, `/market` and `/scan` return 404 on a direct visit or a refresh. Without
   the `/sw.js` header the CDN can serve an old service worker for up to an hour. Delete this
   file again if you go back to the services layout, which sets the same rules in the root
   `vercel.json`.
5. Render, for the API: **New → Blueprint** with `render.yaml`, or **New → Web Service** with
   root `backend`, build `pip install -r requirements.txt`, start
   `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, health check `/api/health`, plus
   `PYTHON_VERSION=3.12.7` and `MARKET_STALE_DAYS=7`. A free instance sleeps after 15 idle
   minutes and takes about a minute to wake, has no persistent disk (SQLite is lost on
   restart), and includes two custom domains.

In this layout the browser makes cross-origin requests, so CORS is load-bearing: any blocked
origin is rejected and the console shows "blocked by CORS policy".

---

## 8. Verification checklist

Against the deployed services project:

```bash
# 1. API health through the site (must be JSON, not the SPA)
curl -s https://cropsense.co.in/api/health

# 2. A second API route
curl -s https://cropsense.co.in/api/market-prices/coverage

# 3. An unknown API path must 404 as JSON from FastAPI, not fall back to the SPA
curl -s -o /dev/null -w "%{http_code} %{content_type}\n" https://cropsense.co.in/api/nope

# 4. SPA deep link is served (200 HTML, not 404)
curl -sI https://cropsense.co.in/market | head -1

# 5. A hashed asset is real JavaScript (this is what the SPA fallback must not swallow).
#    Copy a filename from /assets/ in the deployed index.html.
curl -sI https://cropsense.co.in/assets/index-<hash>.js | grep -i content-type

# 6. HTTPS certificate is valid for both hosts
curl -sI https://www.cropsense.co.in | head -1
```

In a real browser (camera needs HTTPS, so use the custom domain — not a LAN IP):

1. Landing page loads over HTTPS; tab title reads “CropSense — Smart Farming. Better
   Decisions.”, logo and footer show CropSense, no mixed-content warnings.
2. `/dashboard` and `/market` open on a hard refresh (SPA rewrite works).
3. **Scan → Open camera** prompts for permission and shows the live preview (HTTPS makes
   `getUserMedia` available); capture a page, then upload an image and a multi-page PDF.
4. OCR fills the review screen; confirm and continue into the wizard.
5. Submit a recommendation and open it from History (this writes to `/tmp` SQLite — it does not
   survive a cold start).
6. Market page: with prices present, filters and the trend chart work; without them, the empty
   state appears (not an error).
7. Weather for a district returns current conditions.
8. At 390 px width, no horizontal scrolling; switch to Kannada/Hindi/Tamil/Telugu.
9. Browser console shows no errors, and the Network tab shows `/api/*` calls to the same
   origin (no CORS preflights).

---

## 9. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `/market` refresh is a 404 | The `frontend` service has no SPA rewrite, or `outputDirectory` does not point at `dist` | Restore `rewrites` and `outputDirectory` in the `frontend` service and redeploy |
| The page loads but every `/api/*` call 404s | Project Root Directory is `frontend`, so `services` was ignored and the SPA project answers `/api` itself | Clear the project Root Directory (repository root) and redeploy |
| `/api/health` returns the SPA's HTML or a frontend 404 | The `/api/(.*)` rewrite is missing or ordered after the catch-all | Put it first in the top-level `rewrites` array |
| `/assets/*.js` returns `text/html` from `vercel dev` only | `vercel dev` proxies the Vite service to the dev server, which has no static layer | Expected locally; check with `npm run build && npm run preview`, or against a deployment |
| `/docs` shows the app | Interactive docs sit outside `/api` and the catch-all belongs to the SPA | Mount them under `/api` (see §3) or use a local server |
| Data disappeared after a while | SQLite lives in `/tmp`, per instance, wiped on cold start | Nothing to restore: recreate it, or move the database to durable storage (§1) |
| Frontend calls `127.0.0.1:8000` in production | `VITE_API_BASE_URL` is set to a local address in the project's environment and Vite inlined it at build time; a production build cannot fall back to the dev port on its own | Remove the variable and redeploy (the services build needs no base URL) |
| `EPERM ... symlink` when starting `vercel dev` (Windows) | Builder cache needs symlinks | Enable Developer Mode, or use WSL/macOS/Linux |
| First request is slow | Cold start of the Python function | Expected; warm it before a demo |
| “Invalid Configuration” on the domain | A/CNAME does not match the project card | Replace with the exact value Vercel shows |
| Camera button shows the HTTPS message | Page served over plain HTTP | Use the HTTPS custom domain |
| PDF OCR fails after 20 s | pdf.js worker blocked by the network | Check the worker asset and the network tab |
| “blocked by CORS policy” | A cross-origin caller is missing from `CORS_ORIGINS` — the Android build (`https://localhost`) or, in the standalone layout, the site origin | Add that exact origin, scheme included, and restart the API |

---

## 10. Costs, stated plainly

| Item | Free path | When you would pay |
| --- | --- | --- |
| Domain | — | Any registration (~₹700–1,500/yr for `.co.in`/`.in`; `.app`/`.tech` similar) |
| Vercel Hobby | One project, two services, custom domain, HTTPS, ~100 GB transfer | Pro plan for team/commercial usage or higher limits |
| Database | SQLite in `/tmp` (ephemeral, per instance) | A managed Postgres or equivalent for durable data |
| Standalone API host (optional) | Render free web service (sleeps when idle, no disk) | Paid instance for always-on compute and a persistent disk |

No step in this guide requires a payment card except domain registration.
