// Usage: npm run whoami -- <member>
import { writeFileSync } from "node:fs";
import { ownership, currentMember } from "./lib.mjs";

const name = process.argv[2];
const members = Object.keys(ownership().members);
if (!name) {
  console.log(currentMember() || `Not set. Run: npm run whoami -- <${members.join("|")}>`);
} else if (members.includes(name)) {
  writeFileSync(".member", `${name}\n`);
  console.log(`This machine is now "${name}".`);
} else {
  console.error(`Unknown member. Use one of: ${members.join(", ")}`);
  process.exit(1);
}
