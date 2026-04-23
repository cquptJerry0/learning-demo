import {
  registerMicroApps,
  start,
  type Entry,
  type RegistrableApp,
} from "qiankun";

const defaultApiBaseUrl = "http://localhost:3001";
const defaultTrpcUrl = "http://localhost:3001/trpc";
const defaultPromptCenterEntry = "http://localhost:7101";
const defaultRunCenterEntry = "http://localhost:7102";

let started = false;

interface ShellMicroAppProps {
  apiBaseUrl: string;
  trpcUrl?: string;
}

function normalizeBaseUrl(url: string) {
  return url.replace(/\/+$/, "");
}

function createEntry(
  baseUrl: string,
  scriptName: string,
  styleName: string,
): Entry {
  const assetBaseUrl = normalizeBaseUrl(baseUrl);

  return {
    html: "<div id='root'></div>",
    scripts: [`${assetBaseUrl}/${scriptName}`],
    styles: [`${assetBaseUrl}/${styleName}`],
  };
}

function buildRegistrableApps(): RegistrableApp<ShellMicroAppProps>[] {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? defaultApiBaseUrl;
  const trpcUrl = import.meta.env.VITE_TRPC_URL ?? defaultTrpcUrl;
  const promptCenterEntry =
    import.meta.env.VITE_PROMPT_CENTER_ENTRY ?? defaultPromptCenterEntry;
  const runCenterEntry =
    import.meta.env.VITE_RUN_CENTER_ENTRY ?? defaultRunCenterEntry;

  return [
    {
      name: "prompt-center",
      entry: createEntry(
        promptCenterEntry,
        "prompt-center.js",
        "prompt-center.css",
      ),
      container: "#micro-app-container",
      activeRule: "/prompt-center",
      props: {
        apiBaseUrl,
      },
    },
    {
      name: "run-center",
      entry: createEntry(runCenterEntry, "run-center.js", "run-center.css"),
      container: "#micro-app-container",
      activeRule: "/run-center",
      props: {
        apiBaseUrl,
        trpcUrl,
      },
    },
  ];
}

export function ensureQiankunStarted() {
  if (started) {
    return;
  }

  registerMicroApps(buildRegistrableApps());

  start({
    prefetch: false,
    singular: true,
  });

  started = true;
}
