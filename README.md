# CropSense — Smart Crop Recommendation System for Farmers

**Smart Farming. Better Decisions.**

CropSense is a farmer-friendly tool that helps farmers choose a crop. Enter soil test
values and local climate by hand. Get a transparent, ranked crop shortlist with a weighted
score, the reasons behind it, cultivation guidance and a printable report — in five Indian
languages. You can also upload a PDF of your soil test report. The app reads the text
and fills the form for you to check and edit.

[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![SQLite](https://img.shields.io/badge/Database-SQLite-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 📲 Download CropSense

Keep your soil and climate values, your saved recommendations and your printable reports
with you wherever you go.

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
and only adds the native shell (launcher icon, splash, safe-area insets).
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
word of mouth. Soil cards report nitrogen, phosphorus, potassium and pH as printed numbers,
but they do not say *"this soil suits ragi better than cotton this season."* Extension
officers are few, and the advice a farmer does receive rarely explains its reasons.

### What this application does

CropSense closes that gap with two connected pieces:

1. **A simple input path.** The farmer types the soil and climate values from a soil health
   card or lab report into a three-step form. On the **Scan a report** page the farmer can
   also upload a PDF report. The app reads the text layer of the PDF, fills the matching
   fields (N, P, K, pH, temperature, humidity, rainfall), and reads the soil type, district
   and state when they are printed in the report. Missing values stay empty. The farmer checks and
   edits every value before scoring. There is no OCR, so images and scanned PDFs are not
   read.
2. **A transparent recommendation.** Eight measurable factors — rainfall, temperature,
   soil pH, N, P, K, humidity and soil texture — are compared against documented
   requirement ranges for fifteen crops. Each crop gets a weighted compatibility score,
   a per-factor breakdown, the reasons it matched, the limitations that held it back and
   suggestions to improve the fit.

Everything runs locally: a React frontend, a FastAPI backend and a SQLite file. There is no
paid API, no account, and no machine-learning model to justify.

### Why it matters

Crop choice is one of the few high-leverage decisions a small farmer makes each season, and
it is usually made with incomplete information. Showing *why* a crop scored well — "rainfall
800 mm is inside the 450–900 mm range for groundnut" — lets a farmer disagree with the tool
using their own knowledge instead of accepting a black box. Saved history lets a farmer
compare seasons, and the printable report can be shared with an extension officer.

---

## Key Features

Everything listed below is implemented in this repository. Where something is partial or
absent, it is marked explicitly.

### Soil report upload and manual entry

| # | Feature | Status |
| --- | --- | --- |
| 1 | Upload a soil test report (PDF, JPG, JPEG, PNG) on **Scan a report** (optional) | Implemented |
| 2 | Read text from digital PDF reports and fill N, P, K, pH, temperature, humidity, rainfall, soil type, district and state | Implemented |
| 3 | Preview the selected file; replace or remove it before leaving the page | Implemented |
| 4 | Manual entry of soil and climate values in a guided three-step form | Implemented |

Only PDFs with a text layer are read. Images and scanned PDFs are not read because the app
uses no OCR; those fields stay empty for manual entry. Extracted values are filled in the
wizard for the farmer to check and edit before scoring.

### Recommendation

| # | Feature | Status |
| --- | --- | --- |
| 5 | Rule-based compatibility engine over 8 weighted factors and 15 crops | Implemented |
| 6 | Ranked shortlist — the API returns the **top 5** crops (not 3) | Implemented |
| 7 | Per-factor scores, reasons, limitations and improvement suggestions | Implemented |
| 8 | Structured explanation codes localised in the frontend | Implemented |
| 9 | Saved recommendations and history (`/history`) | Implemented |
| 10 | Printable report page — the browser's "Save as PDF" produces the document | Implemented (print dialog) |
| 11 | Installable PWA shell with offline fallback page | Implemented (cache-first shell) |

### Guidance, reports and languages

| # | Feature | Status |
| --- | --- | --- |
| 12 | Cultivation guidance for all 15 crops (sowing window, seed rate, spacing, irrigation interval, critical stages) | Implemented |
| 13 | Fertiliser and irrigation notes derived from the farmer's own N/P/K/pH values against crop ranges | Implemented |
| 14 | English, Kannada, Hindi, Tamil, Telugu with an in-app selector | Implemented |
| 15 | Every UI string localised; 504 keys checked for parity across all five files | Implemented |
| 16 | Stored mandi price shown for each recommended crop on the result page | Implemented |

**Not implemented:** farmer login/accounts, SMS or WhatsApp delivery, yield prediction,
OCR for images and scanned PDFs, weather, and image-based disease detection. See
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
| Internationalisation | i18next 27 + react-i18next 18 |
| Backend framework | FastAPI (Python), Uvicorn |
| Validation | Pydantic v2 |
| ORM / database | SQLAlchemy 2 with SQLite (or Postgres through `DATABASE_URL`) |
| Testing | pytest + FastAPI `TestClient` (httpx) |

Languages in the codebase: JavaScript/JSX (frontend), Python (backend), CSS (Tailwind), JSON
(translations and web manifests).

---

## System Architecture

```mermaid
flowchart TD
    F[Farmer] -->|browser| UI[React frontend<br/>Vite + Tailwind + i18n]
    UI -->|file picker| UP[Scan a report page<br/>upload, preview, remove]
    UP -->|PDF upload| EX[POST /api/soil-reports/extract<br/>PDF text extraction, no OCR]
    EX -->|extracted values| WIZ[Wizard: soil, climate, review]
    UI -->|manual soil + climate values| WIZ
    WIZ -->|POST /api/recommendations| API[FastAPI backend]
    API --> ENG[Rule-based scoring engine<br/>8 weighted factors]
    ENG --> DB[(SQLite or Postgres<br/>farmers, soil_reports,<br/>recommendations, recommended_crops)]
    DB --> RES[Ranked crops + factors +<br/>limitations + guidance]
    RES --> RESULT[Results page<br/>printable report and history]
    RESULT --> F
```

The frontend is a static SPA; the backend owns persistence and scoring. A PDF report is sent
to the local API for text extraction and is not stored. The only network calls the browser
makes are to `http://127.0.0.1:8000/api` (configurable).

---

## How the System Works

### 1. Report attachment and manual entry

`ScanReport.jsx` lets the farmer attach one PDF or image file. The page shows the file name,
its size and an image preview when it is a picture. The farmer can replace or remove the file.
When the file is a PDF, the page sends it to `POST /api/soil-reports/extract`. The backend
(`services/report_extraction.py`) reads the PDF text layer with `pypdf` and looks for N, P, K,
pH, temperature, humidity and rainfall. It also reads the soil type (for example
"Soil Type : Clay"), the district and the state when the report prints them, and fills those
fields in the form. A soil type is filled only when the printed text names one supported
type, so mixed textures such as "Sandy Clay Loam" stay empty for the farmer to choose. It reads label/value lines, tables with a header row,
label/value tables with one token per line, and common spellings such as "Pottassium" and
"Phosphorous". When a report prints nutrients in kg/acre (common on Tamil Nadu cards, including
Tamil-language cards whose unit is written in Tamil script), the values are converted to
kg/ha and the form shows a note about the conversion. Values found
are passed to the wizard, which fills the matching fields. Each filled field is marked "From
report", and each step lists the values that came from the report and the required values
that are still to enter. The review step marks report values again so the farmer can check
them before scoring. Missing values stay empty. Images and scanned PDFs have no text layer, so the
page says they are not read and the farmer enters the values by hand. The manual entry path
is unchanged.

### 2. Rule-based crop recommendation

The wizard collects eight values in three steps: soil type and condition, N, P, K and pH; then
temperature, humidity, rainfall, district and state; then a review screen. The values are
POSTed to `/api/recommendations`. `services/scoring.py` scores each of the 15 crops factor by
factor, and `services/recommendation_service.py` saves the soil report, the recommendation and
the five ranked crops in one transaction. The response contains the score, weight, target range
and contribution of every factor, plus guidance for each crop.

### 3. Multilingual interface

`i18next` loads one JSON file per language. Components call `t('namespace:key')` and never
hold English strings. The backend deliberately sends explanation *codes*
(`{"code":"outside","params":{"factor":"ph","value":8.4,"low":5.5,"high":7}}`) rather than
sentences, and `frontend/src/lib/localize.js` renders them in the active language.

### Data flow summary

| Step | Origin | Destination | Payload |
| --- | --- | --- | --- |
| Attach report | Browser | Browser memory only | file name, size, preview |
| Extract values | Browser | `POST /api/soil-reports/extract` | PDF file -> values found in the text |
| Enter values | Browser state | Browser state | editable form map |
| Score crops | Browser | `POST /api/recommendations` | soil + climate values |
| Read result | Browser | `GET /api/recommendations/{id}` | ranked crops, factors, guidance |
| History | Browser | `GET /api/recommendations` | saved summaries |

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

### 2. Crop Production in India

- **Link:** <https://www.kaggle.com/datasets/abhinand05/crop-production-in-india>
- **Purpose:** state/district-wise area, production and yield by crop and year.
- **Relevant columns:** state, district, crop, year, season, area, production, yield.
- **How it is used here:** **not integrated.** It is listed because it is the natural source
  for a future "how much of this crop is grown near me / what yield is typical" feature.
  No loader exists.

No weather or OCR datasets are used. The stored market price table is read only for the crops
in a recommendation result. The app has no market import script and no price page.

---

## Project Directory Structure

```
BasicCropRecommendation/
├── backend/
│   ├── app/
│   │   ├── __init__.py             # package version (0.2.0)
│   │   ├── main.py                 # FastAPI app, CORS, router wiring, lifespan
│   │   ├── config.py               # env-driven settings (DATABASE_URL, CORS)
│   │   ├── database.py             # engine, session factory, init_db + idempotent migrations
│   │   ├── data/
│   │   │   ├── crops.py            # 15 crop rule sets, soil types, factor weights
│   │   │   └── guidance.py         # sowing/spacing/irrigation guidance for the 15 crops
│   │   ├── models/                 # SQLAlchemy 2 models
│   │   │   ├── farmer.py
│   │   │   ├── soil_report.py
│   │   │   └── recommendation.py   # recommendation + recommended_crops
│   │   ├── routes/
│   │   │   ├── health.py           # GET /health
│   │   │   ├── crops.py            # GET /crops
│   │   │   ├── farmers.py          # POST/GET /farmers
│   │   │   └── recommendations.py  # POST/GET /recommendations
│   │   ├── schemas/                # Pydantic request/response models and validation
│   │   ├── services/
│   │   │   ├── scoring.py          # per-factor scoring and weighted total
│   │   │   └── recommendation_service.py  # create/read/list, guidance assembly
│   │   └── tests/                  # 7 pytest modules + conftest fixtures (59 tests)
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
│   │   │   ├── dashboard/          # greeting, report card, quick actions, farm insight, example
│   │   │   ├── landing/            # hero, how-it-works, features, data entry, FAQ, CTA
│   │   │   ├── layout/             # app shell and public shell
│   │   │   ├── results/            # crop cards, guidance section
│   │   │   ├── ui/                 # button, badge, accordion, language selector, …
│   │   │   └── wizard/             # soil step, climate step, review, fields
│   │   ├── hooks/useInstallPrompt.js
│   │   ├── lib/
│   │   │   ├── api.js              # client for the backend routes
│   │   │   ├── content.js          # landing and navigation lists
│   │   │   ├── format.js           # date, number and month formatting
│   │   │   ├── soilForm.js         # form shape, ranges, payload builder
│   │   │   ├── i18n.js             # i18next setup and namespaces
│   │   │   ├── localize.js         # explanation codes → sentences
│   │   │   ├── location.js         # remembered district/state
│   │   │   └── useRecommendations.js
│   │   ├── locales/                # en.json, kn.json, hi.json, ta.json, te.json
│   │   ├── pages/                  # Landing, Dashboard, Wizard, ScanReport, History,
│   │   │                           # RecommendationResult, ReportPrint, About, NotFound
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
`frontend/node_modules/`, `frontend/dist/`, `backend/.venv/`, `*.log`.

---

## Screenshots

Screenshots are not committed yet. `docs/screenshots/` contains a short note listing the
screens worth capturing and how; add the images there and reference them here, for example:

| Screen | File |
| --- | --- |
| Landing page | `docs/screenshots/landing.png` |
| Soil and climate wizard | `docs/screenshots/wizard.png` |
| Scan a report (attach and manual entry) | `docs/screenshots/scan.png` |
| Ranked results | `docs/screenshots/results.png` |
| Kannada interface | `docs/screenshots/kannada.png` |

---

## Installation and Setup (Windows 11)

### Prerequisites

| Requirement | Version used | Notes |
| --- | --- | --- |
| Python | 3.14.5 tested (3.11+ works) | Install from python.org and tick "Add python.exe to PATH" |
| Node.js + npm | Node 24.19.0, npm 10+ | Install the LTS build |
| Git | any recent version | `git --version` to check |

No extra tools are needed. There is no OCR engine, no weather key and no data import step.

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

---

## Environment Variables

Both `.env.example` files ship with placeholders only. Copy them to `.env`; real `.env` files
are git-ignored and never reach a deployment. A value set in the Vercel dashboard wins over a
file, and a dashboard change needs a redeploy to take effect.

**In `backend/.env` (your machine):** `DATABASE_URL` when you want the API to use something
other than the local SQLite file, for example your Neon string for saved history; `CORS_ORIGINS`
for the Vite dev server.

**In the Vercel dashboard** (project → Settings → Environment Variables, Production and
Preview): `DATABASE_URL` with the Neon **pooled** string, which keeps saved recommendations and
history on the deployed site; `CORS_ORIGINS` only if another origin calls the deployed API. In
the services layout the API is reached through the same domain, so leave `VITE_API_BASE_URL`
unset there; it is for the split setups in sections 8.2 and 8.3 of the deployment guide and for
Android builds.

**In the Render dashboard** (service `cropsense-api` → Environment): `CORS_ORIGINS` set to the
Netlify site origin, for example `https://<site-name>.netlify.app` (no path, no slash at the
end), so the browser on the Netlify frontend can call the API; `DATABASE_URL` optional, to keep
saved history across restarts. Saving redeploys the service.

**In the Netlify dashboard** (Site configuration → Environment variables): `VITE_API_BASE_URL`
set to `https://<render-url>/api` (no slash at the end), because the frontend and the API are on
different hosts. Vite writes the value into the bundle at build time, so a change needs a new
deploy. `NODE_VERSION=24` is optional.

### Backend (`backend/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///<backend>/cropsense.db` | SQLAlchemy URL. Point it elsewhere to keep the dev database out of the repo. |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173` | Comma-separated browser origins allowed to call the API. |

### Frontend (`frontend/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000/api` in dev; `/api` (same origin) in a production build | Base URL of the FastAPI backend. Set it when the API runs on another host or port, and always for an Android build. |

No API key is required anywhere. Every feature runs against your own API. There are no secrets
in this repository.

---

## API Documentation

Base URL: `http://127.0.0.1:8000/api`. Every route is also browsable at `/docs`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Service, database and crop-count status |
| GET | `/crops` | The 15-crop knowledge base with ranges and weights |
| POST | `/recommendations` | Score values, save the result, return the top 5 crops |
| POST | `/soil-reports/extract` | Read N, P, K, pH, temperature, humidity, rainfall, soil type, district and state from a PDF's text layer (no OCR) |
| GET | `/recommendations` | Saved recommendation summaries, newest first |
| GET | `/recommendations/{id}` | One saved result with factors and guidance |
| POST | `/farmers` | Create a farmer |
| GET | `/farmers` | List farmers |
| GET | `/farmers/{id}` | Read one farmer |

`GET /` returns service metadata: `name`, `version`, `docs`, `health`, `crops` and `database`.
There are no market price, weather or OCR routes; old paths such as `/api/market-prices/coverage`
return `404`.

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
| `source` | `"manual"` | no | defaults to `manual` |
| `farmer_id` | integer | no | must exist |

`ec` and `organic_carbon` stay optional for old reports. The form no longer collects them.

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
      "guidance": { "sow_months": [6, 7], "irrigation_interval_days": 4 }
    }
  ],
  "disclaimer": "…"
}
```

Missing required values return `422`; the server never fills a gap with a default.

### GET /recommendations

Query: `limit` (1–200, default 50). Returns summaries:
`{ id, created_at, district, soil_type, top_crop, top_score, crop_count }`.

### GET /recommendations/{id}

Same shape as the POST response. `404` if the id does not exist.

### POST /farmers

Body: `{ name, district?, state?, phone? }` (phone 6–15 digits). Returns 201 with the created
farmer. `GET /farmers?limit=50` and `GET /farmers/{id}` complete the CRUD set (`404` when absent).

---

## Rule-Based Recommendation Methodology

This is a transparent scoring system, not machine learning. The weights, ranges and falloff
windows are plain data in `backend/app/data/crops.py`, and the arithmetic is in
`backend/app/services/scoring.py`.

### Inputs

Eight values, all required: seasonal rainfall (mm), average temperature (°C), soil pH,
available nitrogen, phosphorus and potassium (kg/ha), relative humidity (%), and soil texture.
Electrical conductivity and organic carbon are optional API fields kept for old reports; the
form does not collect them and they do not affect the score.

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
- The wizard refuses to continue while a required field is empty.

### What the score means — and does not mean

The score describes agreement between the farmer's reported values and documented crop
requirements. It is **not** a yield prediction, an income estimate, a probability of success,
or a model accuracy metric. Ranges are starting values compiled from public extension
guidance and are meant to be reviewed per agro-climatic zone.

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
- **Coverage:** 491 keys per file, spanning `common`, `meta`, `landing`, `dashboard`,
  `wizard`, `results`, `history`, `about`, `scan`, `guidance`, `report` and `notFound`.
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

59 tests across 7 modules, using an in-memory SQLite database (the development file is never
touched). The results of one run, with their outputs, are in
[docs/test-results-2026-12-18.pdf](docs/test-results-2026-12-18.pdf):

| File | Covers |
| --- | --- |
| `test_health.py` | Health payload and database status |
| `test_scoring.py` | Factor scoring, weights, falloff, ranking order, dry vs humid profiles |
| `test_recommendations.py` | Creation, persistence, validation errors, 404s, structured explanations |
| `test_farmers.py` | Farmer CRUD and validation |
| `test_guidance.py` | Guidance for all crops, EC/organic-carbon storage, nutrient status |
| `test_env_file.py` | `backend/.env` loading and error messages |
| `test_report_extraction.py` | PDF report text extraction: N, P, K, pH, temperature, humidity, rainfall, soil type, district and state, and kg/acre conversion |

Frontend checks:

```bat
cd frontend
npm run check:locales   :: key parity across the five locales
npm run build           :: production build must succeed
```

**Execution status:** the backend suite (59 tests), `npm run check:locales` and `npm run build`
were run after the simplified app was built and passed. Re-run them yourself after any change —
this document records one run, not a guarantee.

### Continuous integration (GitHub Actions)

[`.github/workflows/checks.yml`](.github/workflows/checks.yml) runs on every push and every pull
request, as two jobs in parallel:

| Job | Commands | What it covers |
| --- | --- | --- |
| `backend` | `pytest -q` in `backend/`, on the interpreter from `backend/.python-version`, installed from `requirements.txt` | the 59 tests above, on in-memory SQLite, against the Python and dependency versions the deployed API uses |
| `frontend` | `npm ci`, `npm run build`, `npm run check:locales` | the production bundle (`vite build` plus the service-worker step) still compiles with the same-origin `/api` default, and all five locales keep identical keys |

A red run is meant to block the merge: the two jobs appear as checks on the pull request, and
once they are required status checks in **Settings → Branches** GitHub disables the merge button
while they fail. Until that branch protection rule exists, a failure is reported but does not
stop the merge.

Tag pushes additionally run the separate
[Android APKs](.github/workflows/android-apk.yml) workflow, which is not part of these checks.

### Manual testing checklist

Report upload and manual entry:

1. Open **Scan a report**. Click **Choose file** and pick an image: the file name, size and a
   preview appear, and a note says images are not read.
2. Click **Replace file** and pick a digital PDF with soil values: the wizard opens with the
   found values filled in and a note asking you to check them.
3. Pick a PDF with some values missing: only the found fields are filled; the rest stay empty.
4. Click **Remove file**: the page returns to "No file selected".
5. Open **Enter values manually**: the wizard form is empty, not filled from any file.

Recommendation:

6. Try to continue with an empty required field: a message must appear beside the field.
7. Enter pH 14: the browser must refuse it before submission.
8. Submit a humid clay profile and a hot dry sandy profile; expect Rice and Bajra
   respectively at the top.
9. Open the result: scores, factor breakdown, reasons, limitations and guidance appear.
10. Open a saved recommendation from **History** and check the same details.
11. Open **Download report** and check the print layout. **Print or save as PDF** opens the
    browser print dialog.

Navigation and API:

12. The menu has five items: Dashboard, Scan a report, New recommendation, History,
    About & method.
13. Old links `/market` and `/weather` redirect to `/dashboard`.
14. `GET /api/health` returns `ok`; `POST /api/recommendations` with a missing field returns
    422 naming the field; `/api/market-prices/coverage` returns 404.

Mobile and languages:

15. At 360–390 px wide, no horizontal scrolling on dashboard, scan, wizard, results and
    history.
16. Switch to Kannada, Hindi, Tamil and Telugu on each new screen; no untranslated English
    strings should remain, and the choice must survive a reload.

---

## Deployment

CropSense is a static React SPA plus a Python API, and both deploy together in one Vercel
project as two services: `frontend` serves the built SPA, `cropsense-api` serves FastAPI under
`/api`, and they share one domain, so the browser calls `/api` same-origin with no CORS and no
API base URL. The step-by-step guide — the free `*.vercel.app` deploy, the Neon database,
free-tier limits and a check list — is in **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.

| Component | Host | Configuration |
| --- | --- | --- |
| `frontend/` | Vercel service `frontend` | root `frontend`, framework Vite; SPA rewrite and cache headers live in the service block of the root `vercel.json` |
| `backend/` | Vercel service `cropsense-api` | root `backend`, framework FastAPI; reached through the `/api/(.*)` rewrite |
| Database | Neon Postgres (free) | Set `DATABASE_URL` to the pooled string, so saved recommendations and history survive a restart. If it is unset, the API falls back to SQLite in `/tmp`, which a cold start wipes |

In short, from the guide:

1. Create a free Neon project and save the pooled string as `DATABASE_URL` in `backend/.env`.
2. Create the Vercel project with Root Directory empty and Framework Preset **Services**.
3. Add `DATABASE_URL` for Production and Preview, then redeploy.
4. Check `/api/health` and open `/dashboard` on the new address.

```bash
curl https://<project>.vercel.app/api/health
```

You can also deploy the frontend and API on separate free hosts, without Vercel. Put the
frontend on Netlify (`netlify.toml`) and the API on Render (`render.yaml`). Set
`VITE_API_BASE_URL` to `https://<render-url>/api` in Netlify, then add the Netlify origin to
`CORS_ORIGINS` in Render. The clicks and values are in
**[section 8.3 of docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#83-frontend-on-netlify-and-api-on-render-no-vercel)**.

| Component | Host | Configuration |
| --- | --- | --- |
| `frontend/` | Netlify site | root `netlify.toml` sets base `frontend`, build `npm run build`, publish `dist`, SPA rewrite and cache headers; `VITE_API_BASE_URL` holds the API address |
| `backend/` | Render web service `cropsense-api` | root `render.yaml`, health check `/api/health`; set `CORS_ORIGINS` to the Netlify site origin |

Without `DATABASE_URL`, the API on Render uses a SQLite file that a restart or redeploy wipes.
The free Render service also sleeps after 15 idle minutes, so the first call can be slow.

Other options in the guide: your own domain in place of the free address (a paid option), and
a split setup with the frontend as its own Vercel project and the API on Render. That split
setup needs a `frontend/vercel.json` of its own, because it does not read the root file.

Nothing is deployed by this repository. The guide says which settings to click and which
values to copy from each dashboard.

## Limitations

- **The farmer must enter and check the numbers.** The app is a comparison aid, not a
  laboratory. A wrong value produces a wrong recommendation.
- **An attached report is not saved.** The PDF is sent to the local API for text extraction
  and is not stored, not added to history and not shown to anyone else. Images stay in the
  browser page only.
- **No OCR.** Only PDFs with a text layer are read. Images and scanned PDFs are not read, so
  the farmer must type those values. Extracted values are a reading aid and must be checked
  against the original report.
- **Recommendations depend on the configured rules.** Fifteen crops, eight factors and one
  set of ranges per crop cannot represent every soil, micro-climate, irrigation source or
  market. Ranges should be reviewed for each agro-climatic zone.
- **Not a substitute for professional advice.** Compatibility scores are not yield or income
  predictions. Confirm any decision with a local agriculture officer or Krishi Vigyan Kendra.
- **Single-user, local deployment.** There are no accounts, authentication or authorisation;
  the API trusts its local caller. Do not expose it to the public internet as-is.
- **The report is a print page,** not a generated PDF file: the browser's print dialog
  ("Save as PDF") produces the document.

---

## Future Enhancements

- Regional crop datasets and per-state rule sets instead of one national range per crop.
- Improved Kannada (and other language) agricultural terminology, ideally reviewed by native
  speakers and extension officers.
- Offline-first behaviour: caching the rule base and last results so a farmer can work without
  a connection, not just the app shell.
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
   git checkout -b feature/history-filter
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
- [Crop Production in India](https://www.kaggle.com/datasets/abhinand05/crop-production-in-india)
  (Kaggle) — reference for planned regional context.

**Open-source software**

- [React](https://react.dev), [Vite](https://vitejs.dev), [Tailwind CSS](https://tailwindcss.com),
  [React Router](https://reactrouter.com), [Framer Motion](https://www.framer.com/motion/),
  [Lucide](https://lucide.dev)
- [FastAPI](https://fastapi.tiangolo.com), [Pydantic](https://docs.pydantic.dev),
  [SQLAlchemy](https://www.sqlalchemy.org), [Uvicorn](https://www.uvicorn.org)
- [i18next](https://www.i18next.com) and [react-i18next](https://react.i18next.com)
- [Noto Sans](https://fonts.google.com/noto) fonts by Google

Crop requirement ranges and cultivation guidance were compiled from public agricultural
extension material and are indicative starting values, not a substitute for local
recommendations.
