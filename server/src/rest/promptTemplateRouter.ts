import type { PrismaClient } from "@prisma/client";
import { Router } from "express";

import {
  idParamsSchema,
  promptTemplateCreateSchema,
  promptTemplateUpdateSchema,
} from "../contracts/schemas.js";
import { AppError } from "../shared/errors.js";
import {
  createPromptTemplate,
  deletePromptTemplate,
  getPromptTemplate,
  listPromptTemplates,
  updatePromptTemplate,
} from "../services/promptTemplateService.js";

export function createPromptTemplateRouter(prisma: PrismaClient) {
  const router = Router();

  router.get("/", async (_request, response) => {
    response.json(await listPromptTemplates(prisma));
  });

  router.post("/", async (request, response) => {
    const input = promptTemplateCreateSchema.parse(request.body);
    const created = await createPromptTemplate(prisma, input);
    response.status(201).json(created);
  });

  router.get("/:id", async (request, response) => {
    const { id } = idParamsSchema.parse(request.params);
    const promptTemplate = await getPromptTemplate(prisma, id);

    if (!promptTemplate) {
      throw new AppError(404, "PROMPT_NOT_FOUND", "指定的 Prompt 模板不存在");
    }

    response.json(promptTemplate);
  });

  router.patch("/:id", async (request, response) => {
    const { id } = idParamsSchema.parse(request.params);
    const input = promptTemplateUpdateSchema.parse(request.body);
    response.json(await updatePromptTemplate(prisma, id, input));
  });

  router.delete("/:id", async (request, response) => {
    const { id } = idParamsSchema.parse(request.params);
    await deletePromptTemplate(prisma, id);
    response.status(204).send();
  });

  return router;
}
