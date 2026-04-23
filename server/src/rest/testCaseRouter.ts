import type { PrismaClient } from "@prisma/client";
import { Router } from "express";

import {
  idParamsSchema,
  testCaseCreateSchema,
  testCaseUpdateSchema,
} from "../contracts/schemas.js";
import { AppError } from "../shared/errors.js";
import {
  createTestCase,
  deleteTestCase,
  getTestCase,
  listTestCases,
  updateTestCase,
} from "../services/testCaseService.js";

export function createTestCaseRouter(prisma: PrismaClient) {
  const router = Router();

  router.get("/", async (_request, response) => {
    response.json(await listTestCases(prisma));
  });

  router.post("/", async (request, response) => {
    const input = testCaseCreateSchema.parse(request.body);
    const created = await createTestCase(prisma, input);
    response.status(201).json(created);
  });

  router.get("/:id", async (request, response) => {
    const { id } = idParamsSchema.parse(request.params);
    const testCase = await getTestCase(prisma, id);

    if (!testCase) {
      throw new AppError(404, "TEST_CASE_NOT_FOUND", "指定的测试用例不存在");
    }

    response.json(testCase);
  });

  router.patch("/:id", async (request, response) => {
    const { id } = idParamsSchema.parse(request.params);
    const input = testCaseUpdateSchema.parse(request.body);
    response.json(await updateTestCase(prisma, id, input));
  });

  router.delete("/:id", async (request, response) => {
    const { id } = idParamsSchema.parse(request.params);
    await deleteTestCase(prisma, id);
    response.status(204).send();
  });

  return router;
}
