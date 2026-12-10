# CropSense — Smart Crop Recommendation System for Farmers

**Smart Farming. Better Decisions.**

CropSense is a farmer-friendly agricultural platform that helps farmers make informed crop
selection decisions using soil analysis, camera-based agricultural report scanning, rule-based
crop recommendations and agricultural market price references. A soil test report and local
climate become a transparent, ranked crop shortlist, alongside recorded mandi prices,
cultivation guidance, weather and a printable report — in five Indian languages.

[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![SQLite](https://img.shields.io/badge/Database-SQLite-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 📲 Download CropSense

Access CropSense on your device and get smarter agricultural recommendations, soil report
scanning and market price information wherever you go.

### 🤖 Android app

[![Android APK](https://img.shields.io/badge/Android%20APK-download-green?logo=android&logoColor=white)](https://github.com/krishna-sys120/BasicCropRecommendation/releases/latest/download/app-release.apk)

**Install:** [app-release.apk](https://github.com/krishna-sys120/BasicCropRecommendation/releases/latest/download/app-release.apk)
— the signed build, attached to the latest release by the
[Android APKs](.github/workflows/android-apk.yml) workflow. Use this one: it is signed with this
project's release key, upgrades over an earlier release install, and needs Android 8.0+ with
"install unknown apps" allowed. The same release also carries
[app-debug.apk](https://github.com/krishna-sys120/BasicCropRecommendation/releases/latest/download/app-debug.apk)
for testing — it has the Android debug signature, so a phone will not install it over the release
build (or the reverse) without uninstalling first. Both links start working once a `v*` tag has
been pushed and that build has finished; until then, build locally with the steps below.

CropSense ships a [Capacitor](https://capacitorjs.com) Android project in `frontend/android/`.
It loads the same production build of this frontend — the same screens, rules and API calls —
and only adds the native shell (launcher icon, splash, camera permission, safe-area insets).
App behaviour is unchanged.

#### Build the APK

| Requirement | Version |
| --- | --- |
| Node.js | 24+ (Capacitor 9 minimum) |
| Android Studio | 2026.1.4 or newer — it bundles the JDK the build needs |
| Android SDK | Platform 37.0 and Build-Tools 36.0.0 (installed from Android Studio's SDK Manager; the same package ids the CI workflow installs) |

```bash
cd frontend
npm install
npm run android:sync    # vite build + cap sync android
npm run android:apk     # -> android/app/build/outputs/apk/debug/app-debug.apk
```

- `npm run android:open` opens the project in Android Studio.
- `npm run android:bundle` produces a release `.aab`; signing it needs your own keystore
  (`*.jks` / `*.keystore` are git-ignored).

Point the app at a running API before building, since the URL is baked into the web bundle:

```bash
# phone build against the deployed API (same host, /api prefix)
VITE_API_BASE_URL=https://<your-domain>/api npm run android:apk

# emulator against a laptop backend (debug builds allow cleartext to these hosts only)
VITE_API_BASE_URL=http://10.0.2.2:8000/api npm run android:apk
```

For a USB device instead of the emulator, run `adb reverse tcp:8000 tcp:8000` and build with
`VITE_API_BASE_URL=http://127.0.0.1:8000/api`. An Android build must always set the variable:
the web bundle's default in a production build is the same-origin `/api`, which is correct on
the web host but has no API behind it inside the app. Release builds only permit HTTPS.

Those calls come from Capacitor's default `https://localhost` origin, so the deployed API
only answers them when its `CORS_ORIGINS` lists that origin (see the deployment guide).

#### Publish a build from GitHub

Pushing a tag builds the APK on a GitHub runner and attaches it to the matching release:

```bash
git tag v0.1.0 && git push origin v0.1.0
```

The tag also names the app: `v0.1.0` becomes versionName `0.1.0` and versionCode `100`
(`major*10000 + minor*100 + patch`), so each release is a separate install in Settings → Apps
and a phone refuses an older build instead of keeping it. Tags must be
`v<major>.<minor>.<patch>` with every part below 100, or the run stops before it builds;
a manual workflow run, which has no tag, builds `0.0.0-dev.<run number>` instead.

The workflow reads the API URL from the repository variable `VITE_API_BASE_URL`
(Settings → Secrets and variables → Actions → Variables, e.g. `https://<your-domain>/api`) and
fails with an explicit message rather than shipping an app whose API calls go nowhere. Every run
also keeps both APKs as workflow artifacts.

The release APK is signed with a keystore you own, supplied as repository secrets under
**Settings → Secrets and variables → Actions → Secrets**:

| Secret | Value |
| --- | --- |
| `KEYSTORE_BASE64` | the whole `.jks` file, base64-encoded (`base64 -w0 release.jks`) |
| `KEYSTORE_PASSWORD` | the keystore password |
| `KEY_ALIAS` | the key alias inside it |
| `KEY_PASSWORD` | that key's password |

Create the keystore once and keep it somewhere safe — every future release must be signed with
the same key, or installed apps cannot be upgraded:

```bash
keytool -genkeypair -v -keystore release.jks -alias cropsense \
  -keyalg RSA -keysize 2048 -validity 10000
```

Without those secrets the workflow stops at its "Check release signing secrets" step rather than
publishing an unsigned APK. `*.jks` / `*.keystore` are git-ignored, and CI deletes the decoded
keystore after building. A Play Store build still needs `npm run android:bundle` and your own
keystore.

### 🌐 Web app

![Web app](https://img.shields.io/badge/Web%20app-Deploy%20free%20on%20Vercel-blue?logo=vercel&logoColor=white)

**Open CropSense Web App** — no public address yet; deploy your own in about ten minutes.

CropSense has no public address yet. You can run it locally with the
[installation steps](#installation-and-setup-windows-11), or follow
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) to put it on a free `*.vercel.app` address with a free
Neon Postgres. No domain is bought and no card is needed.

---

## Table of Contents

- [Download CropSense](#-download-cropsense)
- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [How the System Works](#how-the-system-works)
- [Datasets and Data Sources](#datasets-and-data-sources)
- [Project Directory Structure](#project-directory-structure)
- [Screenshots](#screenshots)
- [Installation and Setup (Windows 11)](#installation-and-setup-windows-11)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Rule-Based Recommendation Methodology](#rule-based-recommendation-methodology)
- [Market Price Module](#market-price-module)
- [OCR Scanning Module](#ocr-scanning-module)
- [Multilingual Support](#multilingual-support)
- [Deployment](#deployment)
- [Testing](#testing)
- [Limitations](#limitations)
- [Future Enhancements](#future-enhancements)
- [Contribution Guidelines](#contribution-guidelines)
- [License](#license)
- [Acknowledgements](#acknowledgements)

---

## Project Overview

### The problem

A farmer decides which crop to sow using a soil health card, last season's experience and
word of mouth. Soil cards report nitrogen, phosphorus, potassium, pH, electrical
conductivity and organic carbon as printed numbers, but they do not say *"this soil suits
ragi better than cotton this season."* Extension officers are few, and the advice a farmer
does receive is rarely tied to the mandi price of the crop being recommended.

### What this application does

CropSense closes that gap with three connected pieces:

1. **A readable input path.** A farmer photographs or uploads a soil health card (image or
   PDF). The text is recognised on the device, the numbers are extracted and shown for
   correction, and nothing is applied until the farmer confirms it.
2. **A transparent recommendation.** Eight measurable factors — rainfall, temperature,
   soil pH, N, P, K, humidity and soil texture — are compared against documented
   requirement ranges for fifteen crops. Each crop gets a weighted compatibility score,
   a per-factor breakdown, the reasons it matched and the limitations that held it back.
3. **The market context.** Recorded mandi prices for the recommended crops can be compared
   across markets, filtered by state and district, and charted over time — always with the
   market, district, date and dataset source attached to every row.

Everything runs locally: a React frontend, a FastAPI backend and a SQLite file. There is no
paid API, no account, and no machine-learning model to justify.

### Why it matters

Crop choice is one of the few high-leverage decisions a small farmer makes each season, and
it is usually made with incomplete information. Showing *why* a crop scored well — "rainfall
800 mm is inside the 450–900 mm range for groundnut" — lets a farmer disagree with the tool
using their own knowledge instead of accepting a black box. Reading the soil card
automatically removes the transcription errors that make manual entry unreliable, and
putting the mandi price next to the recommendation connects agronomy to the income decision.

---

## Key Features

Everything listed below is implemented in this repository. Where something is partial or
absent, it is marked explicitly.

### Soil report scanning and OCR

| # | Feature | Status |
| --- | --- | --- |
| 1 | Camera-based report capture (`getUserMedia`, rear camera preferred, document guide, multi-page) | Implemented |
| 2 | Image upload fallback (JPG/PNG, multiple files) | Implemented |
| 3 | PDF upload, rendered page by page (up to 5 pages) | Implemented |
| 4 | On-device OCR with Tesseract.js — the photo never leaves the browser | Implemented |
| 5 | Extraction of N, P, K, pH, EC and organic carbon, with units | Implemented |
| 6 | Suspicious-value flagging and "not detected" for missing values (never zero) | Implemented |
| 7 | Editable extracted values with required-field validation | Implemented |
| 8 | Explicit farmer confirmation before values enter the form | Implemented |

### Recommendation

| # | Feature | Status |
| --- | --- | --- |
| 9 | Rule-based compatibility engine over 8 weighted factors and 15 crops | Implemented |
| 10 | Ranked shortlist — the API returns the **top 5** crops (not 3) | Implemented |
| 11 | Per-factor scores, reasons, limitations and improvement suggestions | Implemented |
| 12 | Structured explanation codes localised in the frontend | Implemented |
| 13 | Saved recommendations and history (`/history`) | Implemented |

### Market prices

| # | Feature | Status |
| --- | --- | --- |
| 14 | Mandi price comparison across crops, markets, states and districts | Implemented |
| 15 | Minimum, maximum and modal price per quintal | Implemented |
| 16 | State and district filtering from data that actually exists | Implemented |
| 17 | Historical price chart (hand-written SVG, no chart dependency) | Implemented |
| 18 | Explicit "historical, not live" labelling, staleness flag and dataset date | Implemented |
| 19 | Honest empty state when no rows match the filters | Implemented |

### Guidance, weather and reports

| # | Feature | Status |
| --- | --- | --- |
| 20 | Cultivation guidance for all 15 crops (sowing window, seed rate, spacing, irrigation interval, critical stages) | Implemented |
| 21 | Fertiliser and irrigation notes derived from the farmer's own N/P/K/pH values against crop ranges | Implemented |
| 22 | Weather: current conditions and a 7-day outlook via Open-Meteo (free, no key) | Implemented |
| 23 | Weather-to-wizard prefill (temperature, humidity, rainfall, district) | Implemented |
| 24 | Printable report page — the browser's "Save as PDF" produces the document | Implemented (print dialog) |
| 25 | Installable PWA shell with offline fallback page | Implemented (cache-first shell) |

### Languages

| # | Feature | Status |
| --- | --- | --- |
| 26 | English, Kannada, Hindi, Tamil, Telugu with an in-app selector | Implemented |
| 27 | Every new UI string localised; 677 keys checked for parity across all five files | Implemented |

**Not implemented:** live mandi price feeds, farmer login/accounts, SMS or WhatsApp
delivery, yield prediction, and image-based disease detection. See
[Future Enhancements](#future-enhancements).

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend framework | React 18.3, React Router 6.28 |
| Build tool | Vite 5.4 (`@vitejs/plugin-react`) |
| Styling | Tailwind CSS 3.4, PostCSS, Autoprefixer |
| Animation | Framer Motion 11 |
| Icons | Lucide React |
| OCR | Tesseract.js 7 (WebAssembly Tesseract, runs in the browser) |
| PDF rendering | pdfjs-dist 4 |
| Charting | Hand-written inline SVG (`PriceTrendChart.jsx`) — no chart library |
| Internationalisation | i18next 27 + react-i18next 18 |
| Backend framework | FastAPI (Python), Uvicorn |
| Validation | Pydantic v2 |
| ORM / database | SQLAlchemy 2 with SQLite |
| HTTP client (backend) | httpx (weather proxy) |
| Data processing | pandas + pyarrow, used only by the offline import script |
| Testing | pytest + FastAPI `TestClient` (httpx) |
| External API | Open-Meteo (geocoding + forecast, no key, no paid tier) |

Languages in the codebase: JavaScript/JSX (frontend), Python (backend and import script),
CSS (Tailwind), JSON (translations and web manifests).

---

## System Architecture

```mermaid
flowchart TD
    F[Farmer] -->|browser| UI[React frontend<br/>Vite + Tailwind + i18n]
    UI -->|getUserMedia / file input| CAP[Camera or image / PDF upload]
    CAP -->|Tesseract.js + pdfjs-dist<br/>on the device| TXT[Recognised text]
    TXT -->|POST /api/ocr/parse<br/>text only, no image| PARSE[OCR structuring service]
    PARSE -->|values + flags per field| REV[Farmer review and confirmation]
    REV -->|prefilled wizard| WIZ[Wizard: soil + climate]
    WIZ -->|POST /api/recommendations| API[FastAPI backend]
    API --> ENG[Rule-based scoring engine<br/>8 weighted factors]
    ENG --> DB[(SQLite<br/>soil_reports, recommendations,<br/>recommended_crops)]
    API --> MK[(market_prices)]
    DB --> RES[Ranked crops + factors +<br/>limitations + guidance]
    MK --> RES
    OM[Open-Meteo] -->|GET /api/weather| API
    RES --> RESULT[Results dashboard<br/>printable report]
    RESULT --> F
```

The frontend is a static SPA; the backend owns all persistence and scoring. The only
network calls the browser makes are to `http://127.0.0.1:8000/api` (configurable) — OCR runs
entirely in the browser, and weather is proxied by the backend so the provider name and
observation time travel with the data.

---

## How the System Works

### 1. Report scanning and OCR

`ScanReport.jsx` opens a full-screen camera (`CameraCapture.jsx`) or a file picker. Camera
capture requests `facingMode: { ideal: 'environment' }` and draws the frame to a canvas at
the stream's native resolution. Images are read with `FileReader`; PDFs are rendered page by
page with `pdfjs-dist` (maximum five pages, with a notice when a PDF is longer).

Camera failure is never a dead end: permission denied, no camera, an insecure origin (the
browser hides `getUserMedia` on plain HTTP), and "camera busy" each produce a specific
localised message plus the upload fallback.

### 2. Agricultural parameter extraction

`recognisePages()` in `frontend/src/lib/ocr.js` runs one Tesseract worker over every page and
joins the text. Large frames are downscaled to 2200 px wide first, which keeps recognition
fast on phones.

Only the text is sent to `POST /api/ocr/parse`. `backend/app/services/ocr.py` looks for label
synonyms ("available nitrogen", "N", "phosphorus"/"P2O5", "potassium"/"K2O", "pH",
"EC"/"conductivity", "organic carbon"/"OC"), strips chemical formulae so `P2O5` is not read as
`P205`, prefers a value after a separator, converts ppm to kg/ha, and marks values outside
plausible ranges as suspicious. A field it cannot find stays `detected: false` — it is never
filled with zero.

### 3. Farmer verification

The review screen shows every extracted field with its value, unit, confidence and the source
line it was read from. All fields are editable; nitrogen, phosphorus, potassium and pH are
required. The wizard cannot receive anything until the "I checked these values" box is
ticked, and the confirmation resets if any value is edited.

### 4. Rule-based crop recommendation

The 8 values are POSTed to `/api/recommendations`. `services/scoring.py` scores each of the
15 crops factor by factor, and `services/recommendation_service.py` persists the soil report,
the recommendation and the five ranked crops in one transaction. The response contains the
score, the weight, the target range and the contribution of every factor.

### 5. Market price retrieval

`GET /api/market-prices/compare?crops=...` returns, for each crop, the latest recorded row per
mandi with min/max/modal prices, plus the overall latest date for the crop. Filters only
offer states and districts that exist in the database (`/market-prices/locations`), so an
empty result always means "no recorded rows for this filter", not a broken query.

### 6. Historical price comparison

`/api/market-prices/trends` aggregates daily min/max/modal prices for one crop over 1–60
months, optionally scoped to a state or district. The chart is drawn from that series as an
inline SVG so it inherits the app's theme and needs no charting dependency.

### 7. Multilingual interface

`i18next` loads one JSON file per language. Components call `t('namespace:key')` and never
hold English strings. The backend deliberately sends explanation *codes*
(`{"code":"outside","params":{"factor":"ph","value":8.4,"low":5.5,"high":7}}`) rather than
sentences, and `frontend/src/lib/localize.js` renders them in the active language.

### Data flow summary

| Step | Origin | Destination | Payload |
| --- | --- | --- | --- |
| Recognise text | Browser (Tesseract.js) | Browser | `{ text, confidence, pageCount }` |
| Structure values | Browser | `POST /api/ocr/parse` | `{ text, pages }` |
| Confirm values | Browser state | Browser state | editable field map |
| Score crops | Browser | `POST /api/recommendations` | soil + climate values |
| Read result | Browser | `GET /api/recommendations/{id}` | ranked crops, factors, guidance |
| Compare prices | Browser | `GET /api/market-prices/compare` | rows per crop and mandi |
| Weather | Backend | Open-Meteo | geocode + forecast |

---

## Datasets and Data Sources

### 1. Crop Recommendation Dataset

- **Link:** <https://www.kaggle.com/datasets/atharvaingle/crop-recommendation-dataset>
- **Purpose:** the classic N, P, K, temperature, humidity, pH, rainfall → crop table used as
  a sanity reference when compiling requirement ranges.
- **Relevant columns:** `N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`, `label`.
- **How it is used here:** *reference only.* It is not read at runtime and is not shipped.
  The ranges the engine actually uses live in `backend/app/data/crops.py` and were compiled
  from public extension guidance; the dataset was used to cross-check that the ranges were
  not wildly out of line.
- **Processing:** none in this repository — there is no loader for it.

### 2. Daily Commodity Prices India

- **Link:** <https://www.kaggle.com/datasets/khandelwalmanas/daily-commodity-prices-india>
- **Purpose:** recorded daily mandi prices (commodity, state, district, market, min/max/modal
  price, date) that power the market comparison and trend chart.
- **Relevant columns:** state, district, market, commodity, variety, grade, arrival date,
  minimum price, maximum price, modal price.
- **How it is used:** `backend/scripts/import_market_data.py` streams the per-year CSVs (zip
  or extracted folder) or the equivalent yearly Parquet files, keeps only the fifteen crops
  the engine scores, averages duplicate variety/grade rows for the same market and day, and
  inserts rows into the `market_prices` table with the dataset name and link attached.
- **Shipped data:** the SQLite file is *not* committed. The development copy was imported
  from the Agmarknet-derived Parquet mirror below (2026 records, 118,413 rows, 2,677 mandis,
  29 states, 2026-01-01 to 2026-04-20). Any other extract works with the same script.

> **The prices are historical.** Every row carries its market, district, date and source, and
> the UI states the dataset's latest date. Nothing is presented as a live mandi rate, and the
> API marks a row `stale` when it is older than `MARKET_STALE_DAYS` (default 7).

### 3. Crop Production in India

- **Link:** <https://www.kaggle.com/datasets/abhinand05/crop-production-in-india>
- **Purpose:** state/district-wise area, production and yield by crop and year.
- **Relevant columns:** state, district, crop, year, season, area, production, yield.
- **How it is used here:** **not integrated.** It is listed because it is the natural source
  for a future "how much of this crop is grown near me / what yield is typical" feature, and
  because it explains where the regional context would come from. No loader exists yet.

### 4. Agmarknet-derived daily prices (Parquet mirror)

- **Link:** <https://huggingface.co/datasets/DHIVAKARNAIDUSUNKARI/mandi-india-daily-prices-2001-2026>
- **Purpose:** the same Agmarknet records as dataset 2, published as yearly Parquet files —
  a much smaller download for the years actually needed.
- **How it is used:** `--parquet-dir` mode of the import script (the path used to build the
  development database).

### Expected file locations

```
backend/data/raw/                 # git-ignored; create it yourself
backend/data/raw/parquet/
    mandi_daily_2025.parquet
    mandi_daily_2026.parquet
backend/data/raw/prices.zip       # or an extracted CSV folder
```

`backend/data/raw/` is in `.gitignore`; the datasets are never committed.

### Why the data is not committed

The full price archive is hundreds of megabytes. Git LFS is unnecessary for a project this
size — download the year files you need and import the subset with the script (see
[Installation](#installation-and-setup-windows-11)). Because the application works from
SQLite, it starts fine with an **empty** price table: the market page then shows an honest
"no recorded prices" state instead of invented numbers.

---

## Project Directory Structure

```
BasicCropRecommendation/
├── backend/
│   ├── app/
│   │   ├── __init__.py             # package version (0.2.0)
│   │   ├── main.py                 # FastAPI app, CORS, router wiring, lifespan
│   │   ├── config.py               # env-driven settings (DATABASE_URL, CORS, staleness)
│   │   ├── database.py             # engine, session factory, init_db + idempotent migrations
│   │   ├── data/
│   │   │   ├── crops.py            # 15 crop rule sets, soil types, factor weights
│   │   │   └── guidance.py         # sowing/spacing/irrigation guidance for the 15 crops
│   │   ├── models/                 # SQLAlchemy 2 models
│   │   │   ├── farmer.py
│   │   │   ├── soil_report.py
│   │   │   ├── recommendation.py   # recommendation + recommended_crops
│   │   │   └── market_price.py
│   │   ├── routes/
│   │   │   ├── health.py           # GET /health
│   │   │   ├── crops.py            # GET /crops
│   │   │   ├── farmers.py          # POST/GET /farmers
│   │   │   ├── recommendations.py  # POST/GET /recommendations
│   │   │   ├── market_prices.py    # prices, compare, trends, coverage, locations
│   │   │   ├── ocr.py              # POST /ocr/parse
│   │   │   └── weather.py          # GET /weather
│   │   ├── schemas/                # Pydantic request/response models and validation
│   │   ├── services/
│   │   │   ├── scoring.py          # per-factor scoring and weighted total
│   │   │   ├── recommendation_service.py  # create/read/list, guidance assembly
│   │   │   ├── market.py           # latest-row, comparison, trends, coverage
│   │   │   ├── ocr.py              # label matching, unit conversion, plausibility
│   │   │   └── weather.py          # Open-Meteo proxy with 15-minute cache
│   │   └── tests/                  # 8 pytest modules + conftest fixtures (51 tests)
│   ├── scripts/
│   │   └── import_market_data.py   # streaming CSV/zip/Parquet importer
│   ├── requirements.txt
│   ├── pytest.ini
│   └── .env.example
├── frontend/
│   ├── public/                     # favicon, PWA icons, manifests, offline.html
│   ├── scripts/
│   │   ├── build-sw.mjs            # service worker generation with a content hash
│   │   ├── check-locales.mjs       # verifies identical keys across the five locales
│   │   ├── make-icons.mjs
│   │   ├── make-manifests.mjs
│   │   └── sw-template.js
│   ├── src/
│   │   ├── components/
│   │   │   ├── dashboard/          # greeting, quick actions, market highlights, weather
│   │   │   ├── landing/            # hero, features, how-it-works, FAQ, market preview
│   │   │   ├── layout/             # authenticated and public shells
│   │   │   ├── market/             # PriceTrendChart (inline SVG)
│   │   │   ├── results/            # crop cards, guidance section
│   │   │   ├── scan/               # CameraCapture
│   │   │   ├── ui/                 # button, badge, accordion, language selector, …
│   │   │   └── wizard/             # soil step, climate step, review, fields
│   │   ├── hooks/useInstallPrompt.js
│   │   ├── lib/
│   │   │   ├── api.js              # typed-ish client for every backend route
│   │   │   ├── ocr.js              # Tesseract + pdf.js pipeline
│   │   │   ├── soilForm.js         # form shape, ranges, payload builder
│   │   │   ├── i18n.js             # i18next setup and namespaces
│   │   │   ├── localize.js         # explanation codes → sentences
│   │   │   ├── location.js         # remembered district/state
│   │   │   └── useRecommendations.js
│   │   ├── locales/                # en.json, kn.json, hi.json, ta.json, te.json
│   │   ├── pages/                  # Landing, Dashboard, Wizard, ScanReport, History,
│   │   │                           # MarketPrices, Weather, RecommendationResult,
│   │   │                           # ReportPrint, About, NotFound
│   │   ├── App.jsx                 # routes
│   │   ├── main.jsx
│   │   └── index.css               # Tailwind layers, fonts, print styles
│   ├── android/                    # Capacitor Android project (native wrapper for dist/)
│   ├── capacitor.config.json       # Capacitor app id, name and webDir
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── .env.example
├── README.md
├── LICENSE
└── .gitignore
```

Generated at runtime and intentionally untracked: `backend/cropsense.db`,
`frontend/node_modules/`, `frontend/dist/`, `backend/.venv/`, `backend/data/raw/`, `*.log`.

---

## Screenshots

Screenshots are not committed yet. `docs/screenshots/` contains a short note listing the
screens worth capturing and how; add the images there and reference them here, for example:

| Screen | File |
| --- | --- |
| Landing page | `docs/screenshots/landing.png` |
| Soil and climate wizard | `docs/screenshots/wizard.png` |
| Scan review with extracted values | `docs/screenshots/scan-review.png` |
| Ranked results | `docs/screenshots/results.png` |
| Market comparison and trend chart | `docs/screenshots/market.png` |
| Kannada interface | `docs/screenshots/kannada.png` |

---

## Installation and Setup (Windows 11)

### Prerequisites

| Requirement | Version used | Notes |
| --- | --- | --- |
| Python | 3.14.5 tested (3.11+ works) | Install from python.org and tick "Add python.exe to PATH" |
| Node.js + npm | Node 24.19.0, npm 10+ | Install the LTS build |
| Git | any recent version | `git --version` to check |

Optional: `pyarrow`, only for the Parquet importer — `pip install -r backend/requirements-import.txt`.
Tesseract itself does **not** need to be
installed — Tesseract.js downloads its WebAssembly build in the browser on first use, so the
first OCR run needs an internet connection.

### 1. Clone the repository

```bat
git clone https://github.com/krishna-sys120/BasicCropRecommendation.git
cd BasicCropRecommendation
```

### 2. Backend virtual environment and dependencies

```bat
cd backend
py -m venv .venv
.venv\Scripts\activate
py -m pip install --upgrade pip
py -m pip install -r requirements.txt
```

The SQLite schema is created automatically on first start. To keep optional
configuration, copy the example file first:

```bat
copy .env.example .env
```

### 3. Backend: run

```bat
cd backend
.venv\Scripts\activate
py -m uvicorn app.main:app --reload
```

- API: <http://127.0.0.1:8000>
- Interactive docs: <http://127.0.0.1:8000/docs>
- Health check: <http://127.0.0.1:8000/api/health>

### 4. Frontend: install and run (second terminal)

```bat
cd frontend
npm install
npm run dev
```

Open <http://127.0.0.1:5173>. The client reads `VITE_API_BASE_URL` and falls back to
`http://127.0.0.1:8000/api`. The backend's CORS list already allows both `:5173` and `:4173`.

#### Start both servers with one command

From the repository root in Git Bash (after steps 2 and 4 are done once):

```bash
./dev.sh
```

It starts the API on port 8000, waits until it answers, then starts the app on port 5173.
Press Ctrl+C to stop both. The script stops if either port is busy or if the API does not
answer, and it shows what went wrong.

Other frontend scripts:

```bat
npm run build          :: production build into dist/ (also writes the service worker)
npm run preview        :: serve the production build on http://127.0.0.1:4173, /api goes to port 8000
npm run check:locales  :: fail if the five locale files do not share the same keys
npm run pwa:assets     :: regenerate icons and per-language web manifests
```

### 5. Dataset setup for the market page

The market page needs rows in the `market_prices` table. The app starts and runs without them
(the page then shows an empty state), so this step is optional.

1. Download the Kaggle **Daily Commodity Prices India** archive
   (<https://www.kaggle.com/datasets/khandelwalmanas/daily-commodity-prices-india>) or the
   yearly Parquet files from
   <https://huggingface.co/datasets/DHIVAKARNAIDUSUNKARI/mandi-india-daily-prices-2001-2026>.
2. Put them under `backend/data/raw/` (git-ignored):

   ```
   backend/data/raw/prices.zip
   backend/data/raw/parquet/mandi_daily_2026.parquet
   ```

3. Install the Parquet reader if you use Parquet (it is not in `requirements.txt`, because the
   API never needs it):

   ```bat
   cd backend
   .venv\Scripts\python -m pip install -r requirements-import.txt
   ```

4. Import:

   ```bat
   :: Parquet files
   .venv\Scripts\python scripts\import_market_data.py --parquet-dir data\raw\parquet --since 2026-01-01 --replace

   :: or the Kaggle zip / extracted CSV folder
   .venv\Scripts\python scripts\import_market_data.py --zip data\raw\prices.zip --since 2024-01-01 --replace
   ```

   Useful flags: `--since YYYY-MM-DD`, `--replace` (removes only rows from the same source
   first), `--source "label"`, `--source-url "https://…"`.

The import streams in batches, keeps only the fifteen supported crops, and averages duplicate
variety/grade rows for the same market and day. A 2026-only import takes about a minute and
produces a database in the tens of megabytes.

---

## Environment Variables

Both `.env.example` files ship with placeholders only. Copy them to `.env`; real `.env` files
are git-ignored and never reach a deployment. A value set in the Vercel dashboard wins over a
file, and a dashboard change needs a redeploy to take effect.

**In `backend/.env` (your machine):** `DATABASE_URL` when you want the API to use something
other than the local SQLite file, for example your Neon string while you run the one-off
import; `CORS_ORIGINS` for the Vite dev server; `MARKET_STALE_DAYS` while you test.

**In the Vercel dashboard** (project → Settings → Environment Variables, Production and
Preview): `DATABASE_URL` with the Neon **pooled** string, which is what makes the deployed
prices durable; `CORS_ORIGINS` only if another origin calls the deployed API;
`MARKET_STALE_DAYS` only if you want a different window than 7 days. In the services layout
the API is reached through the same domain, so leave `VITE_API_BASE_URL` unset there; it is for
the split setup in section 9.2 of the deployment guide and for Android builds.

### Backend (`backend/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///<backend>/cropsense.db` | SQLAlchemy URL. Point it elsewhere to keep the dev database out of the repo. |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173` | Comma-separated browser origins allowed to call the API. |
| `MARKET_STALE_DAYS` | `7` | Rows older than this are flagged `stale` in responses and the UI. |

### Frontend (`frontend/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000/api` in dev; `/api` (same origin) in a production build | Base URL of the FastAPI backend. Set it when the API runs on another host or port, and always for an Android build. |

No API key is required anywhere. Open-Meteo is free and unauthenticated, and OCR runs on the
device. There are no secrets in this repository.

---

## API Documentation

Base URL: `http://127.0.0.1:8000/api`. Every route is also browsable at `/docs`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Service, database and crop-count status |
| GET | `/crops` | The 15-crop knowledge base with ranges and weights |
| POST | `/recommendations` | Score values, save the result, return the top 5 crops |
| GET | `/recommendations` | Saved recommendation summaries, newest first |
| GET | `/recommendations/{id}` | One saved result with factors, guidance and market price |
| POST | `/farmers` | Create a farmer |
| GET | `/farmers` | List farmers |
| GET | `/farmers/{id}` | Read one farmer |
| POST | `/market-prices` | Record one verified price observation |
| GET | `/market-prices` | Latest price rows with staleness flags |
| GET | `/market-prices/compare` | Latest row per mandi, per crop |
| GET | `/market-prices/trends` | Daily min/max/modal series for one crop |
| GET | `/market-prices/coverage` | Row count, date range, states, mandis, source |
| GET | `/market-prices/locations` | States with their districts, plus supported crops |
| POST | `/ocr/parse` | Structure OCR text into soil values (no image upload) |
| GET | `/weather` | Current conditions and a 7-day outlook for a district |

### GET /health

```bash
curl http://127.0.0.1:8000/api/health
```

```json
{
  "status": "ok",
  "database": "ok",
  "version": "0.2.0",
  "crops_available": 15,
  "timestamp": "2026-12-03T14:51:09.602946+00:00"
}
```

Returns `503` with `"status": "degraded"` if the database cannot be queried.

### GET /crops

Returns an array of `{ name, soil_types[], ranges{ factor: { low, high, unit, label, weight } } }`.
No parameters.

### POST /recommendations

Request body (`RecommendationCreate`):

| Field | Type | Required | Validation |
| --- | --- | --- | --- |
| `soil_type` | string | yes | one of Red loam, Black cotton, Alluvial, Sandy, Clay, Laterite, Silt loam (case-insensitive) |
| `nitrogen` | number | yes | 0–300 kg/ha |
| `phosphorus` | number | yes | 0–300 kg/ha |
| `potassium` | number | yes | 0–400 kg/ha |
| `ph` | number | yes | 3–10 |
| `temperature` | number | yes | −10–55 °C |
| `humidity` | number | yes | 0–100 % |
| `rainfall` | number | yes | 0–5000 mm |
| `ec` | number | no | 0–25 dS/m (stored, not scored) |
| `organic_carbon` | number | no | 0–15 % (stored, not scored) |
| `soil_condition` | string | no | free text, max 60 chars |
| `district`, `state` | string | no | max 120 chars each; used for labelling and history |
| `source` | `"manual"` \| `"ocr"` | no | defaults to `manual` |
| `farmer_id` | integer | no | must exist |

```bash
curl -X POST http://127.0.0.1:8000/api/recommendations \
  -H "Content-Type: application/json" \
  -d '{"soil_type":"Clay","nitrogen":100,"phosphorus":50,"potassium":50,
       "ph":6.5,"temperature":28,"humidity":80,"rainfall":1400,
       "district":"Thanjavur","state":"Tamil Nadu"}'
```

Response (201, abridged):

```json
{
  "id": 1,
  "created_at": "2026-12-03T14:50:56.933389",
  "engine_version": "rules-1.0",
  "farmer": null,
  "soil_report": {
    "id": 1, "soil_type": "Clay", "soil_condition": null,
    "nitrogen": 100.0, "phosphorus": 50.0, "potassium": 50.0, "ph": 6.5,
    "ec": null, "organic_carbon": null,
    "temperature": 28.0, "humidity": 80.0, "rainfall": 1400.0,
    "district": "Thanjavur", "state": "Tamil Nadu",
    "source": "manual", "created_at": "2026-12-03T14:50:56.931913"
  },
  "crops": [
    {
      "rank": 1, "crop_name": "Rice", "score": 92.0,
      "reasons": [{ "code": "match", "params": { "factor": "rainfall", "value": 1400.0, "low": 1000, "high": 2500, "unit": "mm" } }],
      "limitations": [],
      "suggestions": [],
      "factors": [{ "factor": "rainfall", "score": 100.0, "weight": 18.0, "value": 1400.0, "low": 1000, "high": 2500 }],
      "guidance": { "sow_months": [6, 7], "irrigation_interval_days": 4 },
      "market_price": null
    }
  ],
  "disclaimer": "…"
}
```

Missing required values return `422`; the server never fills a gap with a default.

### GET /recommendations

Query: `limit` (1–200, default 50). Returns summaries: `{ id, created_at, district, soil_type, top_crop, score }`.

### GET /recommendations/{id}

Same shape as the POST response. `404` if the id does not exist.

### POST /farmers

Body: `{ name, district?, state?, phone? }` (phone 6–15 digits). Returns 201 with the created
farmer. `GET /farmers?limit=50` and `GET /farmers/{id}` complete the CRUD set (`404` when absent).

### POST /market-prices

Records one observation. Required: `crop_name` (must be one of the 15), `market_name`,
`price_per_quintal` (> 0), `price_date` (not in the future), `source`. Optional:
`commodity_name`, `location`, `district`, `state`, `min_price`, `max_price`, `modal_price`
(min ≤ max), `currency` (default INR), `source_url`.

```json
{
  "crop_name": "Maize", "market_name": "Hirekerur APMC", "district": "Haveri",
  "state": "Karnataka", "price_per_quintal": 1820, "min_price": 1700,
  "max_price": 1900, "modal_price": 1820, "price_date": "2026-04-19",
  "source": "India mandi daily prices, Agmarknet-derived (2001–2026)"
}
```

### GET /market-prices

Query: `crops` (comma-separated, case-insensitive), `state`, `district`, `limit` (1–500,
default 100). Response: `{ items[], count, stale_after_days, dataset_latest_date }`, where each
item adds `age_days`, `stale` and `historical`. Unknown crop names return `422`.

### GET /market-prices/compare

Query: `crops` (required), `state`, `district`, `per_crop` (1–25, default 8). Returns
`{ crops: [{ crop_name, markets[], latest_date, min_price, max_price, modal_price, market_count }], missing_crops[], dataset_latest_date }` — one entry per mandi with its latest
recorded row.

### GET /market-prices/trends

Query: `crop` (required), `state`, `district`, `months` (1–60, default 12). Returns
`{ crop_name, state, district, points: [{ date, min_price, max_price, modal_price, markets }], latest_date, unit: "INR/quintal" }`.

### GET /market-prices/coverage and /locations

`coverage` returns `{ records, earliest_date, latest_date, state_count, market_count, crops[], source, historical }`.
`locations` returns `{ states: [{ state, districts[] }], crops[] }` built from stored rows only.

### POST /ocr/parse

Body: `{ text (required, 1–200000 chars), pages?, filename? }`. Returns:

```json
{
  "fields": {
    "nitrogen": { "value": 240, "raw_value": "240", "unit": "kg/ha", "detected": true, "confidence": "high", "suspicious": false, "converted": false, "original_unit": null, "line": "Nitrogen (N) : 240 kg/ha" },
    "phosphorus": { "value": 22.5, "…": "…" },
    "potassium": { "value": 145, "…": "…" },
    "ph": { "value": 6.8, "…": "…" },
    "ec": { "value": 0.42, "…": "…" },
    "organic_carbon": { "value": 0.55, "…": "…" }
  },
  "soil_type": { "value": "Red loam", "keyword": "red loam", "confidence": "high" },
  "warnings": [],
  "pages": 1
}
```

A value that was not found is returned with `"detected": false` and `"value": null` — never
zero. `warnings` may contain `noValues`, `shortText`, `suspiciousValues`, `lowConfidence` or
`noSoilType`, which the UI localises.

### GET /weather

Query: `district`, `state` (at least one). Returns `{ location, current, daily[7], units, source: "Open-Meteo", source_url, fetched_at }`.
`400 locationRequired` when both are empty, `404 locationNotFound`, `502 upstreamUnavailable`
when the provider fails — the API never invents a forecast. Results are cached for 15 minutes.

---

## Rule-Based Recommendation Methodology

This is a transparent scoring system, not machine learning. The weights, ranges and falloff
windows are plain data in `backend/app/data/crops.py`, and the arithmetic is in
`backend/app/services/scoring.py`.

### Inputs

Eight values, all required: seasonal rainfall (mm), average temperature (°C), soil pH,
available nitrogen, phosphorus and potassium (kg/ha), relative humidity (%), and soil texture.
Electrical conductivity and organic carbon are stored for the report but deliberately do not
affect the score.

### Factor weights

| Factor | Weight |
| --- | --- |
| Rainfall | 18% |
| Temperature | 16% |
| Soil pH | 15% |
| Nitrogen (N) | 13% |
| Phosphorus (P) | 11% |
| Potassium (K) | 10% |
| Humidity | 9% |
| Soil type | 8% |

The weights sum to 1.0, so the final score is a percentage: "how well does this profile match
what the crop is documented to need".

### Per-factor rule

For each numeric factor, every crop defines an optimum interval `[low, high]` and a `falloff`
distance:

- inside `[low, high]` → **full credit** (100 for that factor);
- within the falloff window on either side → **linear decay** toward zero;
- outside the falloff window → **zero** for that factor.

Soil texture is a yes/no check against the crop's preferred textures (100 or 0).

### Crop selection

1. Score all fifteen crops.
2. Sort by score descending; ties are broken deterministically by name.
3. Return the **top five** with their per-factor contributions, reasons for matches,
   limitations for weak factors, and suggestions for the factors that cost the most points.

### Missing or invalid input

- The API rejects incomplete or out-of-range input with `422` and names the offending field;
  it never substitutes a zero or an average.
- The browser validates the same ranges first, so a bad value is caught before submission.
- OCR never writes a value it did not see: an undetected field arrives empty and must be
  filled (or explicitly left out of the wizard by choosing another path) before scoring.
- The wizard refuses to continue while a required field is empty.

### What the score means — and does not mean

The score describes agreement between the farmer's reported values and documented crop
requirements. It is **not** a yield prediction, an income estimate, a probability of success,
or a model accuracy metric. Ranges are starting values compiled from public extension
guidance and are meant to be reviewed per agro-climatic zone.

---

## Market Price Module

### What a row contains

| Field | Meaning |
| --- | --- |
| `crop_name` | Canonical crop the row was mapped to (15 supported crops) |
| `commodity_name` | The dataset's own commodity label, kept for traceability |
| `market_name`, `district`, `state` | Where the price was recorded |
| `min_price`, `max_price`, `modal_price` | The mandi's reported band and the most common traded price, in ₹ per quintal |
| `price_per_quintal` | The single representative price (modal when present) |
| `price_date` | The trading day the row belongs to |
| `source`, `source_url` | The dataset the row came from |
| `age_days`, `stale`, `historical` | Computed on read; `stale` is `age_days > MARKET_STALE_DAYS` |

### How the comparison works

`/market-prices/compare` groups by crop and market, takes each mandi's most recent row within
the filter, and returns the crop-level min, max and modal price across those markets. The UI
shows a table (market, district, min/max/modal, date, source) and a trend chart for the
selected crop; both are driven by the same filters.

### Filters

States and districts come from `/market-prices/locations`, which is built from stored rows —
so the dropdowns cannot offer a combination that has no data. Changing the state narrows the
district list; choosing a crop with no rows in that area produces an explicit empty state
rather than an error.

### Historical limitation

The data is a recorded snapshot, not a feed. The development database covers
**2026-01-01 to 2026-04-20** (118,413 rows, 2,677 mandis, 29 states), and the UI prints that
date beside the prices. Crop prices move daily; a row from April is evidence of what a mandi
reported then, not what it pays today. The importer can load newer extracts, and the API will
report the new `dataset_latest_date` automatically.

---

## OCR Scanning Module

### Camera

- Requests the rear camera with `facingMode: { ideal: 'environment' }`, 1920×1080 ideal.
- Shows a live preview with an A4-proportion dashed guide.
- Capture draws the current frame to a canvas at native resolution and adds it as a page; the
  stream stays open so a card and its attached slip can be photographed in one session.
- The shutter is only enabled once the stream has produced a frame.

### Failure handling

| Situation | Message | Fallback |
| --- | --- | --- |
| Permission denied | "Camera permission was denied" | Upload button |
| No camera found | "No camera was found" | Upload button |
| Insecure origin (plain HTTP) | "The camera needs a secure connection (HTTPS)" | Upload button |
| Camera held by another app | "Another app is using the camera" | Upload button |
| `mediaDevices` missing | "Camera not available" | Upload button |

Browsers only expose `getUserMedia` on `localhost`, `127.0.0.1` or HTTPS. A phone opening the
development server's LAN address (`http://192.168.x.x`) therefore gets the HTTPS message and
the upload path, which is expected behaviour, not a bug.

### Image and PDF upload

Images (JPG/PNG, up to 8 at a time) are read with `FileReader`. PDFs are rendered with
`pdfjs-dist` at 2× scale, page by page, up to five pages; a longer PDF shows a notice naming
how many pages were used. A stall while loading the PDF worker fails after 20 seconds with the
localised "file could not be read" message instead of spinning forever.

### Recognition

One Tesseract worker processes every page (`eng`). Frames wider than 2200 px are downscaled
first. Recognition runs in the browser: **the image never leaves the device.** Only the
recognised text is posted to `/api/ocr/parse`.

### Extraction rules

- Label synonyms per field, e.g. `N` / `nitrogen` / `available nitrogen`,
  `P` / `phosphorus` / `P2O5`, `K` / `potassium` / `K2O`, `pH`, `EC` / `conductivity`,
  `organic carbon` / `OC`.
- Chemical formulae are scrubbed before number parsing, so `P2O5` is not read as `205`.
- OCR digit confusions (`O`→0, `l`/`I`→1, `S`→5, `B`→8) are repaired where unambiguous.
- A value placed after a separator (`:`, `-`) is preferred over a stray number in the label.
- ppm values are converted to kg/ha; the original unit is reported.
- Values outside plausible agricultural ranges are flagged `suspicious` rather than dropped.
- Duplicate, conflicting readings lower the confidence instead of silently picking one.

### Manual correction and confirmation

Every field is editable, with its unit, confidence and the source line shown underneath.
Nitrogen, phosphorus, potassium and pH are required; EC and organic carbon are optional and
travel with the report. The wizard receives the values only after the confirmation checkbox is
ticked, and any edit clears that confirmation.

---

## Multilingual Support

Five languages ship with the app: English (`en`), Kannada (`kn`), Hindi (`hi`), Tamil (`ta`)
and Telugu (`te`). English is the default.

- **Selector:** `LanguageSelector` appears in the public header and the app top bar, each
  language named in its own script.
- **Persistence:** the choice is stored in `localStorage` under `cropsense.lang`, so it
  survives reloads and reopening the installed app.
- **Switching:** instant, without a page reload; the document language attribute and the web
  manifest follow the selection.
- **Coverage:** 677 keys per file, spanning `common`, `meta`, `landing`, `dashboard`,
  `wizard`, `results`, `history`, `about`, `market`, `scan`, `weather`, `guidance`, `report`
  and `notFound`.
- **Crop and soil names** are shown in the selected script (with a canonical identifier kept
  in the data); units, API fields and crop identifiers stay untranslated by design.
- **Backend explanations** are structured codes, translated on the client, so API responses
  stay language-neutral.
- **Fonts:** Noto Sans Devanagari, Kannada, Tamil and Telugu are loaded in `index.html` and
  wired into the Tailwind font stacks as script fallbacks.

Adding a language means adding `frontend/src/locales/<code>.json`, registering it in
`src/lib/i18n.js` and `src/lib/languages.js`, and running `npm run check:locales` — the check
fails if any key is missing or extra.

---

## Testing

### Automated tests that exist

```bat
cd backend
.venv\Scripts\python -m pytest
```

51 tests across 8 modules, using an in-memory SQLite database (the development file is never
touched):

| File | Covers |
| --- | --- |
| `test_health.py` | Health payload and database status |
| `test_scoring.py` | Factor scoring, weights, falloff, ranking order, dry vs humid profiles |
| `test_recommendations.py` | Creation, persistence, validation errors, 404s, structured explanations |
| `test_farmers.py` | Farmer CRUD and validation |
| `test_guidance.py` | Guidance for all crops, EC/organic-carbon storage, nutrient status |
| `test_market_prices.py` | Price storage, staleness, unknown crop rejection, filters |
| `test_market_query.py` | Compare, trends, coverage, locations |
| `test_ocr.py` | Label parsing, ppm conversion, formula digits, missing values, suspicious flags |

Frontend checks:

```bat
cd frontend
npm run check:locales   :: key parity across the five locales
npm run build           :: production build must succeed
```

**Execution status:** the backend suite (51 tests) and both frontend commands were run during
the preparation of this README and passed. Re-run them yourself after any change — this
document records one run, not a guarantee.

### Continuous integration (GitHub Actions)

[`.github/workflows/checks.yml`](.github/workflows/checks.yml) runs on every push and every pull
request, as two jobs in parallel:

| Job | Commands | What it covers |
| --- | --- | --- |
| `backend` | `pytest -q` in `backend/`, on the interpreter from `backend/.python-version`, installed from `requirements.txt` | the 51 tests above, on in-memory SQLite, against the Python and dependency versions the deployed API uses |
| `frontend` | `npm ci`, `npm run build`, `npm run check:locales` | the production bundle (`vite build` plus the service-worker step) still compiles with the same-origin `/api` default, and all five locales keep identical keys |

A red run is meant to block the merge: the two jobs appear as checks on the pull request, and
once they are required status checks in **Settings → Branches** GitHub disables the merge button
while they fail. Until that branch protection rule exists, a failure is reported but does not
stop the merge.

Tag pushes additionally run the separate
[Android APKs](.github/workflows/android-apk.yml) workflow, which is not part of these checks.

### Manual testing checklist

Camera and upload:

1. Open **Scan a report** on a phone over HTTPS or on `localhost`.
2. Grant camera permission; confirm the rear camera opens with the document guide.
3. Photograph a soil card, then a second page — the header counts captured pages.
4. Deny permission in browser settings and reopen: the "permission denied" message and the
   upload button must appear.
5. Open the app over a plain-HTTP LAN address: the HTTPS message must appear.
6. Upload an image and a multi-page PDF; both must produce page thumbnails.

OCR and validation:

7. Run extraction on a sharp photo; confirm the extracted values match the paper.
8. Confirm a field the report does not contain stays empty and reads "not detected".
9. Edit a value and confirm the confirmation checkbox resets.
10. Try to continue without ticking confirm — it must block with a message.
11. Enter pH 14 — the browser must refuse it before submission.

Recommendation:

12. Submit a humid clay profile and a hot dry sandy profile; expect Rice and Bajra
    respectively near the top.
13. Open a saved recommendation from **History** and check the factor breakdown and guidance.

Market:

14. Compare two crops, then filter by state and district; the table and chart must follow the
    filters.
15. Pick a district with no rows for that crop; an empty state must appear, not an error.
16. Confirm every row shows market, date and source, and that the page states the dataset's
    latest date.

API:

17. `GET /api/health` returns `ok`; `POST /api/recommendations` with a missing field returns
    422 naming the field.
18. `GET /api/market-prices/compare?crops=Unknown` returns 422.

Mobile and languages:

19. At 360–390 px wide, no horizontal scrolling on scan, wizard, results, market and history.
20. Switch to Kannada, Hindi, Tamil and Telugu on each new screen; no untranslated English
    strings should remain, and the choice must survive a reload.

---

## Deployment

CropSense is a static React SPA plus a Python API, and both deploy together in one Vercel
project as two services: `frontend` serves the built SPA, `cropsense-api` serves FastAPI under
`/api`, and they share one domain, so the browser calls `/api` same-origin with no CORS and no
API base URL. The step-by-step guide — the free `*.vercel.app` deploy, the Neon database, the
one-time price import, free-tier limits and a check list — is in
**[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.

| Component | Host | Configuration |
| --- | --- | --- |
| `frontend/` | Vercel service `frontend` | root `frontend`, framework Vite; SPA rewrite and cache headers live in the service block of the root `vercel.json` |
| `backend/` | Vercel service `cropsense-api` | root `backend`, framework FastAPI; reached through the `/api/(.*)` rewrite |
| Database | Neon Postgres (free) | Set `DATABASE_URL` to the pooled string, so prices and saved reports survive a restart. If it is unset, the API falls back to SQLite in `/tmp`, which a cold start wipes |
| OCR | The visitor's browser | No server CPU; works unchanged over HTTPS |

In short, from the guide:

1. Create a free Neon project and save the pooled string as `DATABASE_URL` in `backend/.env`.
2. Run the import once from `backend/` — 118,413 rows go into that database.
3. Create the Vercel project with Root Directory empty and Framework Preset **Services**.
4. Add `DATABASE_URL` for Production and Preview, then redeploy.
5. Check `/api/health`, `/api/market-prices/coverage` and `/market` on the new address.

```bash
curl https://<project>.vercel.app/api/health
```

The guide also lists two alternatives: your own domain in place of the free address (a paid
option), and a split setup with the frontend as its own Vercel project and the API on Render
(`render.yaml`). The split setup needs a `frontend/vercel.json` of its own, because it does not
read the root file.

Nothing is deployed by this repository. The guide says which settings to click and which
values to copy from each dashboard.

## Limitations

- **OCR accuracy depends on the input.** Printed, flat, well-lit reports read well; smudged,
  skewed, handwritten or unusually laid-out cards can miss values or misread digits. That is
  why every value is shown for review and nothing is applied without confirmation.
- **The farmer must verify the numbers.** The app is a transcription and comparison aid, not
  a laboratory. A wrong value produces a wrong recommendation.
- **Market prices are historical, not live.** The shipped dataset ends on 2026-04-20. No row
  is a current mandi quote, and prices can move daily.
- **Recommendations depend on the configured rules.** Fifteen crops, eight factors and one
  set of ranges per crop cannot represent every soil, micro-climate, irrigation source or
  market. Ranges should be reviewed for each agro-climatic zone.
- **Not a substitute for professional advice.** Compatibility scores are not yield or income
  predictions. Confirm any decision with a local agriculture officer or Krishi Vigyan Kendra.
- **Single-user, local deployment.** There are no accounts, authentication or authorisation;
  the API trusts its local caller. Do not expose it to the public internet as-is.
- **The weather page needs a connection** and the first OCR run downloads the Tesseract
  WebAssembly bundle; neither is bundled offline.
- **The report is a print page,** not a generated PDF file: the browser's print dialog
  ("Save as PDF") produces the document.

---

## Future Enhancements

- Live mandi price integration (Agmarknet or a state APMC feed) with the same provenance
  fields, so the UI can distinguish "today" from "recorded".
- Regional crop datasets and per-state rule sets instead of one national range per crop.
- Improved Kannada (and other language) agricultural terminology, ideally reviewed by native
  speakers and extension officers.
- Offline-first behaviour: caching the rule base and last results so a farmer can work without
  a connection, not just the app shell.
- Support for more soil report formats (state-specific cards, NABL lab layouts) and confidence
  improvements for handwritten reports.
- Location-based suggestions using coordinates or a village lookup instead of typed district
  names.
- Additional Indian languages (Marathi, Bengali, Gujarati, Punjabi) using the same locale
  pipeline.
- Farmer accounts with saved fields and multi-season history (requires authentication, which
  the current local-only design deliberately omits).
- Integration of the Crop Production in India dataset for regional area/yield context.

---

## Contribution Guidelines

1. **Fork** the repository and clone your fork.
2. **Create a branch** with a descriptive name:

   ```bash
   git checkout -b feature/market-state-filter
   ```

3. **Make the change**, keeping the project's conventions:
   - backend logic belongs in `app/services/`, HTTP shapes in `app/routes/` and
     `app/schemas/`;
   - crop ranges and guidance are data, not code — edit `app/data/`;
   - every user-facing string goes through `t()` in all five locale files;
   - new API behaviour needs a test in `backend/app/tests/`.
4. **Run the checks** before committing:

   ```bash
   cd backend && .venv/Scripts/python -m pytest
   cd frontend && npm run check:locales && npm run build
   ```

5. **Commit** with a clear message and **open a pull request** describing the change, the
   screens affected and how you tested it. Screenshots help for UI changes.

Please do not commit `.env` files, databases, downloaded datasets or build output. Report bugs
with the exact request, response and browser console output.

---

## License

This project is released under the [MIT License](LICENSE).

```
MIT License · Copyright (c) 2026 krishna-sys120
```

You may use, modify and distribute the code with attribution. The datasets referenced below
keep their own licenses and terms — check each source before redistributing data.

---

## Acknowledgements

**Datasets and data sources**

- [Crop Recommendation Dataset](https://www.kaggle.com/datasets/atharvaingle/crop-recommendation-dataset)
  (Kaggle) — reference for crop parameter ranges.
- [Daily Commodity Prices India](https://www.kaggle.com/datasets/khandelwalmanas/daily-commodity-prices-india)
  (Kaggle) — mandi price records supported by the importer.
- [Crop Production in India](https://www.kaggle.com/datasets/abhinand05/crop-production-in-india)
  (Kaggle) — reference for planned regional context.
- [Mandi India daily prices, Agmarknet-derived (2001–2026)](https://huggingface.co/datasets/DHIVAKARNAIDUSUNKARI/mandi-india-daily-prices-2001-2026)
  (Hugging Face) — Parquet mirror used to build the development database.
- Agmarknet and the state Agricultural Produce Market Committees — the original source of the
  mandi price records.
- [Open-Meteo](https://open-meteo.com) — free geocoding and weather forecast API, no key
  required.

**Open-source software**

- [React](https://react.dev), [Vite](https://vitejs.dev), [Tailwind CSS](https://tailwindcss.com),
  [React Router](https://reactrouter.com), [Framer Motion](https://www.framer.com/motion/),
  [Lucide](https://lucide.dev)
- [FastAPI](https://fastapi.tiangolo.com), [Pydantic](https://docs.pydantic.dev),
  [SQLAlchemy](https://www.sqlalchemy.org), [Uvicorn](https://www.uvicorn.org)
- [Tesseract.js](https://github.com/naptha/tesseract.js) and the
  [Tesseract OCR](https://github.com/tesseract-ocr/tesseract) project
- [pdf.js](https://mozilla.github.io/pdf.js/)
- [i18next](https://www.i18next.com) and [react-i18next](https://react.i18next.com)
- [Noto Sans](https://fonts.google.com/noto) fonts by Google
- [pandas](https://pandas.pydata.org) and [Apache Arrow / pyarrow](https://arrow.apache.org)
  for offline data import

Crop requirement ranges and cultivation guidance were compiled from public agricultural
extension material and are indicative starting values, not a substitute for local
recommendations.
