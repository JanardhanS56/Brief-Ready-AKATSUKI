// Eval harness. STUB (janardhan). Reads data/eval/gold/*.json, see data/eval/README.md.
import { readdirSync } from "node:fs";

const cases = readdirSync("data/eval/gold").filter((f) => f.endsWith(".json"));
console.log(`eval: ${cases.length} gold cases. Metrics not implemented yet.`);
