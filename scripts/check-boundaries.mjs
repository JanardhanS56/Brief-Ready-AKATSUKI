// Usage: node scripts/check-boundaries.mjs [--staged]
import { git, tryGit, ownership, isAllowed } from "./lib.mjs";

const staged = process.argv.includes("--staged");
const config = ownership();
const branch = process.env.GITHUB_HEAD_REF || git("branch", "--show-current");
const prefix = branch.split("/")[0];

// Merge commits carry other members' files. CI re-checks the real branch diff.
if (staged && tryGit("rev-parse", "-q", "--verify", "MERGE_HEAD")) process.exit(0);
// Integration branches belong to the lead and may touch anything.
if (prefix === "integration" || branch === "main") process.exit(0);

if (!config.members[prefix]) {
  console.error(`Branch "${branch}" must be named <member>/<type>-<short-name>.`);
  console.error(`Members: ${Object.keys(config.members).join(", ")}`);
  process.exit(1);
}

const range = staged ? ["--cached"] : ["origin/main...HEAD"];
const files = git("diff", "--name-only", "--no-renames", ...range)
  .split("\n")
  .filter(Boolean);
const bad = files.filter((f) => !isAllowed(f, prefix, config));

if (bad.length) {
  console.error(`${prefix} does not own:\n  ${bad.join("\n  ")}`);
  console.error(`Undo these and add a request to docs/dev/handoff/${prefix}.md`);
  process.exit(1);
}
console.log(`Boundaries OK (${files.length} files, ${prefix}).`);
