"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ChatCircleDots, X } from "@phosphor-icons/react";
import { DEMO_BOT_CONFIG, DEMO_BOT_ID } from "@/db/seed-data";
import { getContrastTextColor } from "@/lib/contrast";
import { ChatWidget } from "./ChatWidget";
import type { WidgetBotConfig } from "./types";

const FALLBACK_CONFIG: WidgetBotConfig = {
  id: DEMO_BOT_ID,
  name: DEMO_BOT_CONFIG.name,
  welcomeMessage: DEMO_BOT_CONFIG.welcomeMessage,
  tone: DEMO_BOT_CONFIG.tone,
  accentColor: DEMO_BOT_CONFIG.accentColor,
  quickPrompts: DEMO_BOT_CONFIG.quickPrompts,
  isDemo: true,
};

export function FloatingWidget({ botId = DEMO_BOT_ID }: { botId?: string }) {
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<WidgetBotConfig>(
    botId === DEMO_BOT_ID ? FALLBACK_CONFIG : { ...FALLBACK_CONFIG, id: botId },
  );
  const launcherRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch(
          `/api/bot/settings?botId=${encodeURIComponent(botId)}`,
          { cache: "no-store" },
        );
        if (!response.ok) return;
        const data = (await response.json()) as { bot?: WidgetBotConfig };
        if (active && data?.bot) setConfig(data.bot);
      } catch {
        // Tetap gunakan konfigurasi demo bawaan bila API belum tersedia.
      }
    })();
    return () => {
      active = false;
    };
  }, [botId]);

  useEffect(() => {
    const handleOpenEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ botId?: string }>).detail;
      if (detail?.botId && detail.botId !== botId) return;
      setOpen(true);
    };
    window.addEventListener("sapadesk:open-widget", handleOpenEvent);
    return () => window.removeEventListener("sapadesk:open-widget", handleOpenEvent);
  }, [botId]);

  const close = useCallback(() => {
    setOpen(false);
    launcherRef.current?.focus();
  }, []);

  const accent = config.accentColor || FALLBACK_CONFIG.accentColor;
  const accentText = getContrastTextColor(accent);
  const launcherStyle = {
    backgroundColor: accent,
    color: accentText,
  } as CSSProperties;

  return (
    <>
      {open ? (
        <div
          className="animate-pop fixed inset-x-0 bottom-0 z-40 h-[85dvh] w-full overflow-hidden rounded-t-lg border border-line bg-surface shadow-float sm:inset-x-auto sm:bottom-[88px] sm:right-5 sm:h-[560px] sm:w-[380px] sm:rounded-lg"
          role="dialog"
          aria-modal="false"
          aria-label={`Jendela chat ${config.name}`}
        >
          <ChatWidget
            botId={botId}
            initialBot={config}
            onClose={close}
            className="h-full"
          />
        </div>
      ) : null}

      <button
        ref={launcherRef}
        type="button"
        onClick={() => {
          if (open) {
            close();
          } else {
            setOpen(true);
          }
        }}
        aria-label={open ? "Tutup asisten chat" : "Buka asisten chat"}
        aria-expanded={open}
        className={`fixed bottom-5 right-5 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full shadow-float transition-transform hover:scale-105 active:scale-95 ${
          open ? "hidden sm:inline-flex" : "inline-flex"
        }`}
        style={launcherStyle}
      >
        {open ? (
          <X size={24} weight="regular" aria-hidden="true" />
        ) : (
          <ChatCircleDots size={26} weight="regular" aria-hidden="true" />
        )}
      </button>
    </>
  );
}

export default FloatingWidget;
