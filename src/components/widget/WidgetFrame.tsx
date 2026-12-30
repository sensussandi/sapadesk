"use client";

import { useState } from "react";
import { ChatCircleDots } from "@phosphor-icons/react";
import { ChatWidget } from "./ChatWidget";

export function WidgetFrame({ botId }: { botId: string }) {
  const [open, setOpen] = useState(true);

  if (!open) {
    return (
      <div className="flex h-[100dvh] w-full flex-col items-center justify-center gap-3 bg-canvas p-4 text-center">
        <p className="text-sm text-ink-secondary">Jendela chat ditutup.</p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn btn-primary"
          aria-label="Buka asisten chat"
        >
          <ChatCircleDots size={18} weight="regular" aria-hidden="true" />
          Buka Asisten Chat
        </button>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-surface">
      <ChatWidget botId={botId} onClose={() => setOpen(false)} className="h-full" />
    </div>
  );
}

export default WidgetFrame;
