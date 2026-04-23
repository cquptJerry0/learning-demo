import type { PrismaClient } from "@prisma/client";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import cors from "cors";
import express from "express";

import { config } from "./config.js";
import { createRestRouter } from "./rest/index.js";
import { errorHandler } from "./shared/errors.js";
import { appRouter } from "./trpc/router.js";

export function createApp(prisma: PrismaClient) {
  const app = express();

  app.use(
    cors({
      origin: config.CORS_ORIGIN,
    }),
  );
  app.use(express.json());

  app.use("/api", createRestRouter(prisma));
  app.use(
    "/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext: () => ({
        prisma,
      }),
    }),
  );

  app.use(errorHandler);

  return app;
}
