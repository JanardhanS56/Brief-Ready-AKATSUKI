import type { Status } from "@/contracts";
import { STATUS_META } from "@/lib/client/labels";
import { AlertMarkIcon, CheckIcon, PencilIcon, QuestionMarkIcon } from "./Icons";

export interface StatusBadgeProps {
  status: Status;
  compact?: boolean;
}

export function StatusIcon({
  status,
  className = "h-3.5 w-3.5",
}: {
  status: Status;
  className?: string;
}) {
  switch (status) {
    case "confirmed":
      return <CheckIcon className={className} />;
    case "unclear":
      return <QuestionMarkIcon className={className} />;
    case "missing":
      return <AlertMarkIcon className={className} />;
    case "user_set":
      return <PencilIcon className={className} />;
  }
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-[6px] border px-2 py-0.5 font-semibold whitespace-nowrap ${
        compact ? "text-[11px]" : "text-xs"
      } ${meta.badgeClass}`}
    >
      <span aria-hidden="true" className="inline-flex items-center">
        <StatusIcon status={status} className="h-3 w-3 shrink-0" />
        <span className="sr-only">{meta.symbol}</span>
      </span>
      <span>{meta.label}</span>
    </span>
  );
}
