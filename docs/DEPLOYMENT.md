# Deploying CropSense on Vercel (free)

CropSense is a static React app plus a Python FastAPI API. This guide puts both in **one Vercel
project** on the free Hobby plan and gives you one `*.vercel.app` address. No domain is bought
and no card is needed. The market prices live in a free Neon Postgres, so they survive restarts.

> **State of this guide:** no Vercel project and no Neon database exist yet. Follow the steps
> below; each one says what you should see. Nothing here was executed for you.

Run every command from the repository root unless a step says otherwise.

---

## 1. What you get

| Piece | Where it runs | Notes |
| --- | --- | --- |
| Frontend (`frontend/`) | Vercel service `frontend` | Static build of `dist/`, served by the CDN |
| API (`backend/`) | Vercel service `cropsense-api` | Answers `/api/*` on the same address, so the browser needs no CORS |
| Prices and saved reports | Neon Postgres (free) | Stays after a restart and is shared by every instance |
| OCR | The visitor's browser | No server CPU, no image upload |
| Weather | Open-Meteo, called by the API | Free, no key |

The root `vercel.json` is the only Vercel config. It defines both services and the routing:

| Request | Goes to |
| --- | --- |
| `GET /api/health` | `cropsense-api`, path unchanged |
| `GET /market` | `frontend`, rewritten to `/index.html`, the app boots |
| `GET /assets/index-*.js` | `frontend`, the real file |

No API address is configured anywhere. In a production build the app calls `/api` on its own
address, so the calls never leave the site.

---

## 2. Step 1 — Create the free database

The API works with no database, but it then uses SQLite in `/tmp`, which is wiped on every cold
start. Prices would disappear. Neon's free plan avoids that.

1. Open <https://neon.com> and sign up with GitHub or email. Choose **Free**. No card.
2. Create a project named `cropsense`. Pick the region closest to your users, for example AWS
   `ap-south-1` (Mumbai).
3. On the project page open **Connect** and switch on **Pooled connection**. Copy the full
   string. It looks like:
   ```
   postgresql://user:password@ep-xxx-pooler.ap-south-1.aws.neon.tech/neondb?sslmode=require
   ```
   The `-pooler` in the host matters. Vercel needs the pooled string.
4. Create `backend/.env` with one line:
   ```
   DATABASE_URL=<the pooled string>
   ```
   No quotes, no spaces around `=`. The file is git-ignored and is never uploaded.

   Do not paste this string into a chat, a commit or a screenshot. The password is a secret. If
   you lose it, reset it in Neon and update both places.

Tables are created on first use, so a new database needs no migration step.

### If you edit `.env` by hand

The API reads `backend/.env` itself, and an exported variable still wins. A misspelled key such
as `DATABASE_URI` stops startup with an error that names the file. A file with no
`DATABASE_URL` prints one warning and uses the local SQLite file, so the fallback is never
silent.

---

## 3. Step 2 — Load the market prices once

The importer is a local script. It writes to whatever `DATABASE_URL` points at, so with
`backend/.env` in place it fills your Neon database. You never need to run it again unless the
data changes.

```bash
cd backend
.venv/Scripts/python.exe -m pip install -r requirements-import.txt   # adds pyarrow
.venv/Scripts/python.exe scripts/import_market_data.py \
  --parquet-dir data/raw/parquet --since 2026-01-01 --replace
```

Expect about 8 seconds and these lines:

```
Target database: postgresql://…@…-pooler.…neon.tech/neondb
Rows inserted : 118413
```

Check it:

```bash
cd backend
.venv/Scripts/python.exe -c "from app.database import engine; from sqlalchemy import text; \
print(engine.connect().execute(text('select count(*) from market_prices')).scalar())"
# 118413

curl -s http://127.0.0.1:8000/api/market-prices/coverage
# records 118413, dates 2026-01-01 to 2026-04-20
```

The Parquet files are not in the repository (`backend/data/raw/` is git-ignored). Put
`mandi_daily_2025.parquet` and `mandi_daily_2026.parquet` there first, or pass `--csv-dir` /
`--zip` with the Kaggle CSV download instead. Parquet mode needs `pyarrow`, which lives in
`requirements-import.txt` because the deployed API never reads Parquet; without it the script
stops with a message that names that file.

The statements are portable: named binds, a stage table, `CAST(... AS NUMERIC)` before `ROUND`,
and a date cast that is added only for Postgres.

---

## 4. Step 3 — Create the Vercel project

1. Open <https://vercel.com> and sign up with GitHub. Keep the **Hobby** plan.
2. **Add New → Project** → import `krishna-sys120/BasicCropRecommendation`. If the repo is not
   listed, use **Adjust GitHub App Permissions** and allow access to it.
3. On the configure screen set only this:
   - **Root Directory:** leave it **empty** (the repository root). Do not choose `frontend`.
   - **Framework Preset:** choose **Services**.
   - **Build Command**, **Output Directory:** leave both empty. Each service owns its settings.
   - **Environment Variables:** none yet, see step 4.
4. Click **Deploy**. The frontend runs `npm install` + `npm run build`; the API installs
   `backend/requirements.txt`. Expect about two minutes.
5. Copy the address from the dashboard, for example
   `https://basic-crop-recommendation-abc1.vercel.app`.

Why the preset matters: a project builds its `services` only when the preset is **Services** and
`vercel.json` has a `services` key. With the detected default (Vite) you get the SPA alone and
`/api/*` returns `index.html` instead of JSON. If the dropdown has no **Services** entry, deploy
with the default, then set **Settings → Build and Deployment → Framework Preset → Services**,
save, and use **Deployments → ⋯ → Redeploy**.

---

## 5. Step 4 — Give Vercel the database address

1. Project → **Settings → Environment Variables** → **Add**:
   - Name: `DATABASE_URL`
   - Value: the same pooled Neon string
   - Environments: **Production** and **Preview**
2. Save, then **Deployments → ⋯ → Redeploy**. A variable change only reaches a new deployment.

The API pins Python with `backend/.python-version` (`3.12`). Change that file rather than a
`PYTHON_VERSION` variable — only Render reads that one.

| Variable | Needed | Value |
| --- | --- | --- |
| `DATABASE_URL` | Yes, for durable prices | The pooled Postgres string |
| `MARKET_STALE_DAYS` | No | `7` (the default): prices older than this are flagged stale |
| `CORS_ORIGINS` | Only for the Android app | `https://localhost`; the web app is same-origin and needs nothing |
| `VITE_API_BASE_URL` | **No** | Do not set it here; the build already calls `/api` on the same address |

`.env` files are git-ignored. Set values in the dashboard, never in the repository.

---

## 6. Step 5 — Check it

With your own address in place:

```bash
curl -s https://<project>.vercel.app/api/health
# {"status":"ok","database":"ok","version":"0.2.0","crops_available":15,...}

curl -s https://<project>.vercel.app/api/market-prices/coverage
# records 118413, dates 2026-01-01 to 2026-04-20, 29 states, 2677 markets

curl -sI https://<project>.vercel.app/market | head -1       # 200, HTML
curl -s -o /dev/null -w "%{http_code} %{content_type}\n" \
  https://<project>.vercel.app/api/nope                       # 404 application/json
```

Then open the address on your phone and on the desktop:

1. Landing page loads over HTTPS.
2. `/dashboard` and `/market` open on a hard refresh, not only through a link from the home page.
3. `/market` shows prices with the trend chart, not the empty state. An empty state means the
   import went to a different database than the deployment uses.
4. Weather for a district returns data.
5. The app switches between English, Kannada, Hindi, Tamil and Telugu.
6. The browser console shows no errors, and `/api/*` calls go to the same address.

Use the `https://` address, not a LAN IP: the camera and the install prompt need HTTPS.

---

## 7. What the free plan does and does not do

- **Services are in beta on all plans.** Each service builds on its own and shares the
  deployment's address and protection.
- **Usage is metered.** Roughly 100 GB fast data transfer and 1M CDN requests per month on
  Hobby. Go over it and the site is limited until the next cycle.
- **No persistent disk.** Only `/tmp` is writable, which is why `DATABASE_URL` matters. Without
  it, saved recommendations and prices vanish on a cold start and two instances do not share a
  database.
- **First request is slow.** The Python function has a cold start. Warm the site before a demo.
- **Neon sleeps too.** An idle free project pauses; the first query after that takes a moment.
- **Interactive API docs are hidden.** FastAPI serves `/docs` at the root, but the catch-all
  rewrite hands every non-`/api` path to the app, so `/docs` shows the site. The API still works.
  To publish the docs, mount them under `/api` in `backend/app/main.py`.

Fine for a demo, an evaluation or a portfolio link. For real farmer data, keep the Postgres and
move to a paid plan only when traffic needs it.

---

## 8. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `/api/health` returns HTML or the app | Framework Preset is not **Services**, or Root Directory is `frontend` | Fix the setting, then redeploy |
| Page loads, every `/api/*` call 404s | Same cause as above: the services block was ignored | Clear the root directory and redeploy |
| `/market` refresh is a 404 | The `frontend` service lost its SPA rewrite or `outputDirectory` | Restore both in `vercel.json` and redeploy |
| `/market` shows the empty state | Prices are in another database, or the import never ran | Check `/api/market-prices/coverage`, then rerun the import with the Vercel `DATABASE_URL` |
| Prices vanished after a while | `DATABASE_URL` is unset, so the API is on `/tmp` SQLite | Set the variable for Production and Preview, then redeploy |
| Startup fails with a message about `.env` | A misspelled key, or `DATABASE_URL` with no value | Fix the line in `backend/.env`; the message names the file |
| Camera shows an HTTPS message | The page is on plain HTTP | Use the `https://` address |
| Frontend calls `127.0.0.1:8000` in production | `VITE_API_BASE_URL` is set in the project and was inlined at build time | Remove it and redeploy |
| “blocked by CORS policy” from the Android app | `https://localhost` is not in `CORS_ORIGINS` | Add that exact origin and redeploy |
| `EPERM ... symlink` from `vercel dev` on Windows | The builder cache needs symlinks | Turn on **Settings → System → For developers → Developer Mode** |

---

## 9. Alternatives

These are not part of the plan above. Use them only if you need them.

### 9.1 Your own domain

The `*.vercel.app` address is free and works everywhere. A domain is optional and costs money
(a `.co.in` or `.in` is about ₹700–1,500 a year).

1. Buy the name at any registrar. Do not buy hosting there.
2. Vercel → **Settings → Domains → Add**, add `example.in` and `www.example.in`.
3. Copy the exact records Vercel shows and add them at the registrar. For an apex domain that is
   an **A record**; the address is specific to your project (commonly `76.76.21.21`, newer
   projects may show `216.198.79.1`). For `www` it is a **CNAME** shown on the card.
4. Delete old parking records first, then click **Refresh** in Vercel. HTTPS is issued
   automatically once the status reads **Valid Configuration**.
5. Pick one name as primary; the other redirects to it.

There is no separate API host: the API is `https://example.in/api`.

### 9.2 A separate frontend project and a Render API

Use this only if you cannot use services. It needs two hosts and CORS.

1. Vercel: **Add New → Project**, Root Directory `frontend`, preset **Vite**, build
   `npm run build`, output `dist`.
2. Set `VITE_API_BASE_URL=https://<api-host>/api` on that project. Vite inlines it, so redeploy
   after any change. The Android build needs the same value.
3. Add `frontend/vercel.json` for that project only. The Vite preset does not know this is a
   single-page app:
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
   Without the rewrite, `/market` and `/scan` return 404 on a direct visit. Delete the file again
   if you return to the services layout, which sets the same rules in the root `vercel.json`.
4. API on Render: **New → Blueprint** with `render.yaml`, or **New → Web Service** with root
   `backend`, build `pip install -r requirements.txt`, start
   `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, health check `/api/health`, and
   `PYTHON_VERSION=3.12.7`.
5. Set `CORS_ORIGINS` on the API host to the site origins, for example
   `https://example.in,https://www.example.in`.

A free Render instance sleeps after 15 idle minutes and takes about a minute to wake. It has no
persistent disk, so set `DATABASE_URL` there too.

### 9.3 Run everything locally

```bash
vercel dev --local     # both services, one port, no login needed
```

or without Vercel routing, in two terminals:

```bash
cd backend && .venv/Scripts/python.exe -m uvicorn app.main:app --reload   # 127.0.0.1:8000
cd frontend && npm run dev                                               # 127.0.0.1:5173
```

`./dev.sh` starts both and stops both with Ctrl+C.

`vercel dev` proxies the frontend service to the Vite dev server, so in local runs every path
comes back as the HTML shell. That is expected; a real deployment checks the filesystem before
rewrites. Use `npm run build && npm run preview` in `frontend/` when you need to check static
files.

---

## 10. Cost summary

| Item | Free path | When you pay |
| --- | --- | --- |
| Address | `*.vercel.app` | Your own domain, about ₹700–1,500 a year |
| Hosting | Vercel Hobby, one project, two services | Pro plan for team use or higher limits |
| Database | Neon free plan | A larger plan for more storage or always-on compute |
| Weather | Open-Meteo | — |

No step in the main path needs a payment card.
