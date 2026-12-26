import "./compile-lib.mjs";
import { host, suite, listen } from "./test-server.mjs";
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
