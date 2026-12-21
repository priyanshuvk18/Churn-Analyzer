# =============================================================================
# Stage 1: Build Node.js frontend & backend bundles
# =============================================================================
FROM node:20-bookworm-slim AS builder

WORKDIR /app

# Copy package manifests first for better Docker layer caching
COPY package*.json ./

# Install ALL dependencies (including devDependencies needed by vite/esbuild/tsx)
RUN npm ci

# Copy application source
COPY . .

# Build client (dist/public) and server bundle (dist/index.cjs)
RUN npm run build

# Remove devDependencies after build to keep production image smaller
RUN npm prune --omit=dev && npm cache clean --force

# =============================================================================
# Stage 2: Production runtime (Python 3.12 + Node.js 20)
# Matches final_evaluation_report.json (Python 3.12, scikit-learn 1.10.0)
# =============================================================================
FROM python:3.12-slim AS production

WORKDIR /app

# Install runtime OS libraries:
# - dumb-init: proper PID 1 signal forwarding for graceful shutdown
# - libgomp1: OpenMP runtime required by XGBoost
# - libstdc++6: C++ runtime used by Node.js and ML wheels
# - ca-certificates: TLS verification for external MySQL & AI APIs
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    dumb-init \
    libgomp1 \
    libstdc++6 \
    && rm -rf /var/lib/apt/lists/*

# Copy Node.js 20 runtime binary from the official node:20-bookworm-slim image
COPY --from=builder /usr/local/bin/node /usr/local/bin/node

# Install minimal pinned Python runtime dependencies for inference & SHAP
COPY server/ml/requirements.runtime.txt ./server/ml/requirements.runtime.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r server/ml/requirements.runtime.txt

# Environment defaults (Railway injects PORT dynamically)
ENV NODE_ENV=production \
    PYTHON_EXECUTABLE=python3 \
    PYTHONUNBUFFERED=1 \
    PYTHONUTF8=1

# Create non-root user
RUN groupadd -g 1001 -r nodejs && \
    useradd -r -g nodejs -u 1001 -m nodejs

# Copy built Node.js server/client output and production node_modules
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/package*.json ./

# Copy Python ML inference pipeline, trained artifact, evaluation report,
# and processed background dataset (required by SHAP ChurnExplainer).
COPY --chown=nodejs:nodejs server/ml/predict.py ./server/ml/predict.py
COPY --chown=nodejs:nodejs server/ml/preprocess.py ./server/ml/preprocess.py
COPY --chown=nodejs:nodejs server/ml/pipeline ./server/ml/pipeline
COPY --chown=nodejs:nodejs server/ml/artifacts ./server/ml/artifacts
COPY --chown=nodejs:nodejs server/ml/reports ./server/ml/reports
COPY --chown=nodejs:nodejs server/ml/data/processed ./server/ml/data/processed

# Verify core Python ML imports and model artifact integrity at build time
RUN python3 -c "from server.ml.pipeline.registry import load_model_bundle; b = load_model_bundle(); print('Verified model:', b['model_name'], b['pipeline_version'], 'threshold:', b['threshold'])"

# Create writable uploads directory for temporary CSV processing
RUN mkdir -p /app/uploads && \
    chown -R nodejs:nodejs /app/uploads

# Switch to non-root user
USER nodejs

# Default port (Railway overrides PORT at runtime)
EXPOSE 5000

# Dynamic PORT-aware health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD node -e "const p=process.env.PORT||5000;require('http').get('http://127.0.0.1:'+p+'/api/health',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

# Use dumb-init to forward SIGTERM/SIGINT cleanly to Node.js
ENTRYPOINT ["dumb-init", "--"]

CMD ["node", "dist/index.cjs"]
