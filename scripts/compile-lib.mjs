import { execFileSync } from "node:child_process";
execFileSync(
  process.execPath,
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
  { stdio: "inherit" },
);
