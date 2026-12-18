import express from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./_core/oauth";
import { registerStorageProxy } from "./_core/storageProxy";
import { createContext } from "./_core/context";
import { isFirebaseAdminConfigured } from "./firebaseAdmin";
import { isFirebaseEmailPasswordAuthenticationConfigured } from "./firebaseAuth";
import { appRouter } from "./routers";

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 180;
const ipHits = new Map<string, number[]>();

function apiSecurityAndRateLimit(req: express.Request, res: express.Response, next: express.NextFunction) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");

  if (!req.path.startsWith("/api/trpc")) {
    next();
    return;
  }

  const forwarded = req.headers["x-forwarded-for"];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim() || req.ip || "local";
  const now = Date.now();
  const recent = (ipHits.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    res.setHeader("X-RateLimit-Remaining", "0");
    res.status(429).json({ error: "Rate limit exceeded. Please wait before retrying." });
    return;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  if (ipHits.size > 500) ipHits.clear();
  res.setHeader("X-RateLimit-Remaining", String(RATE_MAX_REQUESTS - recent.length));
  next();
}

export function createServerApp() {
  const app = express();
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.use(apiSecurityAndRateLimit);
  app.get("/api/health", (_req, res) => {
    const firebaseAdminConfigured = isFirebaseAdminConfigured();
    const firebaseAuthConfigured = isFirebaseEmailPasswordAuthenticationConfigured();
    res.json({
      ok: true,
      service: "proctorx",
      persistence: process.env.DATABASE_URL ? "mysql" : firebaseAdminConfigured ? "firestore" : "local",
      firebaseAdminConfigured,
      firebaseAuthConfigured,
      timestamp: new Date().toISOString(),
    });
  });
  registerStorageProxy(app);
  registerOAuthRoutes(app);
  app.use("/api/trpc", createExpressMiddleware({ router: appRouter, createContext }));
  return app;
}
