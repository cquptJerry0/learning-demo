import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";

import type { AppRouter } from "../../../../server/src/trpc/router";

export function createHarnessClient(trpcUrl: string) {
  return createTRPCProxyClient<AppRouter>({
    links: [
      httpBatchLink({
        url: trpcUrl,
      }),
    ],
  });
}
