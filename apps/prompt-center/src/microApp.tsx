import { StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";

import App from "./App";
import "./styles.css";

declare global {
  interface Window {
    __POWERED_BY_QIANKUN__?: boolean;
    ["prompt-center"]?: {
      bootstrap: typeof bootstrap;
      mount: typeof mount;
      unmount: typeof unmount;
    };
  }
}

interface MicroAppProps {
  apiBaseUrl?: string;
  container?: Element | DocumentFragment;
}

const defaultApiBaseUrl = "http://localhost:3001";

let root: Root | null = null;

function resolveMountNode(container?: Element | DocumentFragment) {
  if (container) {
    const node = container.querySelector("#root");
    if (node instanceof HTMLElement) {
      return node;
    }
  }

  const rootNode = document.querySelector("#root");
  if (!(rootNode instanceof HTMLElement)) {
    throw new Error("Prompt Center 未找到挂载节点 #root");
  }

  return rootNode;
}

function render(props: MicroAppProps = {}) {
  const mountNode = resolveMountNode(props.container);
  root?.unmount();
  root = createRoot(mountNode);
  root.render(
    <StrictMode>
      <App apiBaseUrl={props.apiBaseUrl ?? defaultApiBaseUrl} />
    </StrictMode>,
  );
}

export async function bootstrap() {}

export async function mount(props: MicroAppProps = {}) {
  render(props);
}

export async function unmount() {
  root?.unmount();
  root = null;
}

window["prompt-center"] = {
  bootstrap,
  mount,
  unmount,
};

if (!window.__POWERED_BY_QIANKUN__) {
  void mount();
}
