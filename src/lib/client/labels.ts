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
    badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-300",
    cardBorderClass: "border-l-emerald-600",
  },
  unclear: {
    label: "Unclear",
    symbol: "?",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-300",
    cardBorderClass: "border-l-amber-600",
  },
  missing: {
    label: "Missing",
    symbol: "!",
    badgeClass: "bg-rose-50 text-rose-900 border-rose-300",
    cardBorderClass: "border-l-rose-600",
  },
  user_set: {
    label: "Builder decision",
    symbol: "✎",
    badgeClass: "bg-indigo-50 text-indigo-900 border-indigo-300",
    cardBorderClass: "border-l-indigo-600",
  },
};
