import type { LedgerItem, Question } from "@/contracts";
import { STATUS_META } from "@/lib/client/labels";
import { composeBrief, TBC } from "@/shared/composer";

export interface BriefPreviewPaneProps {
  items: LedgerItem[];
  questions: Question[];
}

export function BriefPreviewPane({ items, questions }: BriefPreviewPaneProps) {
  const brief = composeBrief(items);

  return (
    <section
      aria-labelledby="brief-pane-heading"
      className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="border-b border-slate-200 px-4 py-3">
        <h2
          id="brief-pane-heading"
          className="text-xs font-semibold tracking-wider text-slate-700 uppercase"
        >
          Draft Brief
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Assembled strictly from verified items. Unresolved fields read &ldquo;{TBC}&rdquo;.
        </p>
      </div>

      <div className="flex-1 space-y-5 p-4">
        <dl className="space-y-2.5 text-sm">
          {brief.fields.map((field) => {
            const isTbc = field.value === TBC;
            const meta = STATUS_META[field.status];
            return (
              <div
                key={field.slot}
                className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2"
              >
                <dt className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                  <span>{field.label}</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                  >
                    <span aria-hidden="true">{meta.symbol}</span>
                    <span>{meta.label}</span>
                  </span>
                </dt>
                <dd
                  className={`mt-1 text-sm ${
                    isTbc ? "text-slate-500 italic" : "font-medium text-slate-900"
                  }`}
                >
                  {field.value}
                </dd>
              </div>
            );
          })}
        </dl>

        <div>
          <h3 className="text-xs font-semibold tracking-wider text-slate-700 uppercase">
            Delivery Checklist
          </h3>
          {brief.checklist.length > 0 ? (
            <ul className="mt-2 space-y-1.5 text-sm text-slate-800">
              {brief.checklist.map((line, idx) => (
                <li key={`${idx}-${line}`} className="flex items-start gap-2">
                  <span aria-hidden="true" className="mt-0.5 text-emerald-700">
                    ☐
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-xs text-slate-500">
              No settled deliverable or scope items yet.
            </p>
          )}
        </div>

        {questions.length > 0 && (
          <div className="border-t border-slate-200 pt-4">
            <h3 className="text-xs font-semibold tracking-wider text-slate-700 uppercase">
              Client Questions ({questions.length})
            </h3>
            <ol className="mt-2 space-y-2 text-xs text-slate-700">
              {questions.map((q, index) => (
                <li key={q.id} className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {index + 1}. {q.text.friendly}
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                        q.mustAsk ? "bg-rose-100 text-rose-900" : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {q.mustAsk ? "Must ask" : "Nice to ask"}
                    </span>
                  </div>
                  {q.options.length > 0 && (
                    <p className="mt-1 text-slate-600">Options: {q.options.join(" · ")}</p>
                  )}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
