import type { PrismaClient } from "@prisma/client";
import { Router } from "express";

import { createPromptTemplateRouter } from "./promptTemplateRouter.js";
import { createRunRouter } from "./runRouter.js";
import { createTestCaseRouter } from "./testCaseRouter.js";

export function createRestRouter(prisma: PrismaClient) {
  const router = Router();

  router.get("/health", (_request, response) => {
    response.json({
      ok: true,
      service: "prompt-harness-lite-server",
    });
  });

  router.use("/prompt-templates", createPromptTemplateRouter(prisma));
  router.use("/test-cases", createTestCaseRouter(prisma));
  router.use("/runs", createRunRouter(prisma));

  return router;
}
