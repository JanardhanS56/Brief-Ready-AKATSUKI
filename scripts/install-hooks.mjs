import { tryGit } from "./lib.mjs";
if (tryGit("rev-parse", "--is-inside-work-tree") === "true") {
  tryGit("config", "core.hooksPath", ".githooks");
}
