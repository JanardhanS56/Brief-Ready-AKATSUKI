import { Mark, mergeAttributes, type JSONContent } from "@tiptap/react";
import type { LedgerItem, Status } from "@/contracts";
import { composeBrief } from "@/shared/composer";

export interface ProvenanceAttrs {
  slot: string;
  status: Status;
  source: string;
  quote: string;
}

const STATUS_PROVENANCE_CLASS: Record<Status, string> = {
  confirmed: "rounded-xs border-b border-emerald-500 bg-emerald-50 px-1 text-emerald-950",
  user_set: "rounded-xs border-b border-indigo-500 bg-indigo-50 px-1 text-indigo-950",
  unclear: "italic text-slate-600",
  missing: "italic text-slate-600",
};

export const ProvenanceMark = Mark.create({
  name: "provenance",

  addAttributes() {
    return {
      slot: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-slot") ?? "",
        renderHTML: (attrs) => ({ "data-slot": String(attrs.slot ?? "") }),
      },
      status: {
        default: "missing",
        parseHTML: (el) => el.getAttribute("data-status") ?? "missing",
        renderHTML: (attrs) => ({ "data-status": String(attrs.status ?? "missing") }),
      },
      source: {
        default: "none",
        parseHTML: (el) => el.getAttribute("data-source") ?? "none",
        renderHTML: (attrs) => ({ "data-source": String(attrs.source ?? "none") }),
      },
      quote: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-quote") ?? "",
        renderHTML: (attrs) => ({ "data-quote": String(attrs.quote ?? "") }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-provenance]" }];
  },

  renderHTML({ HTMLAttributes }) {
    const status = (HTMLAttributes["data-status"] as Status) ?? "missing";
    const quote = String(HTMLAttributes["data-quote"] ?? "");
    const title = quote ? `Source quote: "${quote}"` : `Status: ${status}`;

    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "data-provenance": "true",
        class: STATUS_PROVENANCE_CLASS[status] ?? "",
        title,
      }),
      0,
    ];
  },
});

function resolveProvenanceAttrs(
  item: LedgerItem | undefined,
  slot: string,
  status: Status,
): ProvenanceAttrs {
  if (!item) {
    return { slot, status, source: "none", quote: "" };
  }
  const source =
    item.status === "user_set" ? "builder" : (item.confirmedBy ?? item.evidence?.source ?? "none");
  return {
    slot,
    status,
    source,
    quote: item.evidence?.quote ?? "",
  };
}

/**
 * Converts `composeBrief(items)` into a TipTap `JSONContent` document where each
 * brief value carries a `provenance` mark referencing its slot, status, source, and quote.
 */
export function buildBriefDocument(items: LedgerItem[]): JSONContent {
  const brief = composeBrief(items);
  const bySlot = new Map(items.map((item) => [item.slot, item]));

  const fieldParagraphs: JSONContent[] = brief.fields.map((field) => {
    const attrs = resolveProvenanceAttrs(bySlot.get(field.slot), field.slot, field.status);
    return {
      type: "paragraph",
      content: [
        {
          type: "text",
          marks: [{ type: "bold" }],
          text: `${field.label}: `,
        },
        {
          type: "text",
          marks: [{ type: "provenance", attrs }],
          text: field.value,
        },
      ],
    };
  });

  const content: JSONContent[] = [
    {
      type: "heading",
      attrs: { level: 3 },
      content: [{ type: "text", text: "Project Brief" }],
    },
    ...fieldParagraphs,
  ];

  if (brief.checklist.length > 0) {
    content.push({
      type: "heading",
      attrs: { level: 3 },
      content: [{ type: "text", text: "Delivery Checklist" }],
    });
    content.push({
      type: "bulletList",
      content: brief.checklist.map((line) => ({
        type: "listItem",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: line }],
          },
        ],
      })),
    });
  }

  return { type: "doc", content };
}

function renderInlineMarkdown(nodes: JSONContent[] | undefined): string {
  if (!nodes) return "";
  return nodes
    .map((node) => {
      if (node.type === "hardBreak") return "\n";
      const text = node.text ?? renderInlineMarkdown(node.content);
      if (!text) return "";
      const marks = node.marks ?? [];
      if (marks.some((m) => m.type === "code")) return `\`${text}\``;
      const hasBold = marks.some((m) => m.type === "bold");
      const hasItalic = marks.some((m) => m.type === "italic");
      if (!hasBold && !hasItalic) return text;
      const leading = text.match(/^\s*/)?.[0] ?? "";
      const trailing = text.match(/\s*$/)?.[0] ?? "";
      const core = text.slice(leading.length, text.length - trailing.length);
      if (!core) return text;
      let out = core;
      if (hasBold) out = `**${out}**`;
      if (hasItalic) out = `*${out}*`;
      return `${leading}${out}${trailing}`;
    })
    .join("");
}

/** Converts an edited TipTap `JSONContent` brief document back into Markdown. */
export function briefDocToMarkdown(doc: JSONContent): string {
  const lines: string[] = [];
  let inChecklist = false;

  for (const node of doc.content ?? []) {
    if (node.type === "heading") {
      const text = renderInlineMarkdown(node.content).trim();
      const level = Number(node.attrs?.level ?? 2);
      const hashes = "#".repeat(Math.min(6, Math.max(1, level <= 3 ? 2 : level)));
      inChecklist = text.toLowerCase().includes("checklist");
      if (lines.length > 0) lines.push("");
      lines.push(`${hashes} ${text}`, "");
      continue;
    }

    if (node.type === "paragraph") {
      const text = renderInlineMarkdown(node.content).trim();
      if (!text) continue;
      if (text.startsWith("**") && text.includes(":**")) {
        lines.push(`- ${text}`);
      } else {
        lines.push(text);
      }
      continue;
    }

    if (node.type === "bulletList" || node.type === "orderedList") {
      (node.content ?? []).forEach((li, idx) => {
        const text = (li.content ?? [])
          .map((child) => renderInlineMarkdown(child.content).trim())
          .filter(Boolean)
          .join(" ");
        if (!text) return;
        const prefix = node.type === "orderedList" ? `${idx + 1}. ` : inChecklist ? "- [ ] " : "- ";
        lines.push(`${prefix}${text}`);
      });
    }
  }

  return lines.join("\n").trim();
}
