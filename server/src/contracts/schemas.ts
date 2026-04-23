import { z } from "zod";

const scenarioSchema = z.string().trim().min(1).default("customer_support");
const keywordsSchema = z
  .array(z.string().trim().min(1))
  .min(1, "至少提供一个关键词")
  .max(8, "关键词不要超过 8 个");

function requireAtLeastOneField<T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
) {
  return schema.refine((value) => Object.keys(value).length > 0, {
    message: "至少提供一个待更新字段",
  });
}

export const idParamsSchema = z.object({
  id: z.string().trim().min(1),
});

export const promptTemplateCreateSchema = z.object({
  name: z.string().trim().min(2).max(60),
  content: z.string().trim().min(10).max(2000),
  scenario: scenarioSchema,
});

export const promptTemplateUpdateSchema = requireAtLeastOneField(
  promptTemplateCreateSchema.partial(),
);

export const testCaseCreateSchema = z.object({
  title: z.string().trim().min(2).max(80),
  userInput: z.string().trim().min(5).max(500),
  expectedKeywords: keywordsSchema,
  scenario: scenarioSchema,
});

export const testCaseUpdateSchema = requireAtLeastOneField(
  testCaseCreateSchema.partial(),
);

export const runSummaryInputSchema = z.object({
  runId: z.string().trim().min(1),
});

export const harnessStartRunSchema = z.object({
  promptTemplateId: z.string().trim().min(1),
  testCaseIds: z
    .array(z.string().trim().min(1))
    .min(1, "至少选择一个测试用例")
    .max(20, "一次最多选择 20 个测试用例"),
});

export type PromptTemplateCreateInput = z.infer<
  typeof promptTemplateCreateSchema
>;
export type PromptTemplateUpdateInput = z.infer<
  typeof promptTemplateUpdateSchema
>;
export type TestCaseCreateInput = z.infer<typeof testCaseCreateSchema>;
export type TestCaseUpdateInput = z.infer<typeof testCaseUpdateSchema>;
export type HarnessStartRunInput = z.infer<typeof harnessStartRunSchema>;
