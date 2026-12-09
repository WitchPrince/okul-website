import { readFile, writeFile } from "node:fs/promises";

const result = JSON.parse(await readFile(new URL("../test-results/results.json", import.meta.url), "utf8"));
const tests = [];
function collect(suites) {
  for (const suite of suites) {
    for (const spec of suite.specs ?? []) {
      tests.push({ name: spec.title, passed: spec.ok });
    }
    collect(suite.suites ?? []);
  }
}
collect(result.suites);
await writeFile(new URL("./sprint-11-results.json", import.meta.url), `${JSON.stringify({
  generatedAt: new Date().toISOString(),
  environment: "Chromium + Vite + Express + isolated MongoDB; seed ran against temporary database",
  stats: {
    total: tests.length,
    passed: result.stats.expected,
    failed: result.stats.unexpected,
    skipped: result.stats.skipped,
  },
  tests,
}, null, 2)}\n`);
