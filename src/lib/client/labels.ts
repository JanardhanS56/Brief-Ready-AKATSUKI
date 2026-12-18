import type { ProjectType, Status } from "@/contracts";

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  website: "Website",
  landing_page: "Landing page",
  ecommerce: "E-commerce store",
  mobile_app: "Mobile app",
  branding: "Branding / design",
  content: "Content writing",
  other: "Other",
};

export interface StatusMeta {
  label: string;
  symbol: string;
  badgeClass: string;
  cardBorderClass: string;
}

export const STATUS_META: Record<Status, StatusMeta> = {
  confirmed: {
    label: "Confirmed",
    symbol: "✓",
    badgeClass: "bg-[var(--confirmed-bg)] text-[var(--confirmed)] border-[var(--confirmed-border)]",
    cardBorderClass: "border-l-[var(--confirmed)]",
  },
  unclear: {
    label: "Unclear",
    symbol: "?",
    badgeClass: "bg-[var(--unclear-bg)] text-[var(--unclear)] border-[var(--unclear-border)]",
    cardBorderClass: "border-l-[var(--unclear)]",
  },
  missing: {
    label: "Missing",
    symbol: "!",
    badgeClass: "bg-[var(--missing-bg)] text-[var(--missing)] border-[var(--missing-border)]",
    cardBorderClass: "border-l-[var(--missing)]",
  },
  user_set: {
    label: "Builder decision",
    symbol: "✎",
    badgeClass: "bg-[var(--builder-bg)] text-[var(--builder)] border-[var(--builder-border)]",
    cardBorderClass: "border-l-[var(--builder)]",
  },
};
