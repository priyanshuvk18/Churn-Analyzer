# Churn Analyzer — Split Deployment Guide

Deploy the React + Vite frontend on **Vercel**, the Node.js + Express backend (with integrated Python 3.12 ML inference and SHAP explainability) on **Railway**, and **MySQL 8+** externally.

---

## Architecture Overview

```text
┌─────────────────────────┐        HTTPS + CORS         ┌─────────────────────────────┐
│   Vercel (Frontend)     │   (credentials: include)    │   Railway (Backend API)     │
│   React + Vite SPA      │ ──────────────────────────► │   Node.js 20 + Express      │
│   Output: dist/public   │                             │   Dockerfile (Python 3.12)  │
└─────────────────────────┘                             └──────────┬──────────┬───────┘
                                                                   │          │
                                             MySQL + TLS           │          │ subprocess stdin/stdout
                                             (users, customers,    │          ▼
                                              models, sessions)    │  ┌───────────────────────┐
                                                                   │  │ Python 3.12 ML Engine │
                                                                   │  │ XGBoost v2 + SHAP     │
                                                                   │  └───────────────────────┘
                                                                   ▼
                                                        ┌─────────────────────┐
                                                        │ Managed MySQL 8+    │
                                                        │ (Railway/Aiven/     │
                                                        │  TiDB/RDS/DO)       │
                                                        └─────────────────────┘
```

- **Frontend (`client/`)**: Built solely by Vite into `dist/public` (`vercel.json`). All requests go through `client/src/lib/api.ts` (`apiUrl()`) using `VITE_API_URL` and `credentials: "include"`.
- **Backend (`server/`)**: Built with `script/build.ts` into `dist/index.cjs` and containerized by `Dockerfile` alongside Python 3.12 + pinned runtime ML wheels (`server/ml/requirements.runtime.txt`).
- **Sessions**: Stored persistently in the MySQL `sessions` table via `server/sessionStore.ts` (`MySQLSessionStore`). `MemoryStore` is **not** used in production.
- **Cross-site cookies**: Production defaults to `HttpOnly; Secure; SameSite=None` so Vercel ↔ Railway requests authenticate reliably over HTTPS.

---

## Important Pre-Deployment Check (SHAP Dataset)

> **Action required before deploying to Railway from GitHub:**
> `server/ml/pipeline/explainability.py` loads `server/ml/data/processed/telco_churn_clean.csv` at runtime to construct the SHAP background sample and category mappings for `/api/predict`.
> Currently `.gitignore` ignores `/server/ml/data/processed/*.csv`, so **a fresh Git clone on Railway will NOT contain this file** unless you either:
> 1. Track only that processed file in Git:
>    ```bash
>    git add -f server/ml/data/processed/telco_churn_clean.csv
>    ```
>    *(or add `!/server/ml/data/processed/telco_churn_clean.csv` to `.gitignore`)*, **or**
> 2. Mount a Railway Volume containing `telco_churn_clean.csv` at `/app/server/ml/data/processed/telco_churn_clean.csv`.
>
> You can verify its presence at runtime via `GET /api/health` → `ml.explainabilityDatasetReady`.

The trained model artifact (`server/ml/artifacts/churn_model_v2.joblib`) and evaluation report (`server/ml/reports/final_evaluation_report.json`) are already tracked in Git and verified during Docker build.

---

## 1. External MySQL Database Setup

Create a MySQL 8+ database using any managed provider (Railway MySQL plugin, Aiven, DigitalOcean Managed MySQL, AWS RDS, or TiDB Cloud).

1. Create a database named `churn_analyzer` (or use your provider's default database name).
2. Copy the connection URI in standard format:
   ```text
   mysql://USER:PASSWORD@HOST:PORT/DATABASE
   ```
   URL-encode any special characters (`@`, `:`, `/`, `#`, `%`) in `USER` or `PASSWORD`.
3. Tables are created automatically on backend startup (`connectDB()` in `server/db.ts`):
   - `users`
   - `customers`
   - `models`
   - `sessions` (persistent Express session store)
4. **TLS / SSL**:
   - If your MySQL provider requires TLS without a custom CA file, set `MYSQL_SSL=true` on Railway.
   - If your provider supplies a CA certificate, set `MYSQL_SSL_CA` to either the certificate file path or the inline PEM string.
   - Leave `MYSQL_SSL_REJECT_UNAUTHORIZED=true` (default) unless your provider specifically uses a self-signed certificate.

---

## 2. Railway Backend Deployment

The repository includes a multi-stage `Dockerfile` (Node.js 20 + Python 3.12) and `railway.json`.

### Option A: Deploy from GitHub (Recommended)

1. Push your repository to GitHub (make sure `telco_churn_clean.csv` is available as noted above).
2. Go to [Railway](https://railway.app) → **New Project** → **Deploy from GitHub repo**.
3. Select this repository. Railway detects `railway.json` and builds using `Dockerfile`.
4. Open the service **Variables** tab and set all **Railway** variables listed in Section 4 below.
   - **Important:** Do **not** hardcode `PORT` unless needed; Railway injects `PORT` dynamically and the backend listens on `0.0.0.0:${PORT}`.
5. Wait for the build and health check (`/api/health`) to turn green.
6. Generate/copy your public Railway backend domain:
   ```text
   https://YOUR-RAILWAY-BACKEND-URL
   ```
   *(no trailing slash)*

### Option B: Deploy via Railway CLI

```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

Then configure variables via the Railway dashboard or `railway variables set KEY=VALUE` (never commit real secrets).

### What the Dockerfile Verifies at Build Time

1. Builds the frontend (`dist/public`) and Express bundle (`dist/index.cjs`).
2. Installs **only** minimal pinned Python 3.12 runtime dependencies from `server/ml/requirements.runtime.txt` (`scikit-learn==1.10.0`, `xgboost==3.4.1`, `shap==0.54.1`, `pandas==3.1.2`, `numpy==2.5.5`, `joblib==1.6.0`, `scipy==1.18.1`).
3. Installs `libgomp1` (required by XGBoost), `libstdc++6`, `ca-certificates`, and `dumb-init` (clean `SIGTERM`/`SIGINT` graceful shutdown).
4. Runs a build-time integrity check calling `load_model_bundle()` to verify SHA-256 checksum, pipeline version (`2.0.0`), threshold (`0.13`), and exact `scikit-learn` version (`1.10.0`).
5. Runs as non-root user `nodejs`.

---

## 3. Vercel Frontend Deployment

The repository includes `vercel.json` configured specifically to build **only** the React + Vite frontend (`dist/public`) with SPA routing rewrites.

1. Go to [Vercel](https://vercel.com) → **Add New…** → **Project**.
2. Import this GitHub repository.
3. Verify build settings (auto-loaded from `vercel.json`):
   - **Framework Preset:** `Vite`
   - **Install Command:** `npm ci`
   - **Build Command:** `npx vite build`
   - **Output Directory:** `dist/public`
4. Open **Settings → Environment Variables** and add:
   ```env
   VITE_API_URL=https://YOUR-RAILWAY-BACKEND-URL
   ```
   *(No trailing slash. Apply to **Production** and **Preview** if desired.)*
5. Click **Deploy**.
6. Copy your Vercel production URL (e.g. `https://your-app.vercel.app`) and set it as `APP_ORIGIN` on Railway (no trailing slash).
7. **Trigger a Railway redeploy** after updating `APP_ORIGIN` so CORS picks up the new frontend origin.

> Note: `VITE_API_URL` is baked into the frontend bundle at **build time** by Vite. Whenever you change `VITE_API_URL` in Vercel, trigger a fresh Vercel redeployment.

---

## 4. Environment Variables Reference

### Vercel (Frontend)

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `VITE_API_URL` | **Yes (prod)** | `https://YOUR-RAILWAY-BACKEND-URL` | Base URL for all frontend API requests. Leave empty in local dev to use relative `/api/...` paths. |

### Railway (Backend)

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | **Yes** | `production` | Enables strict CORS, secure cookies, `trust proxy`, and secret length validation. |
| `PORT` | Auto | *(injected by Railway)* | Dynamic listening port (defaults to `5000` locally). |
| `DATABASE_URL` | **Yes** | `mysql://USER:PASS@HOST:3306/churn_analyzer` | External MySQL 8+ connection URI. |
| `SESSION_SECRET` | **Yes** | *(32+ random chars)* | Express session signing secret. Generate with `openssl rand -base64 32`. |
| `APP_ORIGIN` | **Yes** | `https://your-app.vercel.app` | Exact allowed CORS frontend origin(s), comma-separated. Wildcard `*` is rejected in production. Falls back to `APP_URL` only if unset. |
| `APP_URL` | No | `https://your-app.vercel.app` | Legacy fallback alias if `APP_ORIGIN` is not set. Prefer `APP_ORIGIN`. |
| `SESSION_MAX_AGE` | No | `86400000` | Session duration in ms (default: 24h). |
| `COOKIE_SAMESITE` | No | `none` | Defaults to `none` in production (required for Vercel ↔ Railway cross-site auth) and `lax` in dev. |
| `COOKIE_SECURE` | No | `true` | Defaults to `true` in production and `false` in dev. Cannot be `false` when `COOKIE_SAMESITE=none` in production. |
| `MYSQL_SSL` | No | `true` | Enable TLS to managed MySQL without a custom CA file. |
| `MYSQL_SSL_CA` | No | `/path/to/ca.pem` or PEM text | Optional CA certificate for MySQL TLS. |
| `MYSQL_SSL_REJECT_UNAUTHORIZED` | No | `true` | Set `false` only if using a trusted self-signed certificate. |
| `PYTHON_EXECUTABLE` | No | `python3` | Pre-set in Dockerfile. Override only in custom non-Docker hosts. |
| `GEMINI_API_KEY` | No | `your-key` | Optional Google Gemini key for chatbot/insights. |
| `GEMINI_MODEL` | No | `gemini-2.5-flash-lite` | Optional Gemini model override. |
| `OPENAI_API_KEY` | No | `sk-...` | Optional OpenAI key for chatbot/insights. |
| `OPENAI_MODEL` | No | `gpt-4o-mini` | Optional OpenAI model override. |
| `OPENAI_ENABLED` | No | `true` | Set `false` to disable OpenAI fallback. |
| `AUTO_SEED` | No | `false` | Demo user/data seeding is disabled in production by default. |
| `DEMO_USERNAME` | No | `demo` | Used only when `AUTO_SEED=true`. |
| `DEMO_PASSWORD` | No | *(strong password)* | Used only when `AUTO_SEED=true`. |

Generate a strong `SESSION_SECRET`:

```bash
# Linux / macOS
openssl rand -base64 32

# Windows PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

---

## 5. Authentication & Cookie Behavior

- **Split domain (default)**: `https://your-app.vercel.app` ↔ `https://your-api.up.railway.app`
  - Different registrable domains (`.vercel.app` vs `.up.railway.app`), so requests are **cross-site**.
  - Express sets `trust proxy = 1`, `proxy: true` on `express-session`, and `HttpOnly; Secure; SameSite=None; Path=/`.
  - Every frontend `fetch()` sends `credentials: "include"`.
  - Logout calls `res.clearCookie("connect.sid", ...)` with matching cookie attributes so browsers properly remove the cookie.
- **Same custom domain (optional)**: e.g. `https://app.example.com` and `https://api.example.com`
  - You can optionally set `COOKIE_SAMESITE=lax` while keeping `COOKIE_SECURE=true`.
- **Local development**:
  - `NODE_ENV=development` (or unset), `VITE_API_URL` unset.
  - Cookies default to `HttpOnly; SameSite=Lax; Secure=false`.
  - CORS reflects the request origin.

---

## 6. Verification Checklist

### 1. Health Check (Railway)

```bash
curl -i https://YOUR-RAILWAY-BACKEND-URL/api/health
```

Expected `200 OK`:

```json
{
  "status": "healthy",
  "timestamp": "...",
  "uptime": 12.34,
  "database": "connected",
  "ml": {
    "modelArtifactReady": true,
    "evaluationReportReady": true,
    "explainabilityDatasetReady": true
  },
  "environment": "production",
  "version": "1.0.0"
}
```

### 2. CORS Preflight Check

```bash
curl -i -X OPTIONS https://YOUR-RAILWAY-BACKEND-URL/api/auth/login \
  -H "Origin: https://YOUR-VERCEL-FRONTEND.vercel.app" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type"
```

Confirm response includes:
- `Access-Control-Allow-Origin: https://YOUR-VERCEL-FRONTEND.vercel.app`
- `Access-Control-Allow-Credentials: true`

Requests from any other origin must **not** receive `Access-Control-Allow-Origin`.

### 3. End-to-End Frontend Flow

1. Open `https://YOUR-VERCEL-FRONTEND.vercel.app`.
2. Navigate directly to `/auth` and refresh the page (verifies Vercel SPA rewrite).
3. Register or log in → confirm `/api/auth/user` returns the user after page refresh (verifies MySQL persistent session + `SameSite=None; Secure` cookie).
4. Submit a customer prediction on `/predict` → confirm XGBoost prediction and SHAP feature contributions render.
5. Visit `/data`, `/retention-analytics`, and the retention chatbot → confirm requests succeed against Railway with credentials.
6. Log out → confirm cookie is cleared and `/api/auth/user` returns `null`.

---

## 7. Troubleshooting

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| Browser reports **CORS error** | `APP_ORIGIN` mismatch or trailing slash | Set `APP_ORIGIN=https://your-app.vercel.app` (exact origin, no trailing slash) on Railway and redeploy. |
| Login returns `200`, then `/api/auth/user` returns `null` | Cross-site cookie blocked (`SameSite=Lax` or missing HTTPS / `trust proxy`) | Verify `NODE_ENV=production`, `COOKIE_SAMESITE=none` (default), `COOKIE_SECURE=true` (default), and both Vercel & Railway use `https://`. Also check browser third-party cookie restrictions. |
| Railway crashes on boot: `SESSION_SECRET must be set...` | Missing or short `SESSION_SECRET` | Set a 32+ character random `SESSION_SECRET` in Railway variables. |
| `/api/health` returns `503` / `database: disconnected` | Wrong `DATABASE_URL`, firewall, or missing SSL | Verify `mysql://` URL format, URL-encode special chars in password, ensure database exists, and set `MYSQL_SSL=true` if required. |
| `/api/predict` fails with `MISSING_DATASET` | `telco_churn_clean.csv` missing from Railway image | Track `server/ml/data/processed/telco_churn_clean.csv` in Git or mount it via Railway volume. |
| `/api/predict` fails with `ENVIRONMENT_MISMATCH` | Installed `scikit-learn` version ≠ `1.10.0` | Install exact pins from `server/ml/requirements.runtime.txt` (handled automatically by `Dockerfile`). |
| `/api/predict` fails with `MISSING_DEPENDENCY` | Missing Python ML wheel | Rebuild using the provided `Dockerfile` which installs `server/ml/requirements.runtime.txt`. |
| Frontend still calls `https://your-app.vercel.app/api/...` | `VITE_API_URL` missing at build time | Add `VITE_API_URL=https://YOUR-RAILWAY-BACKEND-URL` in Vercel env vars and trigger a **redeploy**. |
| 404 on refreshing `/predict` or `/auth` on Vercel | Missing SPA rewrite | Ensure `vercel.json` is committed at repo root with `rewrites` to `/index.html`. |
| Python runs slow / times out on Railway | Cold subprocess startup on low-CPU tier | Increase Railway service CPU/RAM allocation; single prediction + SHAP uses `ChurnExplainer` with `max_evals=195`. |

---

## 8. Local Verification Commands

```bash
# Type check
npm run check

# Production build (client -> dist/public, server -> dist/index.cjs)
npm run build

# TypeScript unit + ML bridge tests
npx tsx --test server/ml/tests/deployment.test.ts server/ml/tests/groundedProvider.test.ts server/ml/tests/predictionInsights.test.ts server/ml/tests/pythonBridge.test.ts

# Python ML inference + SHAP tests
.venv/Scripts/python.exe -m pytest server/ml/tests/test_inference.py -v   # Windows
.venv/bin/python -m pytest server/ml/tests/test_inference.py -v           # macOS/Linux
```
