import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import { createRequire } from "node:module";

const host = "127.0.0.1";
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const children = new Set();
function run(args, env) {
  const child = spawn(process.execPath, args, { env, stdio: "inherit" });
  children.add(child);
  child.once("exit", () => children.delete(child));
  return child;
}
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => {
    for (const child of children) child.kill();
    process.exit(1);
  });

async function listen(server) {
  server.listen(0, host);
  await once(server, "listening");
  return server.address().port;
}

async function suite(files, mockUrl = "") {
  const reservation = createServer();
  const port = await listen(reservation);
  reservation.close();
  await once(reservation, "close");
  // Empty values also prevent Next from importing real credentials from .env.local.
  const env = {
    ...process.env,
    TEST_PORT: String(port),
    DASHSCOPE_API_KEY: mockUrl ? "test-key" : "",
    DASHSCOPE_BASE_URL: mockUrl,
  };
  const server = run([next, "start", "-H", host, "-p", String(port)], env);
  const stopped = once(server, "exit");
  try {
    const deadline = Date.now() + 30000;
    while (true) {
      if (!children.has(server) || Date.now() > deadline)
        throw Error("Server startup failed");
      const status = await fetch(`http://${host}:${port}/api/status`, {
        signal: AbortSignal.timeout(2000),
      })
        .then((r) => r.json())
        .catch(() => null);
      if (status?.mode === (mockUrl ? "live" : "demo")) break;
      await delay(100);
    }
    const [code] = await once(run(["--test", ...files], env), "exit");
    if (code !== 0) throw Error("API tests failed");
  } finally {
    server.kill();
    await stopped;
  }
}

const [compiled] = await once(
  run(
    [
      "node_modules/typescript/bin/tsc",
      "--ignoreConfig",
      "--module",
      "commonjs",
      "--target",
      "es2022",
      "--skipLibCheck",
      "--outDir",
      "test-results/lib",
      "src/lib/progress.ts",
      "src/lib/demo-coach.ts",
    ],
    process.env,
  ),
  "exit",
);
if (compiled !== 0) throw Error("Unit test compilation failed");
await suite([
  "tests/demo.mjs",
  "tests/affinity.mjs",
  "tests/progress.mjs",
  "tests/engine.mjs",
]);
const { mock } = await import("../tests/mock-server.mjs");
try {
  await suite(["tests/live-mock.mjs"], `http://${host}:${await listen(mock)}`);
} finally {
  mock.close();
  mock.closeAllConnections();
}
