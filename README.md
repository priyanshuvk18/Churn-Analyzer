# Churn Analyzer

A full-stack customer churn prediction and retention analytics platform. Upload customer data, train ML models, get AI-powered churn predictions, and run retention campaigns -- all from a single dashboard.

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS, Radix UI, Recharts, Framer Motion
- **Backend:** Express 5, TypeScript, Vite
- **Database:** MySQL 8+ (via `mysql2` with raw SQL)
- **ML/AI:** Python (scikit-learn, xgboost), OpenAI API, Google GenAI
- **Auth:** Passport.js with session-based authentication
- **Deployment:** Docker

## Features

- **Customer Data Management** -- Upload CSV datasets, view and manage customer records
- **Churn Prediction** -- Train ML models (Random Forest, XGBoost, Logistic Regression) on your data and predict churn risk
- **AI Insights** -- OpenAI/Google GenAI-powered churn analysis and explanations
- **Model Monitoring** -- Track accuracy, precision, recall, F1 score; detect data drift and performance degradation
- **Retention Engine** -- Get recommended retention tactics, auto-apply high-confidence strategies
- **A/B Testing** -- Create and compare retention campaign variants
- **Retention Chatbot** -- AI chatbot for retention strategy Q&A
- **Email Campaigns** -- Send targeted retention emails (SMTP integration)
- **Dashboard & Analytics** -- Interactive charts for churn distribution, segments, risk levels, and cost analysis
- **Authentication** -- User registration and login with secure session management

## Prerequisites

- Node.js 20+
- Python 3.10+ with pip (for ML training scripts)
- MySQL 8+ database (local or managed service)
- Docker (optional)

## Getting Started

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd Churn-Analyzer
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and set at minimum:

```properties
DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/churn_analyzer
OPENAI_API_KEY=sk-your-api-key
SESSION_SECRET=your-super-secret-32-char-minimum-key
```

Create the `churn_analyzer` database in MySQL before starting the app. The app creates its tables automatically at startup.

### 3. Install dependencies

```bash
npm install
pip install scikit-learn pandas numpy xgboost
```

### 4. Run the app

**With Docker:**

```bash
docker build -t churn-analyzer .
docker run -p 5000:5000 \
  -e OPENAI_API_KEY=sk-... \
  -e SESSION_SECRET=... \
  churn-analyzer
```

**Without Docker:**

```bash
npm run dev
```

The app will be available at `http://localhost:5000`.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server with hot-reload |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run check` | Type-check with tsgo |

## Project Structure

```
Churn-Analyzer/
  client/           # React frontend
    src/
      components/   # UI components
      pages/        # Route pages (Dashboard, Models, Predict, etc.)
      hooks/        # Custom React hooks
      lib/          # Utility functions
  server/           # Express backend
    ml/             # ML training, prediction, AI, monitoring, retention engine
    routes.ts       # API route definitions
    storage.ts      # Database access layer
    auth.ts         # Authentication setup
    db.ts           # MySQL database connection and schema
  shared/           # Shared types, schemas, route definitions
    schema.ts       # Zod schemas and TypeScript interfaces
    models/         # Shared model definitions (auth types)
  script/           # Build scripts
```

## Environment Variables

See [`.env.example`](.env.example) for the full list. Key variables:

| Variable | Required | Description |
|---|---|---|
| `OPENAI_API_KEY` | No* | OpenAI API key for AI features (falls back to mock responses if absent) |
| `GEMINI_API_KEY` | No* | Google Gemini API key (alternative to OpenAI) |
| `SESSION_SECRET` | Yes | Secret for session encryption (32+ chars) |
| `DATABASE_URL` | Yes | MySQL connection URL, e.g. `mysql://USER:PASSWORD@HOST:3306/churn_analyzer` |
| `PORT` | No | Server port (default: 5000) |
| `AUTO_APPLY_CONFIDENCE_THRESHOLD` | No | Confidence threshold for auto-applying retention tactics |

> *At least one AI API key is needed for AI-powered insights. Without any, the app uses heuristic predictions and mock responses.

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed cloud deployment guides covering AWS, Azure, Google Cloud, DigitalOcean, and Railway.

## Database Setup

See [SETUP.md](SETUP.md) for manual database installation instructions if not using Docker.

## License

MIT
