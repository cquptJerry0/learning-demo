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
