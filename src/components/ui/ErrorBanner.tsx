"use client";

import { ArrowClockwise, WarningCircle } from "@phosphor-icons/react";

export type ErrorBannerProps = {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
};

export function ErrorBanner({
  message,
  onRetry,
  retryLabel = "Muat ulang",
  className = "",
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className={`flex flex-col gap-3 rounded-md border px-4 py-3 sm:flex-row sm:items-center ${className}`.trim()}
      style={{
        backgroundColor: "var(--status-failed-bg)",
        borderColor: "var(--status-failed-text)",
        color: "var(--status-failed-text)",
      }}
    >
      <WarningCircle size={20} weight="regular" aria-hidden="true" className="shrink-0" />
      <p className="flex-1 text-sm font-medium leading-relaxed">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-sm border border-current px-3 text-sm font-medium transition-opacity hover:opacity-80"
        >
          <ArrowClockwise size={16} weight="regular" aria-hidden="true" />
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}

export default ErrorBanner;
