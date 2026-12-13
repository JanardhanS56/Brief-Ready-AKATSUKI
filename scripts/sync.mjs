// Read-only: fetches and reports. Never changes your files.
import { git, tryGit, currentMember } from "./lib.mjs";

git("fetch", "--prune", "origin");
const branch = git("branch", "--show-current");
const dirty = git("status", "--porcelain");
const [behind, ahead] = git("rev-list", "--left-right", "--count", "origin/main...HEAD").split(
  /\s+/,
);

console.log(`member: ${currentMember() || "NOT SET"}`);
console.log(`branch: ${branch} (behind main ${behind}, ahead ${ahead})`);
console.log(`uncommitted: ${dirty ? `\n${dirty}` : "none"}`);

console.log("\nBranches not yet merged into main:");
const refs = git("branch", "-r", "--no-merged", "origin/main", "--format=%(refname:short)")
  .split("\n")
  .filter(Boolean);
for (const ref of refs) {
  const member = ref.replace("origin/", "").split("/")[0];
  console.log(`- ${ref}: ${tryGit("log", "-1", "--format=%s (%cr)", ref)}`);
  const notes = tryGit("show", `${ref}:docs/dev/progress/${member}.md`);
  const start = notes.lastIndexOf("\n## ");
  if (start >= 0) console.log(notes.slice(start).trim().replace(/^/gm, "    "));
}
if (!refs.length) console.log("- none");

if (Number(behind) > 0) {
  console.log("\nACTION: you are behind main. Commit your work, then: git merge origin/main");
  process.exitCode = 2;
}
