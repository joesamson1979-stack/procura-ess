import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import { authMiddleware } from "./middlewares/authMiddleware";
import router from "./routes";
import webhooksRouter from "./routes/webhooks";
import { logger } from "./lib/logger";
import sitemapRouter from "./routes/sitemap";

const app: Express = express();

// Trust the first hop in X-Forwarded-For so that req.ip reflects the real
// client address when running behind Replit's reverse proxy.  Required for
// express-rate-limit to key on the actual client IP rather than the shared
// proxy IP, which would otherwise cause all clients to share one rate-limit
// bucket.  "1" means: trust exactly one hop (the Replit proxy); do not trust
// the entire X-Forwarded-For chain (which clients could spoof).
app.set("trust proxy", 1);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

// --- CORS ---
// In production: allow only trusted origins (CORS_ORIGINS env var, comma-separated).
// Always allow any *.replit.dev and *.replit.app origin (Replit preview and deployment).
// In development (no CORS_ORIGINS set): reflect all origins for local convenience.
const explicitOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean)
  : [];

const corsOriginFn: cors.CorsOptions["origin"] =
  process.env.NODE_ENV === "production" || explicitOrigins.length > 0
    ? (origin, callback) => {
        if (!origin) {
          // Same-origin / server-to-server — allow
          callback(null, true);
          return;
        }
        const trusted =
          origin.endsWith(".replit.dev") ||
          origin.endsWith(".replit.app") ||
          explicitOrigins.includes(origin);
        if (trusted) {
          callback(null, true);
        } else {
          callback(new Error(`CORS: origin '${origin}' is not permitted`));
        }
      }
    : true; // dev: reflect all origins

app.use(cors({ credentials: true, origin: corsOriginFn }));

// Cookie parser must come before authMiddleware so req.cookies is populated.
app.use(cookieParser());

// Stripe webhook: must use raw body for signature verification.
// This route is registered BEFORE express.json() so the raw buffer is preserved.
// All other routes receive parsed JSON as usual.
app.use(
  "/api/webhooks/stripe",
  express.raw({ type: "application/json" }),
  webhooksRouter,
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Replit Auth session middleware — loads req.user from the session cookie.
app.use(authMiddleware);

// The API service owns this exact root path through artifact routing. Keeping
// the same router under /api below preserves the legacy endpoint consistently.
app.use("/", sitemapRouter);
app.use("/api", router);

export default app;
