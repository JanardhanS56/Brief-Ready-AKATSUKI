import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

export const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

export const tryGit = (...args) => {
  try {
    return git(...args);
  } catch {
    return "";
  }
};

export const ownership = () =>
  JSON.parse(readFileSync(new URL("../ownership.json", import.meta.url), "utf8"));

export const currentMember = () =>
  existsSync(".member") ? readFileSync(".member", "utf8").trim() : "";

/** True when `member` may change `file`. */
export function isAllowed(file, member, config) {
  const own = config.members[member];
  if (!own) return false;
  const shared = [
    `docs/dev/progress/${member}.md`,
    `docs/dev/handoff/${member}.md`,
    `data/annotations/${member}/`,
  ];
  return [...own.paths, ...shared].some((p) => (p.endsWith("/") ? file.startsWith(p) : file === p));
}
