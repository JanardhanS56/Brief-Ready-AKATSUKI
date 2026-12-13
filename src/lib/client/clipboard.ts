import type { Question } from "@/contracts";

export type QuestionTone = "friendly" | "formal";

const OPTION_LETTERS = "abcdefghijklmnopqrstuvwxyz";

export function formatQuestionsMessage(questions: Question[], tone: QuestionTone): string {
  if (questions.length === 0) return "";

  const intro =
    tone === "friendly"
      ? "Hi! Thanks for reaching out — a few quick questions to protect your budget and nail the first draft (takes under 2 min):"
      : "Hello, thank you for sharing your project details. Please clarify the following points so we can protect your scope and prepare an accurate estimate:";

  const lines = [intro];
  questions.forEach((q, idx) => {
    const prompt = q.text[tone];
    if (q.options.length > 0) {
      const hasOtherOption = q.options.some((opt) => /\bother\b|\bnot sure\b/i.test(opt));
      const optionsWithFallback = hasOtherOption
        ? q.options
        : [...q.options, "Other / not sure yet"];
      const formattedOptions = optionsWithFallback
        .map((opt, optIdx) => `(${OPTION_LETTERS[optIdx] ?? optIdx + 1}) ${opt}`)
        .join(" ");
      lines.push(`${idx + 1}. ${prompt} ${formattedOptions}`);
    } else {
      lines.push(`${idx + 1}. ${prompt}`);
    }
  });

  return lines.join("\n");
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    if (typeof document !== "undefined") {
      const el = document.createElement("textarea");
      el.value = text;
      el.setAttribute("readonly", "");
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(el);
      return ok;
    }
  } catch {
    return false;
  }

  return false;
}
