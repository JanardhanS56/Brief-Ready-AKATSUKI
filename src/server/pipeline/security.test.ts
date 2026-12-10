import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function walkTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...walkTsFiles(full));
    } else if ((full.endsWith(".ts") || full.endsWith(".tsx")) && !full.endsWith(".test.ts")) {
      out.push(full.replaceAll("\\", "/"));
    }
  }
  return out;
}

describe("security & privacy static pass (P4.2)", () => {
  const sourceFiles = walkTsFiles("src");

  it("never references GROQ_API_KEY in client or shared code", () => {
    const nonServerFiles = sourceFiles.filter(
      (f) => !f.startsWith("src/server/") && !f.startsWith("src/app/api/"),
    );
    for (const file of nonServerFiles) {
      const content = readFileSync(file, "utf8");
      expect(content, file).not.toContain("GROQ_API_KEY");
      expect(content, file).not.toMatch(/@\/server\/|from\s+["']\.\.?\/.*server\//);
    }
  });

  it("never logs request or reply text in API routes or server pipeline", () => {
    const serverFiles = sourceFiles.filter(
      (f) => f.startsWith("src/app/api/") || f.startsWith("src/server/"),
    );
    for (const file of serverFiles) {
      const content = readFileSync(file, "utf8");
      expect(content, file).not.toMatch(/console\.(log|info|warn|error|debug)\s*\(/);
    }
  });
});
