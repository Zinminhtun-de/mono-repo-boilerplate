import { createApp } from "./app";
import { connectDB, disconnectDB } from "./config/db";
import { env } from "./config/env";
import { initRealtime } from "./realtime";

async function main() {
  await connectDB();
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    console.log(`[api] listening on http://localhost:${env.PORT}`);
  });
  initRealtime(server);
  console.log(`[api] realtime socket.io attached on /realtime`);

  const shutdown = async (signal: string) => {
    console.log(`[api] received ${signal}, shutting down...`);
    server.close(() => console.log("[api] http server closed"));
    await disconnectDB();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((err) => {
  console.error("[api] fatal startup error", err);
  process.exit(1);
});
