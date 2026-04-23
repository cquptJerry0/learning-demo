import { FormEvent, useEffect, useState } from "react";

import { fetchJson } from "./lib/api";
import { trpc } from "./lib/trpc";
import type {
  PromptTemplateDto,
  RunDto,
  RunItemDto,
  RunSummaryDto,
  TestCaseDto,
} from "./types";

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

export default function App() {
  const [prompts, setPrompts] = useState<PromptTemplateDto[]>([]);
  const [testCases, setTestCases] = useState<TestCaseDto[]>([]);
  const [runs, setRuns] = useState<RunDto[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState("");
  const [selectedCaseIds, setSelectedCaseIds] = useState<string[]>([]);
  const [activeRunId, setActiveRunId] = useState("");
  const [runSummary, setRunSummary] = useState<RunSummaryDto | null>(null);
  const [runItems, setRunItems] = useState<RunItemDto[]>([]);
  const [promptForm, setPromptForm] = useState(emptyPromptForm);
  const [caseForm, setCaseForm] = useState(emptyCaseForm);
  const [message, setMessage] = useState("正在加载数据...");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function bootstrap() {
    const [promptList, testCaseList, runList] = await Promise.all([
      fetchJson<PromptTemplateDto[]>("/api/prompt-templates"),
      fetchJson<TestCaseDto[]>("/api/test-cases"),
      fetchJson<RunDto[]>("/api/runs"),
    ]);

    setPrompts(promptList);
    setTestCases(testCaseList);
    setRuns(runList);

    if (!selectedPromptId && promptList[0]) {
      setSelectedPromptId(promptList[0].id);
    }

    if (selectedCaseIds.length === 0 && testCaseList.length > 0) {
      setSelectedCaseIds(testCaseList.slice(0, 2).map((item) => item.id));
    }

    const latestRun = runList[0];
    if (!activeRunId && latestRun) {
      await loadRunDetail(latestRun.id);
    } else if (!latestRun) {
      setRunSummary(null);
      setRunItems([]);
    }

    setMessage("数据已同步，可以开始实验。");
  }

  async function loadRunDetail(runId: string) {
    const [summary, items] = await Promise.all([
      trpc.harness.getRunSummary.query({ runId }),
      fetchJson<RunItemDto[]>(`/api/runs/${runId}/items`),
    ]);

    setActiveRunId(runId);
    setRunSummary(summary);
    setRunItems(items);
  }

  useEffect(() => {
    void bootstrap().catch((error: Error) => {
      setMessage(error.message);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreatePrompt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("正在创建 Prompt 模板...");

    try {
      await fetchJson<PromptTemplateDto>("/api/prompt-templates", {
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
      await fetchJson<TestCaseDto>("/api/test-cases", {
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

  async function handleStartRun() {
    if (!selectedPromptId || selectedCaseIds.length === 0) {
      setMessage("请先选择一个 Prompt 和至少一个测试用例。");
      return;
    }

    setIsSubmitting(true);
    setMessage("Harness 运行中...");

    try {
      const summary = await trpc.harness.startRun.mutate({
        promptTemplateId: selectedPromptId,
        testCaseIds: selectedCaseIds,
      });
      await bootstrap();
      await loadRunDetail(summary.runId);
      setMessage("这轮 Harness 已跑完，结果已写入数据库。");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="page-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Prompt Harness Lite</p>
          <h1>先用 REST 管资源，再用 tRPC 跑实验</h1>
          <p className="hero-copy">
            这个页面故意把两种接口风格放在一个 Demo 里：表单创建走 REST，
            启动实验和读取汇总走 tRPC。这样你能清楚看到两者各自自然的位置。
          </p>
        </div>
        <div className="hero-metrics">
          <div>
            <span>Prompt</span>
            <strong>{prompts.length}</strong>
          </div>
          <div>
            <span>Test Case</span>
            <strong>{testCases.length}</strong>
          </div>
          <div>
            <span>Runs</span>
            <strong>{runs.length}</strong>
          </div>
        </div>
      </header>

      <section className="status-bar">
        <strong>状态</strong>
        <span>{message}</span>
      </section>

      <main className="dashboard-grid">
        <section className="card">
          <div className="card-head">
            <h2>新增 Prompt 模板</h2>
            <span>REST POST</span>
          </div>
          <form className="stack-form" onSubmit={handleCreatePrompt}>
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
                placeholder="例如：安抚型 Prompt"
              />
            </label>
            <label>
              内容
              <textarea
                value={promptForm.content}
                onChange={(event) =>
                  setPromptForm((current) => ({
                    ...current,
                    content: event.target.value,
                  }))
                }
                placeholder="输入 Prompt 文本"
                rows={5}
              />
            </label>
            <button disabled={isSubmitting} type="submit">
              保存 Prompt
            </button>
          </form>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>新增测试用例</h2>
            <span>REST POST</span>
          </div>
          <form className="stack-form" onSubmit={handleCreateTestCase}>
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
                placeholder="例如：退款到账咨询"
              />
            </label>
            <label>
              用户问题
              <textarea
                value={caseForm.userInput}
                onChange={(event) =>
                  setCaseForm((current) => ({
                    ...current,
                    userInput: event.target.value,
                  }))
                }
                placeholder="输入用户会问的问题"
                rows={4}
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
                placeholder="用英文逗号分隔，例如：退款,到账,原路返回"
              />
            </label>
            <button disabled={isSubmitting} type="submit">
              保存测试用例
            </button>
          </form>
        </section>

        <section className="card span-two">
          <div className="card-head">
            <h2>发起一轮 Harness</h2>
            <span>tRPC mutation</span>
          </div>
          <div className="run-composer">
            <label className="prompt-picker">
              选择 Prompt
              <select
                value={selectedPromptId}
                onChange={(event) => setSelectedPromptId(event.target.value)}
              >
                {prompts.map((prompt) => (
                  <option key={prompt.id} value={prompt.id}>
                    {prompt.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="case-list">
              {testCases.map((testCase) => {
                const checked = selectedCaseIds.includes(testCase.id);

                return (
                  <label className="case-item" key={testCase.id}>
                    <input
                      checked={checked}
                      onChange={() =>
                        setSelectedCaseIds((current) =>
                          checked
                            ? current.filter((id) => id !== testCase.id)
                            : [...current, testCase.id],
                        )
                      }
                      type="checkbox"
                    />
                    <div>
                      <strong>{testCase.title}</strong>
                      <p>{testCase.userInput}</p>
                      <small>
                        关键词：{testCase.expectedKeywords.join("、")}
                      </small>
                    </div>
                  </label>
                );
              })}
            </div>

            <button
              className="run-button"
              disabled={isSubmitting}
              onClick={() => {
                void handleStartRun();
              }}
              type="button"
            >
              开始运行
            </button>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Run 汇总</h2>
            <span>tRPC query</span>
          </div>
          {runSummary ? (
            <div className="summary-panel">
              <div>
                <span>Prompt</span>
                <strong>{runSummary.promptName}</strong>
              </div>
              <div>
                <span>总用例数</span>
                <strong>{runSummary.totalCases}</strong>
              </div>
              <div>
                <span>通过数</span>
                <strong>{runSummary.passedCases}</strong>
              </div>
              <div>
                <span>平均分</span>
                <strong>{runSummary.averageScore}</strong>
              </div>
              <div>
                <span>通过率</span>
                <strong>{runSummary.passRate}%</strong>
              </div>
            </div>
          ) : (
            <p className="empty-state">当前还没有运行记录。</p>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>历史 Runs</h2>
            <span>REST GET</span>
          </div>
          <div className="run-timeline">
            {runs.map((run) => (
              <button
                className={`timeline-item ${run.id === activeRunId ? "active" : ""}`}
                key={run.id}
                onClick={() => {
                  void loadRunDetail(run.id);
                }}
                type="button"
              >
                <strong>{run.promptName}</strong>
                <span>
                  {run.averageScore} 分，{run.passedCases}/{run.totalCases} 通过
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="card span-two">
          <div className="card-head">
            <h2>Run 明细</h2>
            <span>REST GET</span>
          </div>
          {runItems.length > 0 ? (
            <div className="run-item-grid">
              {runItems.map((item) => (
                <article className="result-card" key={item.id}>
                  <div className="result-top">
                    <div>
                      <strong>{item.testCaseTitle}</strong>
                      <p>{item.userInput}</p>
                    </div>
                    <span className={item.passed ? "pill pass" : "pill fail"}>
                      {item.score} 分
                    </span>
                  </div>
                  <p className="result-output">{item.outputText}</p>
                  <small>
                    期待关键词：{item.expectedKeywords.join("、")}
                  </small>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">选择一次运行后，这里会展示每条测试用例的输出。</p>
          )}
        </section>
      </main>
    </div>
  );
}
