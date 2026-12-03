# Deploying CropSense to a custom domain

CropSense is a static React SPA plus a Python FastAPI API. That shape maps cleanly onto free
hosting: the SPA is served from a CDN, the API runs as a Python web service.

> **Nothing in this guide has been executed for you.** No domain was purchased, no DNS record
> was changed and no account was created. Every value that depends on your account (Vercel's
> A record, Render's CNAME target) must be copied from the provider's dashboard — the values
> shown as examples below are the providers' documented defaults, not your project's.

---

## 1. Target architecture

```mermaid
flowchart LR
    U[Farmer's browser] -->|HTTPS| CDN[Vercel CDN<br/>cropsense.co.in]
    CDN -->|static files| APP[React SPA]
    APP -->|fetch JSON<br/>VITE_API_BASE_URL| API[Render web service<br/>api.cropsense.co.in]
    API --> DB[(SQLite on the<br/>service filesystem)]
    APP -->|Tesseract.js / pdf.js<br/>runs in the browser| OCR[On-device OCR]
```

| Piece | Where | Why |
| --- | --- | --- |
| Frontend (`frontend/`) | Vercel — static build of `dist/` | Free HTTPS, global CDN, free custom domains, correct SPA rewrites |
| Backend (`backend/`) | Render web service (Python) | Free Python hosting with custom domains and managed TLS |
| Database | SQLite file on the Render instance | No extra service; see the durability warning below |
| OCR | The visitor's browser | No server CPU, no image upload, works on the free plan |
| Weather | Open-Meteo via the backend | Free, keyless |

### Free-tier reality check (verified against the providers' docs, December 2026)

**Vercel Hobby**

- Custom domains and automatic HTTPS are included; up to 50 domains per project.
- Included usage is metered, not unlimited: ~100 GB fast data transfer and 1M CDN requests
  per month. Exceeding limits affects availability until the next cycle.
- Static hosting only — it cannot run the FastAPI backend.

**Render Hobby workspace**

- Free web services support **custom domains and managed TLS**.
- The Hobby workspace includes **2 custom domains**; extra ones cost about $0.25/month each.
- Free instance: 0.1 CPU / 512 MB, **spins down after 15 idle minutes** and takes about a
  minute to wake. 750 instance hours per workspace per month (enough for one always-on
  service).
- Render may restart a free service at any time.
- **No persistent disk on the free plan** (disks are a paid-instance feature). The SQLite file
  lives on ephemeral storage: saved recommendations and any imported market prices are lost on
  redeploy or restart.
- Free Render Postgres expires after 30 days, so it is not a durable free option either.

**Consequence:** the deployment below is excellent for a demo, evaluation or portfolio link.
For real farmer data, move to a paid instance with a disk, or migrate the database to managed
PostgreSQL (that needs the `psycopg` driver added and the API re-tested — it is **not**
included in this repository).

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

**Recommendation for an India-focused platform:** `cropsense.in`. It is the most trustworthy
name for Indian farmers and the best for local SEO, but it is registered until
November 2028 — a broker/owner approach may cost far more than a new registration. If that is
not worth it, register **`cropsense.co.in`** (India identity, normally cheap) or
**`mycropsense.in`**. Use `.tech` or `.app` only if the brand matters more than the
country association.

Buying steps (any registrar — Cloudflare Registrar, GoDaddy, Namecheap, BigRock):

1. Create/lock in an account and search the name.
2. Register for at least one year; enable auto-renew and WHOIS privacy.
3. Do **not** buy hosting from the registrar — Vercel and Render host this app.
4. Keep the registrar's DNS panel open; steps 5–7 add records there.

The rest of this guide uses `cropsense.co.in` as the example domain and
`api.cropsense.co.in` for the API. Substitute your own name everywhere.

---

## 3. Deploy the backend to Render

1. Push the repository to GitHub (already done: `main`).
2. In the Render Dashboard: **New → Web Service**, connect the repository.
3. Settings:
   - **Name:** `cropsense-api` (this becomes `cropsense-api.onrender.com`)
   - **Region:** Singapore (closest to India) or Frankfurt
   - **Root Directory:** `backend`
   - **Runtime:** Python
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type:** Free
   - **Health Check Path:** `/api/health`
4. Environment variables (Render → Environment):

   | Key | Value |
   | --- | --- |
   | `PYTHON_VERSION` | `3.12.7` |
   | `CORS_ORIGINS` | `https://cropsense.co.in,https://www.cropsense.co.in` |
   | `MARKET_STALE_DAYS` | `7` |

   Leave `DATABASE_URL` unset to use the SQLite file inside the service.
5. Deploy, then verify the service directly:

   ```bash
   curl https://cropsense-api.onrender.com/api/health
   curl "https://cropsense-api.onrender.com/api/market-prices/coverage"
   ```

   The first call may take ~50 seconds if the free instance was asleep.

The repository also contains `render.yaml`, so **New → Blueprint** can create the same service
from the file; it will prompt for `CORS_ORIGINS` and `DATABASE_URL`.

### Optional: load market prices

The free instance has no persistent disk, so import prices only for a demo and expect them to
disappear on the next deploy. From a machine that has the dataset:

```bash
cd backend
python scripts/import_market_data.py --parquet-dir data/raw/parquet --since 2026-01-01 --replace
```

then upload the resulting `backend/cropsense.db` to the service (a paid disk is required to
keep it). Without prices, the market page shows its empty state — the rest of the app is
unaffected.

---

## 4. Deploy the frontend to Vercel

1. Vercel Dashboard: **Add New → Project**, import the same repository.
2. Configure:
   - **Framework Preset:** Vite (auto-detected)
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Environment variable:

   | Key | Value |
   | --- | --- |
   | `VITE_API_BASE_URL` | `https://api.cropsense.co.in/api` |

   Use the Render URL (`https://cropsense-api.onrender.com/api`) until the API domain is live.
   Vite inlines this at build time — **redeploy after changing it.**
4. Deploy and open the `*.vercel.app` URL. Sign-in is not used, so there are no callback URLs
   to register.

`frontend/vercel.json` already provides the SPA rewrite (so `/market` and `/scan` work on a
direct visit or refresh) and stops the service worker from being cached.

---

## 5. Connect the domain to Vercel (frontend)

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

---

## 6. Connect the API subdomain to Render (optional but recommended)

Using a subdomain keeps cookies/CORS simple and hides the `onrender.com` address.

1. Render → `cropsense-api` → **Settings → Custom Domains → Add Custom Domain** →
   `api.cropsense.co.in`.
2. Render displays the target to point at — it is the service hostname:

   | Type | Name | Value |
   | --- | --- | --- |
   | `CNAME` | `api` | `cropsense-api.onrender.com` (use the value Render shows) |

   A CNAME is correct here: `api` is a subdomain, not an apex.
3. Add the record at the registrar and click **Verify** in Render. Managed TLS is issued
   automatically; Render also redirects HTTP to HTTPS.
4. Update the frontend environment variable on Vercel to
   `https://api.cropsense.co.in/api`, then **redeploy** the frontend so the new value is baked
   into the bundle.
5. Update `CORS_ORIGINS` on Render to include the final site origin, then let the service
   restart.

---

## 7. CORS and environment checklist

| Where | Variable | Production value |
| --- | --- | --- |
| Render | `CORS_ORIGINS` | `https://cropsense.co.in,https://www.cropsense.co.in` |
| Vercel | `VITE_API_BASE_URL` | `https://api.cropsense.co.in/api` |

- The API rejects any origin not listed, so both the apex and `www` host must be present while
  the redirect settles.
- No authentication exists in the app, so there are no OAuth callback URLs to configure.
- `.env` files are git-ignored; set these values in the dashboards, never in the repository.

---

## 8. Verification checklist

Run these after DNS and TLS are active.

```bash
# 1. API health through the custom subdomain
curl -s https://api.cropsense.co.in/api/health

# 2. CORS preflight from the site origin (expect 200 and the matching allow-origin header)
curl -i -X OPTIONS https://api.cropsense.co.in/api/recommendations \
  -H "Origin: https://cropsense.co.in" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type"

# 3. A blocked origin is a good sign (no allow-origin header for unknown origins)
curl -i -X OPTIONS https://api.cropsense.co.in/api/recommendations \
  -H "Origin: https://example.com" -H "Access-Control-Request-Method: POST"

# 4. SPA deep link is served (must be 200 HTML, not 404)
curl -sI https://cropsense.co.in/market | head -1

# 5. HTTPS certificate is valid for both hosts
curl -sI https://www.cropsense.co.in | head -1
```

In a real browser (camera needs HTTPS, so use the custom domain — not a LAN IP):

1. Landing page loads over HTTPS; tab title reads “CropSense — Smart Farming. Better
   Decisions.”, logo and footer show CropSense, no mixed-content warnings.
2. `/dashboard` and `/market` open on a hard refresh (SPA rewrite works).
3. **Scan → Open camera** prompts for permission and shows the live preview (HTTPS makes
   `getUserMedia` available); capture a page, then upload an image and a multi-page PDF.
4. OCR fills the review screen; confirm and continue into the wizard.
5. Submit a recommendation and open it from History (this writes to SQLite — remember it is
   ephemeral on the free plan).
6. Market page: with prices imported, filters and the trend chart work; without them, the
   empty state appears (not an error).
7. Weather for a district returns current conditions.
8. At 390 px width, no horizontal scrolling; switch to Kannada/Hindi/Tamil/Telugu.
9. Browser console shows no CORS or mixed-content errors.

---

## 9. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Browser console: “blocked by CORS policy” | Site origin missing from `CORS_ORIGINS` | Add both apex and `www` origins on Render, save, retry |
| Frontend calls `127.0.0.1:8000` in production | `VITE_API_BASE_URL` missing at build time | Set it on Vercel and redeploy |
| First request takes ~1 minute | Free Render spin-down | Expected; open the site before a demo, or upgrade |
| “Invalid Configuration” on the domain | A/CNAME does not match the project card | Replace with the exact value Vercel shows |
| Camera button shows the HTTPS message | Page served over plain HTTP | Use the HTTPS custom domain |
| Data disappeared after a deploy | Ephemeral SQLite on the free plan | Re-import, or move to a paid disk/managed database |
| `404` on `/market` refresh | SPA rewrite missing | Keep `frontend/vercel.json`; set output dir to `dist` |
| PDF OCR fails after 20 s | pdf.js worker blocked by network | Check the PDF worker asset and the network tab |

---

## 10. Costs, stated plainly

| Item | Free path | When you would pay |
| --- | --- | --- |
| Domain | — | Any registration (~₹700–1,500/yr for `.co.in`/`.in`; `.app`/`.tech` similar) |
| Vercel Hobby | Included domain + HTTPS, 100 GB transfer | Pro plan for team/commercial usage beyond limits |
| Render free web service | Included, sleeps when idle | Paid instance for always-on, more RAM, persistent disk |
| Extra custom domains on Render | 2 included | ~$0.25/month each beyond 2 |
| Database | SQLite on the instance (ephemeral) | Paid disk, or a managed Postgres plan |

No step in this guide requires a payment card except domain registration.
