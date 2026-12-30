import type { ReactNode } from "react";

export type BadgeStatus = "ready" | "indexing" | "failed";
export type BadgeVariant = "up" | "down" | "neutral" | "mixed";

const STATUS_LABELS: Record<BadgeStatus, string> = {
  ready: "Siap dipakai",
  indexing: "Memproses",
  failed: "Gagal",
};

const VARIANT_LABELS: Record<BadgeVariant, string> = {
  up: "Terbantu",
  down: "Kurang tepat",
  neutral: "Belum ada feedback",
  mixed: "Campuran",
};

export type BadgeProps = {
  status?: BadgeStatus;
  variant?: BadgeVariant;
  children?: ReactNode;
  className?: string;
};

export function Badge({ status, variant, children, className = "" }: BadgeProps) {
  if (status) {
    return (
      <span
        className={`badge badge-${status} ${className}`.trim()}
        data-status={status}
      >
        {children ?? STATUS_LABELS[status]}
      </span>
    );
  }

  const resolvedVariant = variant ?? "neutral";
  return (
    <span
      className={`badge badge-${resolvedVariant} ${className}`.trim()}
      data-variant={resolvedVariant}
    >
      {children ?? VARIANT_LABELS[resolvedVariant]}
    </span>
  );
}

export default Badge;
