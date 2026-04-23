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
