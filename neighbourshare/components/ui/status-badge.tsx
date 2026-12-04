import type { ComponentType, SVGProps } from "react";
import type { RequestStatus } from "@/lib/domain";
import {
  BanIcon,
  CheckCircleIcon,
  ClockIcon,
  FlagIcon,
  XCircleIcon,
} from "./icons";

/**
 * A request status. "expired" is shown for a pending request whose start date
 * has passed (the database still stores it as pending).
 */
export type BadgeStatus = RequestStatus | "expired";

// Every status has a text label and an icon, so color is never the only signal.
const styles: Record<
  BadgeStatus,
  {
    label: string;
    className: string;
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
  }
> = {
  pending: { label: "Pending", className: "text-warning", Icon: ClockIcon },
  approved: {
    label: "Approved",
    className: "text-primary",
    Icon: CheckCircleIcon,
  },
  rejected: { label: "Rejected", className: "text-error", Icon: XCircleIcon },
  cancelled: { label: "Cancelled", className: "text-muted", Icon: BanIcon },
  completed: { label: "Completed", className: "text-info", Icon: FlagIcon },
  expired: { label: "Expired", className: "text-muted", Icon: ClockIcon },
};

export function StatusBadge({ status }: { status: BadgeStatus }) {
  const { label, className, Icon } = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-current bg-surface px-2.5 py-0.5 text-sm font-medium ${className}`}
    >
      <Icon className="shrink-0" />
      {label}
    </span>
  );
}
