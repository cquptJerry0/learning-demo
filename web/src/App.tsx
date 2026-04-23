import { useEffect, useState } from "react";

import { ensureQiankunStarted } from "./microApps";

export default function App() {
  const [pathname, setPathname] = useState(window.location.pathname);

  useEffect(() => {
    ensureQiankunStarted();

    const handleRouteChange = () => {
      setPathname(window.location.pathname);
    };

    window.addEventListener("popstate", handleRouteChange);

    if (window.location.pathname === "/") {
      navigate("/prompt-center");
    } else {
      handleRouteChange();
    }

    return () => {
      window.removeEventListener("popstate", handleRouteChange);
    };
  }, []);

  const currentTab = pathname.startsWith("/run-center")
    ? "run-center"
    : "prompt-center";

  function navigate(nextPathname: string) {
    if (window.location.pathname === nextPathname) {
      return;
    }

    window.history.pushState({}, "", nextPathname);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }

  return (
    <div className="shell-page">
      <header className="shell-hero">
        <div>
          <p className="shell-eyebrow">Prompt Harness Lite</p>
          <h1>用 qiankun 把教学 Demo 拆成两个微前端</h1>
          <p className="shell-copy">
            这里的主应用只负责导航、解释结构、提供容器。真正的资源管理和实验执行，
            分别交给两个独立子应用。
          </p>
        </div>
        <div className="shell-topology">
          <article>
            <span>Shell</span>
            <strong>web</strong>
          </article>
          <article>
            <span>Micro App 1</span>
            <strong>prompt-center</strong>
          </article>
          <article>
            <span>Micro App 2</span>
            <strong>run-center</strong>
          </article>
        </div>
      </header>

      <section className="shell-status">
        <strong>当前微应用</strong>
        <span>
          {currentTab === "prompt-center"
            ? "Prompt Center：管理 Prompt 模板与测试用例"
            : "Run Center：发起 run 并查看实验结果"}
        </span>
      </section>

      <section className="shell-layout">
        <aside className="shell-sidebar">
          <div className="shell-panel">
            <h2>导航</h2>
            <div className="shell-nav">
              <button
                className={currentTab === "prompt-center" ? "active" : ""}
                onClick={() => navigate("/prompt-center")}
                type="button"
              >
                Prompt Center
              </button>
              <button
                className={currentTab === "run-center" ? "active" : ""}
                onClick={() => navigate("/run-center")}
                type="button"
              >
                Run Center
              </button>
            </div>
          </div>

          <div className="shell-panel">
            <h2>拆分原则</h2>
            <ul>
              <li>资源管理走一个子应用</li>
              <li>实验执行走另一个子应用</li>
              <li>后端继续共用同一套 REST 与 tRPC</li>
            </ul>
          </div>
        </aside>

        <main className="shell-micro-app-card">
          <div className="shell-micro-app-head">
            <h2>微应用容器</h2>
            <span>{pathname}</span>
          </div>
          <div id="micro-app-container" className="shell-micro-app-container" />
        </main>
      </section>
    </div>
  );
}
