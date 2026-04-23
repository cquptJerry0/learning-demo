import type { PrismaClient } from "@prisma/client";
import { Router } from "express";

import { idParamsSchema } from "../contracts/schemas.js";
import { getRun, getRunItems, listRuns } from "../services/harnessService.js";

export function createRunRouter(prisma: PrismaClient) {
  const router = Router();

  router.get("/", async (_request, response) => {
    response.json(await listRuns(prisma));
  });

  router.get("/:id", async (request, response) => {
    const { id } = idParamsSchema.parse(request.params);
    response.json(await getRun(prisma, id));
  });

  router.get("/:id/items", async (request, response) => {
    const { id } = idParamsSchema.parse(request.params);
    response.json(await getRunItems(prisma, id));
  });

  return router;
}
