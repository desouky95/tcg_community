import type { HTMLAttributes } from "react";
import { cn } from "../../../lib/cn";

export type StatusBadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: "success" | "warning" | "danger" | "info";
  size?: "sm" | "md";
};

export function StatusBadge({ className, tone = "success", size = "sm", ...props }: StatusBadgeProps) {
  return (
    <span
      {...props}
      data-tone={tone}
      data-size={size}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.6875rem] font-extrabold uppercase tracking-[0.08em]",
        size === "md" && "px-3 py-1.5 text-xs",
        tone === "success" && "border-status-success-border bg-status-success-bg text-status-success-fg",
        tone === "warning" && "border-status-warning-border bg-status-warning-bg text-status-warning-fg",
        tone === "danger" && "border-status-danger-border bg-status-danger-bg text-status-danger-fg",
        tone === "info" && "border-status-info-border bg-status-info-bg text-status-info-fg",
        className,
      )}
    />
  );
}

export const Badge = StatusBadge;
