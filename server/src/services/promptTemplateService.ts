import type { PrismaClient } from "@prisma/client";

import {
  toPromptTemplateDto,
  type PromptTemplateDto,
} from "../contracts/dtos.js";
import type {
  PromptTemplateCreateInput,
  PromptTemplateUpdateInput,
} from "../contracts/schemas.js";

export async function listPromptTemplates(
  prisma: PrismaClient,
): Promise<PromptTemplateDto[]> {
  const promptTemplates = await prisma.promptTemplate.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  return promptTemplates.map(toPromptTemplateDto);
}

export async function getPromptTemplate(
  prisma: PrismaClient,
  id: string,
): Promise<PromptTemplateDto | null> {
  const promptTemplate = await prisma.promptTemplate.findUnique({
    where: { id },
  });

  return promptTemplate ? toPromptTemplateDto(promptTemplate) : null;
}

export async function createPromptTemplate(
  prisma: PrismaClient,
  input: PromptTemplateCreateInput,
): Promise<PromptTemplateDto> {
  const promptTemplate = await prisma.promptTemplate.create({
    data: input,
  });

  return toPromptTemplateDto(promptTemplate);
}

export async function updatePromptTemplate(
  prisma: PrismaClient,
  id: string,
  input: PromptTemplateUpdateInput,
): Promise<PromptTemplateDto> {
  const promptTemplate = await prisma.promptTemplate.update({
    where: { id },
    data: input,
  });

  return toPromptTemplateDto(promptTemplate);
}

export async function deletePromptTemplate(
  prisma: PrismaClient,
  id: string,
): Promise<void> {
  await prisma.promptTemplate.delete({
    where: { id },
  });
}
