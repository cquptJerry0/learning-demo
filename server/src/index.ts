import { createServer } from "node:http";

import { createApp } from "./app.js";
import { config } from "./config.js";
import { prisma } from "./db/client.js";

const app = createApp(prisma);
const server = createServer(app);

server.listen(config.PORT, () => {
  console.log(`Server ready at http://localhost:${config.PORT}`);
  console.log(`REST health: http://localhost:${config.PORT}/api/health`);
  console.log(`tRPC endpoint: http://localhost:${config.PORT}/trpc`);
});

async function shutdown(signal: string) {
  console.log(`${signal} received, shutting down...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
