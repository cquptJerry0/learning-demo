import { useEffect, useState } from "react";

import { fetchJson } from "./lib/api";
import { createHarnessClient } from "./lib/trpc";
import type {
  PromptTemplateDto,
  RunDto,
  RunItemDto,
  RunSummaryDto,
  TestCaseDto,
} from "./types";

interface RunCenterAppProps {
  apiBaseUrl: string;
  trpcUrl: string;
}

export default function App({ apiBaseUrl, trpcUrl }: RunCenterAppProps) {
  const [prompts, setPrompts] = useState<PromptTemplateDto[]>([]);
  const [testCases, setTestCases] = useState<TestCaseDto[]>([]);
  const [runs, setRuns] = useState<RunDto[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState("");
  const [selectedCaseIds, setSelectedCaseIds] = useState<string[]>([]);
  const [activeRunId, setActiveRunId] = useState("");
  const [runSummary, setRunSummary] = useState<RunSummaryDto | null>(null);
  const [runItems, setRunItems] = useState<RunItemDto[]>([]);
  const [message, setMessage] = useState("正在同步实验数据...");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadRunDetail(runId: string) {
    const trpc = createHarnessClient(trpcUrl);
    const [summary, items] = await Promise.all([
      trpc.harness.getRunSummary.query({ runId }),
      fetchJson<RunItemDto[]>(apiBaseUrl, `/api/runs/${runId}/items`),
    ]);

    setActiveRunId(runId);
    setRunSummary(summary);
    setRunItems(items);
  }

  async function bootstrap() {
    const [promptList, testCaseList, runList] = await Promise.all([
      fetchJson<PromptTemplateDto[]>(apiBaseUrl, "/api/prompt-templates"),
      fetchJson<TestCaseDto[]>(apiBaseUrl, "/api/test-cases"),
      fetchJson<RunDto[]>(apiBaseUrl, "/api/runs"),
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

    setMessage("实验数据已同步，可以发起新的 Harness run。");
  }

  useEffect(() => {
    void bootstrap().catch((error: Error) => {
      setMessage(error.message);
    });
  }, [apiBaseUrl, trpcUrl]);

  async function handleStartRun() {
    if (!selectedPromptId || selectedCaseIds.length === 0) {
      setMessage("请先选择一个 Prompt 和至少一个测试用例。");
      return;
    }

    setIsSubmitting(true);
    setMessage("正在发起 Harness run...");

    try {
      const trpc = createHarnessClient(trpcUrl);
      const summary = await trpc.harness.startRun.mutate({
        promptTemplateId: selectedPromptId,
        testCaseIds: selectedCaseIds,
      });
      await bootstrap();
      await loadRunDetail(summary.runId);
      setMessage("这轮 Harness 已跑完，结果已经写入数据库。");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="run-center-app">
      <header className="run-center-hero">
        <div>
          <p className="run-center-eyebrow">Run Center</p>
          <h2>实验执行交给 tRPC</h2>
          <p className="run-center-copy">
            这个微应用只负责启动实验、查看汇总和查看明细。资源维护留给
            Prompt Center，这样每个子应用都更聚焦。
          </p>
        </div>
        <div className="run-center-metrics">
          <article>
            <span>Prompt 模板</span>
            <strong>{prompts.length}</strong>
          </article>
          <article>
            <span>测试用例</span>
            <strong>{testCases.length}</strong>
          </article>
          <article>
            <span>历史 Runs</span>
            <strong>{runs.length}</strong>
          </article>
        </div>
      </header>

      <section className="run-center-status">
        <strong>状态</strong>
        <span>{message}</span>
      </section>

      <section className="run-center-grid">
        <article className="run-center-card run-center-span-two">
          <div className="run-center-card-head">
            <h3>发起一轮 Harness</h3>
            <span>tRPC mutation</span>
          </div>
          <div className="run-center-composer">
            <label className="run-center-label">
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

            <div className="run-center-case-list">
              {testCases.map((testCase) => {
                const checked = selectedCaseIds.includes(testCase.id);

                return (
                  <label className="run-center-case-item" key={testCase.id}>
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
              className="run-center-button"
              disabled={isSubmitting}
              onClick={() => {
                void handleStartRun();
              }}
              type="button"
            >
              开始运行
            </button>
          </div>
        </article>

        <article className="run-center-card">
          <div className="run-center-card-head">
            <h3>Run 汇总</h3>
            <span>tRPC query</span>
          </div>
          {runSummary ? (
            <div className="run-center-summary">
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
            <p className="run-center-empty">当前还没有实验结果。</p>
          )}
        </article>

        <article className="run-center-card">
          <div className="run-center-card-head">
            <h3>历史 Runs</h3>
            <span>REST GET</span>
          </div>
          <div className="run-center-timeline">
            {runs.map((run) => (
              <button
                className={`run-center-timeline-item ${run.id === activeRunId ? "active" : ""}`}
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
        </article>

        <article className="run-center-card run-center-span-two">
          <div className="run-center-card-head">
            <h3>Run 明细</h3>
            <span>REST GET</span>
          </div>
          {runItems.length > 0 ? (
            <div className="run-center-item-grid">
              {runItems.map((item) => (
                <article className="run-center-result-card" key={item.id}>
                  <div className="run-center-result-top">
                    <div>
                      <strong>{item.testCaseTitle}</strong>
                      <p>{item.userInput}</p>
                    </div>
                    <span
                      className={`run-center-pill ${item.passed ? "pass" : "fail"}`}
                    >
                      {item.score} 分
                    </span>
                  </div>
                  <p className="run-center-output">{item.outputText}</p>
                  <small>
                    期待关键词：{item.expectedKeywords.join("、")}
                  </small>
                </article>
              ))}
            </div>
          ) : (
            <p className="run-center-empty">选择一条历史 run 后，这里会出现明细。</p>
          )}
        </article>
      </section>
    </div>
  );
}
