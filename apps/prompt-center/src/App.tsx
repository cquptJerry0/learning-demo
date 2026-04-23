import { FormEvent, useEffect, useState } from "react";

import { fetchJson } from "./lib/api";
import type { PromptTemplateDto, TestCaseDto } from "./types";

interface PromptCenterAppProps {
  apiBaseUrl: string;
}

const emptyPromptForm = {
  name: "",
  content: "",
  scenario: "customer_support",
};

const emptyCaseForm = {
  title: "",
  userInput: "",
  expectedKeywords: "",
  scenario: "customer_support",
};

export default function App({ apiBaseUrl }: PromptCenterAppProps) {
  const [prompts, setPrompts] = useState<PromptTemplateDto[]>([]);
  const [testCases, setTestCases] = useState<TestCaseDto[]>([]);
  const [message, setMessage] = useState("正在同步 Prompt 与 Test Case...");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [promptForm, setPromptForm] = useState(emptyPromptForm);
  const [caseForm, setCaseForm] = useState(emptyCaseForm);

  async function bootstrap() {
    const [promptList, testCaseList] = await Promise.all([
      fetchJson<PromptTemplateDto[]>(apiBaseUrl, "/api/prompt-templates"),
      fetchJson<TestCaseDto[]>(apiBaseUrl, "/api/test-cases"),
    ]);

    setPrompts(promptList);
    setTestCases(testCaseList);
    setMessage("资源已同步，可以继续维护 Prompt 和测试用例。");
  }

  useEffect(() => {
    void bootstrap().catch((error: Error) => {
      setMessage(error.message);
    });
  }, [apiBaseUrl]);

  async function handleCreatePrompt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("正在创建 Prompt 模板...");

    try {
      await fetchJson<PromptTemplateDto>(apiBaseUrl, "/api/prompt-templates", {
        method: "POST",
        body: JSON.stringify(promptForm),
      });
      setPromptForm(emptyPromptForm);
      await bootstrap();
      setMessage("Prompt 模板创建成功。");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCreateTestCase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("正在创建测试用例...");

    try {
      await fetchJson<TestCaseDto>(apiBaseUrl, "/api/test-cases", {
        method: "POST",
        body: JSON.stringify({
          ...caseForm,
          expectedKeywords: caseForm.expectedKeywords
            .split(",")
            .map((keyword) => keyword.trim())
            .filter(Boolean),
        }),
      });
      setCaseForm(emptyCaseForm);
      await bootstrap();
      setMessage("测试用例创建成功。");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="prompt-center-app">
      <header className="prompt-center-hero">
        <div>
          <p className="prompt-center-eyebrow">Prompt Center</p>
          <h2>资源管理交给 REST</h2>
          <p className="prompt-center-copy">
            这个微应用只负责维护两类资源：Prompt 模板和测试用例。它不直接执行
            Harness run，这样边界会更清楚。
          </p>
        </div>
        <div className="prompt-center-metrics">
          <article>
            <span>Prompt 模板数</span>
            <strong>{prompts.length}</strong>
          </article>
          <article>
            <span>测试用例数</span>
            <strong>{testCases.length}</strong>
          </article>
        </div>
      </header>

      <section className="prompt-center-status">
        <strong>状态</strong>
        <span>{message}</span>
      </section>

      <section className="prompt-center-grid">
        <article className="prompt-center-card">
          <div className="prompt-center-card-head">
            <h3>新增 Prompt 模板</h3>
            <span>REST POST</span>
          </div>
          <form className="prompt-center-form" onSubmit={handleCreatePrompt}>
            <label>
              名称
              <input
                value={promptForm.name}
                onChange={(event) =>
                  setPromptForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                placeholder="例如：更强安抚版 Prompt"
              />
            </label>
            <label>
              内容
              <textarea
                rows={5}
                value={promptForm.content}
                onChange={(event) =>
                  setPromptForm((current) => ({
                    ...current,
                    content: event.target.value,
                  }))
                }
                placeholder="输入 Prompt 正文"
              />
            </label>
            <button disabled={isSubmitting} type="submit">
              保存 Prompt
            </button>
          </form>
        </article>

        <article className="prompt-center-card">
          <div className="prompt-center-card-head">
            <h3>新增测试用例</h3>
            <span>REST POST</span>
          </div>
          <form className="prompt-center-form" onSubmit={handleCreateTestCase}>
            <label>
              标题
              <input
                value={caseForm.title}
                onChange={(event) =>
                  setCaseForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                placeholder="例如：商品少件咨询"
              />
            </label>
            <label>
              用户问题
              <textarea
                rows={4}
                value={caseForm.userInput}
                onChange={(event) =>
                  setCaseForm((current) => ({
                    ...current,
                    userInput: event.target.value,
                  }))
                }
                placeholder="输入用户会问的问题"
              />
            </label>
            <label>
              关键词
              <input
                value={caseForm.expectedKeywords}
                onChange={(event) =>
                  setCaseForm((current) => ({
                    ...current,
                    expectedKeywords: event.target.value,
                  }))
                }
                placeholder="例如：少件,订单,客服"
              />
            </label>
            <button disabled={isSubmitting} type="submit">
              保存测试用例
            </button>
          </form>
        </article>

        <article className="prompt-center-card prompt-center-span-two">
          <div className="prompt-center-card-head">
            <h3>Prompt 模板列表</h3>
            <span>REST GET</span>
          </div>
          <div className="prompt-center-list">
            {prompts.map((prompt) => (
              <article className="prompt-center-item" key={prompt.id}>
                <div>
                  <strong>{prompt.name}</strong>
                  <p>{prompt.content}</p>
                </div>
                <small>{prompt.scenario}</small>
              </article>
            ))}
          </div>
        </article>

        <article className="prompt-center-card prompt-center-span-two">
          <div className="prompt-center-card-head">
            <h3>测试用例列表</h3>
            <span>REST GET</span>
          </div>
          <div className="prompt-center-list">
            {testCases.map((testCase) => (
              <article className="prompt-center-item" key={testCase.id}>
                <div>
                  <strong>{testCase.title}</strong>
                  <p>{testCase.userInput}</p>
                </div>
                <small>{testCase.expectedKeywords.join("、")}</small>
              </article>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
