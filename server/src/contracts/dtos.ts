import type {
  PromptTemplate,
  Run,
  RunItem,
  TestCase,
} from "@prisma/client";

import { deserializeKeywords } from "../shared/keywords.js";

export interface PromptTemplateDto {
  id: string;
  name: string;
  content: string;
  scenario: string;
  createdAt: string;
  updatedAt: string;
}

export interface TestCaseDto {
  id: string;
  title: string;
  userInput: string;
  expectedKeywords: string[];
  scenario: string;
  createdAt: string;
  updatedAt: string;
}

export interface RunDto {
  id: string;
  promptTemplateId: string;
  promptName: string;
  status: string;
  provider: string;
  totalCases: number;
  passedCases: number;
  averageScore: number;
  createdAt: string;
}

export interface RunItemDto {
  id: string;
  runId: string;
  testCaseId: string;
  testCaseTitle: string;
  userInput: string;
  expectedKeywords: string[];
  outputText: string;
  score: number;
  passed: boolean;
  createdAt: string;
}

export interface RunSummaryDto {
  runId: string;
  promptName: string;
  totalCases: number;
  passedCases: number;
  averageScore: number;
  passRate: number;
}

export function toPromptTemplateDto(
  promptTemplate: PromptTemplate,
): PromptTemplateDto {
  return {
    id: promptTemplate.id,
    name: promptTemplate.name,
    content: promptTemplate.content,
    scenario: promptTemplate.scenario,
    createdAt: promptTemplate.createdAt.toISOString(),
    updatedAt: promptTemplate.updatedAt.toISOString(),
  };
}

export function toTestCaseDto(testCase: TestCase): TestCaseDto {
  return {
    id: testCase.id,
    title: testCase.title,
    userInput: testCase.userInput,
    expectedKeywords: deserializeKeywords(testCase.expectedKeywords),
    scenario: testCase.scenario,
    createdAt: testCase.createdAt.toISOString(),
    updatedAt: testCase.updatedAt.toISOString(),
  };
}

export function toRunDto(
  run: Run & { promptTemplate: Pick<PromptTemplate, "name"> },
): RunDto {
  return {
    id: run.id,
    promptTemplateId: run.promptTemplateId,
    promptName: run.promptTemplate.name,
    status: run.status,
    provider: run.provider,
    totalCases: run.totalCases,
    passedCases: run.passedCases,
    averageScore: run.averageScore,
    createdAt: run.createdAt.toISOString(),
  };
}

export function toRunItemDto(
  runItem: RunItem & { testCase: Pick<TestCase, "title" | "userInput" | "expectedKeywords"> },
): RunItemDto {
  return {
    id: runItem.id,
    runId: runItem.runId,
    testCaseId: runItem.testCaseId,
    testCaseTitle: runItem.testCase.title,
    userInput: runItem.testCase.userInput,
    expectedKeywords: deserializeKeywords(runItem.testCase.expectedKeywords),
    outputText: runItem.outputText,
    score: runItem.score,
    passed: runItem.passed,
    createdAt: runItem.createdAt.toISOString(),
  };
}

export function toRunSummaryDto(
  run: Run & { promptTemplate: Pick<PromptTemplate, "name"> },
): RunSummaryDto {
  const passRate =
    run.totalCases === 0
      ? 0
      : Math.round((run.passedCases / run.totalCases) * 100);

  return {
    runId: run.id,
    promptName: run.promptTemplate.name,
    totalCases: run.totalCases,
    passedCases: run.passedCases,
    averageScore: run.averageScore,
    passRate,
  };
}
