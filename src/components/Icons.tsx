import type { ReactNode } from "react";

interface IconProps {
  className?: string;
}

function SvgIcon({ className = "h-4 w-4", children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

export function ShieldIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </SvgIcon>
  );
}

export function LockIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </SvgIcon>
  );
}

export function InfoIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </SvgIcon>
  );
}

export function DiceIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5z" />
      <path d="M12 12 20 7" />
      <path d="M12 12 4 7" />
      <path d="M12 12v9.5" />
      <circle cx="12" cy="7" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="8" cy="12.5" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="16" cy="12.5" r="0.8" fill="currentColor" stroke="none" />
    </SvgIcon>
  );
}

export function LayersIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="m12 3 9 4.8-9 4.8-9-4.8L12 3z" />
      <path d="m3 12.2 9 4.8 9-4.8" />
      <path d="m3 16.5 9 4.8 9-4.8" />
    </SvgIcon>
  );
}

export function ArrowRightIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </SvgIcon>
  );
}

export function PencilIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
    </SvgIcon>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </SvgIcon>
  );
}

export function DocumentIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M8 13h8" />
      <path d="M8 17h6" />
    </SvgIcon>
  );
}

export function MessageIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M21 12a8.5 8.5 0 0 1-12.5 7.5L3 21l1.5-5A8.5 8.5 0 1 1 21 12z" />
    </SvgIcon>
  );
}

export function ReplyIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M9 17 4 12l5-5" />
      <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
    </SvgIcon>
  );
}

export function RefreshIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M21 12a9 9 0 0 1-15.36 6.36L3 16" />
      <path d="M3 12A9 9 0 0 1 18.36 5.64L21 8" />
      <path d="M3 21v-5h5" />
      <path d="M21 3v5h-5" />
    </SvgIcon>
  );
}

export function CopyIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </SvgIcon>
  );
}

export function ChevronDownIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="m6 9 6 6 6-6" />
    </SvgIcon>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </SvgIcon>
  );
}

export function AlertMarkIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M12 6v7" />
      <path d="M12 17.5h.01" />
    </SvgIcon>
  );
}

export function QuestionMarkIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M9.5 9a2.5 2.5 0 0 1 4.9.7c0 1.7-2.4 2.3-2.4 3.8" />
      <path d="M12 17.5h.01" />
    </SvgIcon>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </SvgIcon>
  );
}

export function UsersIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="3.5" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.5a3.5 3.5 0 0 1 0 7" />
    </SvgIcon>
  );
}

export function PanelIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18" />
      <path d="M9 9v11" />
    </SvgIcon>
  );
}

export function SparkleIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="m12 3 1.9 5.6a2 2 0 0 0 1.27 1.27L21 12l-5.83 2.13a2 2 0 0 0-1.27 1.27L12 21l-1.9-5.6a2 2 0 0 0-1.27-1.27L3 12l5.83-2.13A2 2 0 0 0 10.1 8.6L12 3z" />
    </SvgIcon>
  );
}

export function UserIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 21a7 7 0 0 1 14 0" />
    </SvgIcon>
  );
}

export function PaletteIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-2 0-.6-.2-1.1-.6-1.5-.3-.3-.4-.8-.4-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.2-4-7.5-9-7.5z" />
      <circle cx="8" cy="11" r="1" fill="currentColor" stroke="none" />
      <circle cx="10.5" cy="7.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="8" r="1" fill="currentColor" stroke="none" />
    </SvgIcon>
  );
}

export function ImageIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m21 16-5-5-8 8" />
    </SvgIcon>
  );
}

export function MonitorIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <rect x="2.5" y="4" width="19" height="13" rx="2" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
    </SvgIcon>
  );
}

export function GlobeIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M3 12h18" />
      <path d="M12 2.5a14 14 0 0 1 0 19a14 14 0 0 1 0-19z" />
    </SvgIcon>
  );
}

export function PlugIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M9 3v5" />
      <path d="M15 3v5" />
      <path d="M7 8h10v3a5 5 0 0 1-10 0V8z" />
      <path d="M12 16v5" />
    </SvgIcon>
  );
}

export function CalendarIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4" />
      <path d="M8 3v4" />
      <path d="M3 10h18" />
    </SvgIcon>
  );
}

export function WalletIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M3 7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
      <path d="M16 12h4" />
      <circle cx="16.5" cy="12" r="0.6" fill="currentColor" stroke="none" />
    </SvgIcon>
  );
}

export function RotateIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </SvgIcon>
  );
}

export function CheckCircleIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <circle cx="12" cy="12" r="9.5" />
      <path d="m8.5 12.5 2.5 2.5 4.8-5.2" />
    </SvgIcon>
  );
}

export function ChecklistIcon({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M10 6h11" />
      <path d="M10 12h11" />
      <path d="M10 18h11" />
      <path d="m3 6 1.5 1.5L7 5" />
      <path d="m3 12 1.5 1.5L7 11" />
      <path d="m3 18 1.5 1.5L7 17" />
    </SvgIcon>
  );
}

export function SlotIcon({ slot, className }: { slot: string; className?: string }) {
  switch (slot) {
    case "deliverable":
      return <LayersIcon className={className} />;
    case "purpose":
      return <UsersIcon className={className} />;
    case "pages":
      return <PanelIcon className={className} />;
    case "features":
      return <SparkleIcon className={className} />;
    case "content_owner":
      return <UserIcon className={className} />;
    case "visual_style":
      return <PaletteIcon className={className} />;
    case "design_reference":
      return <ImageIcon className={className} />;
    case "platform":
      return <MonitorIcon className={className} />;
    case "hosting":
      return <GlobeIcon className={className} />;
    case "integrations":
      return <PlugIcon className={className} />;
    case "deadline":
      return <CalendarIcon className={className} />;
    case "budget":
      return <WalletIcon className={className} />;
    case "revisions":
      return <RotateIcon className={className} />;
    case "acceptance":
      return <CheckCircleIcon className={className} />;
    default:
      return <DocumentIcon className={className} />;
  }
}
