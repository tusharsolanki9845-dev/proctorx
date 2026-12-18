import express from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./_core/oauth";
import { registerStorageProxy } from "./_core/storageProxy";
import { createContext } from "./_core/context";
import { isFirebaseAdminConfigured } from "./firebaseAdmin";
import { isFirebaseEmailPasswordAuthenticationConfigured } from "./firebaseAuth";
import { appRouter } from "./routers";

export function createServerApp() {
  const app = express();
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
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
