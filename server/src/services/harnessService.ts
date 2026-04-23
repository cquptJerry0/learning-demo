import { RunStatus, type PrismaClient } from "@prisma/client";

import {
  toRunDto,
  toRunItemDto,
  toRunSummaryDto,
  type RunDto,
  type RunItemDto,
  type RunSummaryDto,
} from "../contracts/dtos.js";
import type { HarnessStartRunInput } from "../contracts/schemas.js";
import { generateMockReply, scoreMockReply } from "../providers/mockHarness.js";
import { AppError } from "../shared/errors.js";
import { deserializeKeywords } from "../shared/keywords.js";

export async function listRuns(prisma: PrismaClient): Promise<RunDto[]> {
  const runs = await prisma.run.findMany({
    include: {
      promptTemplate: {
        select: {
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return runs.map(toRunDto);
}

export async function getRun(prisma: PrismaClient, id: string): Promise<RunDto> {
  const run = await prisma.run.findUnique({
    where: { id },
    include: {
      promptTemplate: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!run) {
    throw new AppError(404, "RUN_NOT_FOUND", "指定的运行记录不存在");
  }

  return toRunDto(run);
}

export async function getRunItems(
  prisma: PrismaClient,
  runId: string,
): Promise<RunItemDto[]> {
  const run = await prisma.run.findUnique({
    where: { id: runId },
    select: { id: true },
  });

  if (!run) {
    throw new AppError(404, "RUN_NOT_FOUND", "指定的运行记录不存在");
  }

  const items = await prisma.runItem.findMany({
    where: { runId },
    include: {
      testCase: {
        select: {
          title: true,
          userInput: true,
          expectedKeywords: true,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  return items.map(toRunItemDto);
}

export async function getRunSummary(
  prisma: PrismaClient,
  runId: string,
): Promise<RunSummaryDto> {
  const run = await prisma.run.findUnique({
    where: { id: runId },
    include: {
      promptTemplate: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!run) {
    throw new AppError(404, "RUN_NOT_FOUND", "指定的运行记录不存在");
  }

  return toRunSummaryDto(run);
}

export async function startRun(
  prisma: PrismaClient,
  input: HarnessStartRunInput,
): Promise<RunSummaryDto> {
  const promptTemplate = await prisma.promptTemplate.findUnique({
    where: {
      id: input.promptTemplateId,
    },
  });

  if (!promptTemplate) {
    throw new AppError(404, "PROMPT_NOT_FOUND", "指定的 Prompt 模板不存在");
  }

  const uniqueTestCaseIds = [...new Set(input.testCaseIds)];
  const testCases = await prisma.testCase.findMany({
    where: {
      id: {
        in: uniqueTestCaseIds,
      },
    },
  });

  if (testCases.length !== uniqueTestCaseIds.length) {
    throw new AppError(400, "TEST_CASE_NOT_FOUND", "存在无效的测试用例 ID");
  }

  const orderedTestCases = uniqueTestCaseIds.map((id) => {
    const testCase = testCases.find((item) => item.id === id);
    if (!testCase) {
      throw new AppError(400, "TEST_CASE_NOT_FOUND", "存在无效的测试用例 ID");
    }

    return testCase;
  });

  const evaluatedItems = orderedTestCases.map((testCase) => {
    const expectedKeywords = deserializeKeywords(testCase.expectedKeywords);
    const outputText = generateMockReply(
      {
        name: promptTemplate.name,
        content: promptTemplate.content,
      },
      {
        userInput: testCase.userInput,
        expectedKeywords,
      },
    );
    const evaluation = scoreMockReply(outputText, expectedKeywords);

    return {
      testCaseId: testCase.id,
      outputText,
      score: evaluation.score,
      passed: evaluation.passed,
    };
  });

  const passedCases = evaluatedItems.filter((item) => item.passed).length;
  const averageScore =
    evaluatedItems.length === 0
      ? 0
      : Math.round(
          (evaluatedItems.reduce((sum, item) => sum + item.score, 0) /
            evaluatedItems.length) *
            10,
        ) / 10;

  const run = await prisma.run.create({
    data: {
      promptTemplateId: promptTemplate.id,
      status: RunStatus.completed,
      provider: "mock",
      totalCases: evaluatedItems.length,
      passedCases,
      averageScore,
      items: {
        create: evaluatedItems,
      },
    },
    include: {
      promptTemplate: {
        select: {
          name: true,
        },
      },
    },
  });

  return toRunSummaryDto(run);
}
