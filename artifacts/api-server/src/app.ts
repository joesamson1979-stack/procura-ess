import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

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

// Clerk proxy MUST be first — it streams raw bytes before body parsers
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());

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

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
);

app.use("/api", router);

export default app;
