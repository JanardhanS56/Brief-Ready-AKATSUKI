// Eval harness. STUB (janardhan). Reads data/eval/gold/*.json, see data/eval/README.md.
import { existsSync, readdirSync } from "node:fs";

const dir = "data/eval/gold";
const cases = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")) : [];
console.log(`eval: ${cases.length} gold cases. Metrics not implemented yet.`);
