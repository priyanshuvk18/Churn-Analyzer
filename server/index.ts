import "./env";
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import fs from "fs";
import path from "path";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { connectDB, closeDB } from "./db";
import { closeSessionStore } from "./auth";
import { createCorsOriginHandler, resolveAppOriginSummary } from "./config";

const app = express();
const httpServer = createServer(app);
const isProd = process.env.NODE_ENV === "production";

if (isProd) {
  // Railway / reverse proxies terminate TLS and forward client IP via X-Forwarded-For.
  // Must be set before rate limiting and session middleware.
  app.set("trust proxy", 1);
}

const originConfig = resolveAppOriginSummary(process.env);
if (isProd && originConfig.origins.length === 0) {
  console.warn(
    "WARNING: Neither APP_ORIGIN nor APP_URL is configured in production. Cross-origin browser requests will be blocked by CORS.",
  );
} else if (isProd) {
  console.log(
    `[CORS] Allowing origin(s) from ${originConfig.source}: ${originConfig.origins.join(", ")}`,
  );
}

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

// Security Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", ...(isProd ? [] : ["'unsafe-eval'"])],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "blob:", "https://images.unsplash.com", "https://assets.aceternity.com"],
      connectSrc: ["'self'", "ws:", "wss:", ...originConfig.origins],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: isProd ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
}));

app.use(cors({
  origin: createCorsOriginHandler(originConfig.origins, isProd),
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
}));

// Rate Limiting (skip health checks so orchestrator probes are never throttled)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Limit each IP to 1000 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === "/api/health",
  message: "Too many requests from this IP, please try again later."
});

// Apply rate limiter to all requests
app.use(limiter);

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse && !path.startsWith("/api/auth")) {
        const serialized = JSON.stringify(capturedJsonResponse);
        logLine += ` :: ${serialized.length > 300 ? `${serialized.slice(0, 300)}...` : serialized}`;
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  await connectDB();

  const { seedMemoryStorage } = await import("./seed_mem");
  await seedMemoryStorage();

  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;

    console.error("Internal Server Error:", err);

    if (res.headersSent) {
      return next(err);
    }

    // Never leak internal error details (stack traces, DB info) to the client
    const message = status >= 500 ? "Internal Server Error" : (err.message || "Request failed");
    return res.status(status).json({ message });
  });

  if (process.env.NODE_ENV === "production") {
    const publicDir = path.resolve(__dirname, "public");
    if (fs.existsSync(publicDir)) {
      serveStatic(app);
    } else {
      log("Static frontend directory not found; running in API-only mode.");
      app.get("/", (_req, res) => {
        res.json({ service: "churn-analyzer-api", status: "ok", health: "/api/health" });
      });
    }
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
    },
    () => {
      log(`serving on port ${port}`);
    },
  );
})();

// Graceful shutdown: stop accepting requests, close session timer and DB pool
let isShuttingDown = false;
async function shutdown(signal: string) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  log(`Received ${signal}, shutting down...`);
  const forceExitTimer = setTimeout(() => {
    log("Forced exit after shutdown timeout");
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  await new Promise<void>((resolve) => {
    httpServer.close(() => resolve());
  });

  closeSessionStore();
  await closeDB();
  clearTimeout(forceExitTimer);
  process.exit(0);
}

process.on("SIGINT", () => { void shutdown("SIGINT"); });
process.on("SIGTERM", () => { void shutdown("SIGTERM"); });