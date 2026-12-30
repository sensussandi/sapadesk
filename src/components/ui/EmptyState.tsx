"use client";

import type { ComponentType, ReactNode } from "react";
import { FolderOpen } from "@phosphor-icons/react";

type IconComponent = ComponentType<{
  size?: number | string;
  weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone";
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

export type EmptyStateProps = {
  icon?: IconComponent;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({
  icon: Icon = FolderOpen,
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-md border border-dashed border-line-strong bg-surface px-6 py-12 text-center ${className}`.trim()}
      role="status"
    >
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-subtle text-ink-secondary">
        <Icon size={24} weight="regular" aria-hidden="true" />
      </span>
      <h3 className="text-[17px] font-semibold text-ink">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-ink-secondary">{description}</p>
      {action ? <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}

export default EmptyState;
