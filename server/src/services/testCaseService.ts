import type { PrismaClient } from "@prisma/client";

import { toTestCaseDto, type TestCaseDto } from "../contracts/dtos.js";
import type {
  TestCaseCreateInput,
  TestCaseUpdateInput,
} from "../contracts/schemas.js";
import { serializeKeywords } from "../shared/keywords.js";

export async function listTestCases(
  prisma: PrismaClient,
): Promise<TestCaseDto[]> {
  const testCases = await prisma.testCase.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  return testCases.map(toTestCaseDto);
}

export async function getTestCase(
  prisma: PrismaClient,
  id: string,
): Promise<TestCaseDto | null> {
  const testCase = await prisma.testCase.findUnique({
    where: { id },
  });

  return testCase ? toTestCaseDto(testCase) : null;
}

export async function createTestCase(
  prisma: PrismaClient,
  input: TestCaseCreateInput,
): Promise<TestCaseDto> {
  const testCase = await prisma.testCase.create({
    data: {
      title: input.title,
      userInput: input.userInput,
      expectedKeywords: serializeKeywords(input.expectedKeywords),
      scenario: input.scenario,
    },
  });

  return toTestCaseDto(testCase);
}

export async function updateTestCase(
  prisma: PrismaClient,
  id: string,
  input: TestCaseUpdateInput,
): Promise<TestCaseDto> {
  const testCase = await prisma.testCase.update({
    where: { id },
    data: {
      ...(input.title ? { title: input.title } : {}),
      ...(input.userInput ? { userInput: input.userInput } : {}),
      ...(input.expectedKeywords
        ? { expectedKeywords: serializeKeywords(input.expectedKeywords) }
        : {}),
      ...(input.scenario ? { scenario: input.scenario } : {}),
    },
  });

  return toTestCaseDto(testCase);
}

export async function deleteTestCase(
  prisma: PrismaClient,
  id: string,
): Promise<void> {
  await prisma.testCase.delete({
    where: { id },
  });
}
