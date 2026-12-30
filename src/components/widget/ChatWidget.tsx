"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  ArrowCounterClockwise,
  PaperPlaneRight,
  ThumbsDown,
  ThumbsUp,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { getContrastTextColor } from "@/lib/contrast";
import { MAX_CHAT_MESSAGE_LENGTH } from "@/lib/validation";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { MessageBubble } from "./MessageBubble";
import { SourceChips } from "./SourceChips";
import type { ChatMessage, ChatSource, WidgetBotConfig } from "./types";

const FALLBACK_PREVIEW_BOT: WidgetBotConfig = {
  id: "preview",
  name: "Senja",
  welcomeMessage:
    "Halo! Saya Senja, asisten Kopi Senja Roastery. Silakan tanya soal menu, harga, jam buka, cara pesan, atau promo.",
  tone: "casual",
  accentColor: "#C2410C",
  quickPrompts: [
    "Kopi apa yang tidak terlalu manis dan harganya di bawah 35 ribu?",
    "Jam buka dan lokasi cabang di mana saja?",
  ],
  isDemo: true,
};

type WidgetError = {
  message: string;
  retryText?: string;
};

export type ChatWidgetProps = {
  botId: string;
  initialBot?: WidgetBotConfig;
  mode?: "live" | "preview";
  previewBot?: WidgetBotConfig;
  onClose?: () => void;
  className?: string;
};

function createId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // Lanjut ke fallback acak.
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function parseSourcesHeader(value: string | null): ChatSource[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ChatSource =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as ChatSource).title === "string" &&
          typeof (item as ChatSource).documentId === "string",
      )
      .map((item) => ({ documentId: item.documentId, title: item.title }));
  } catch {
    return [];
  }
}

export function ChatWidget({
  botId,
  initialBot,
  mode = "live",
  previewBot,
  onClose,
  className = "",
}: ChatWidgetProps) {
  const isPreview = mode === "preview";
  const inputId = useId();

  const [config, setConfig] = useState<WidgetBotConfig | null>(
    !isPreview && initialBot ? initialBot : null,
  );
  const [configLoading, setConfigLoading] = useState<boolean>(!isPreview && !initialBot);
  const [configError, setConfigError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<WidgetError | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [feedbackSavingId, setFeedbackSavingId] = useState<string | null>(null);

  const conversationIdRef = useRef<string | null>(null);
  const visitorSessionRef = useRef<string>("");
  const busyRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeBot: WidgetBotConfig = isPreview
    ? previewBot ?? initialBot ?? FALLBACK_PREVIEW_BOT
    : config ?? FALLBACK_PREVIEW_BOT;

  const accent = activeBot.accentColor || "#C2410C";
  const accentText = getContrastTextColor(accent);
  const widgetStyle = {
    "--widget-accent": accent,
    "--widget-accent-text": accentText,
    "--widget-bubble-user-bg": accent,
    "--widget-bubble-user-text": accentText,
  } as CSSProperties;

  const loadConfig = useCallback(async () => {
    if (isPreview || initialBot) return;
    setConfigLoading(true);
    setConfigError(null);
    try {
      const response = await fetch(
        `/api/bot/settings?botId=${encodeURIComponent(botId)}`,
        { cache: "no-store" },
      );
      const data = (await response.json().catch(() => null)) as
        | { bot?: WidgetBotConfig; error?: string }
        | null;
      if (!response.ok) {
        throw new Error(data?.error || "Gagal memuat pengaturan bot.");
      }
      if (!data?.bot) {
        throw new Error("Pengaturan bot tidak ditemukan.");
      }
      setConfig(data.bot);
    } catch (err) {
      setConfigError(
        err instanceof Error ? err.message : "Gagal memuat pengaturan bot. Coba lagi.",
      );
    } finally {
      setConfigLoading(false);
    }
  }, [botId, initialBot, isPreview]);

  useEffect(() => {
    if (isPreview) return;
    if (initialBot) {
      setConfig(initialBot);
      setConfigLoading(false);
      setConfigError(null);
      return;
    }
    void loadConfig();
  }, [initialBot, isPreview, loadConfig]);

  useEffect(() => {
    if (isPreview) return;
    const key = `sapadesk-visitor-${botId}`;
    try {
      let stored = window.sessionStorage.getItem(key);
      if (!stored) {
        stored = createId();
        window.sessionStorage.setItem(key, stored);
      }
      visitorSessionRef.current = stored;
    } catch {
      visitorSessionRef.current = createId();
    }
  }, [botId, isPreview]);

  const handleClose = useCallback(() => {
    if (onClose) onClose();
    if (typeof window !== "undefined" && window.parent !== window) {
      window.parent.postMessage({ type: "sapadesk:close" }, "*");
    }
  }, [onClose]);

  const handleCloseRef = useRef(handleClose);
  useEffect(() => {
    handleCloseRef.current = handleClose;
  }, [handleClose]);

  useEffect(() => {
    if (isPreview) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleCloseRef.current();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isPreview]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView?.({ block: "end" });
  }, [messages, isStreaming]);

  const updateConversationId = useCallback((nextId: string | null) => {
    conversationIdRef.current = nextId;
    setConversationId(nextId);
  }, []);

  const submitMessage = async (
    rawText: string,
    options: { appendUser?: boolean } = {},
  ) => {
    if (isPreview || busyRef.current) return;
    const text = rawText.trim();
    if (!text) return;
    if (text.length > MAX_CHAT_MESSAGE_LENGTH) {
      setError({
        message: `Pesan maksimal ${MAX_CHAT_MESSAGE_LENGTH} karakter. Ringkas pertanyaan lalu coba lagi.`,
      });
      return;
    }

    const appendUser = options.appendUser !== false;
    if (appendUser) setInput("");
    setError(null);
    busyRef.current = true;
    setIsStreaming(true);

    const assistantTempId = `pending-${createId()}`;
    const userMessage: ChatMessage | null = appendUser
      ? {
          id: createId(),
          role: "user",
          content: text,
          sources: [],
          createdAt: new Date().toISOString(),
        }
      : null;
    const assistantPlaceholder: ChatMessage = {
      id: assistantTempId,
      role: "assistant",
      content: "",
      sources: [],
      pending: true,
      createdAt: new Date().toISOString(),
    };

    setMessages((previous) => [
      ...previous,
      ...(userMessage ? [userMessage] : []),
      assistantPlaceholder,
    ]);

    const history = [
      ...messages
        .filter((item) => !item.pending && item.content.trim().length > 0)
        .map((item) => ({ role: item.role, content: item.content })),
      ...(userMessage ? [{ role: "user" as const, content: text }] : []),
    ].slice(-12);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          botId,
          conversationId: conversationIdRef.current,
          visitorSessionId: visitorSessionRef.current || undefined,
          messages: history,
        }),
      });

      const headerConversation =
        response.headers.get("X-Conversation-Id") ||
        response.headers.get("x-conversation-id");
      if (headerConversation) updateConversationId(headerConversation);

      const headerMessageId =
        response.headers.get("X-Message-Id") || response.headers.get("x-message-id");
      const headerSources = parseSourcesHeader(
        response.headers.get("X-Sources") || response.headers.get("x-sources"),
      );

      if (!response.ok) {
        const errorBody = (await response.json().catch(() => null)) as
          | { error?: string; message?: string; retryAfterSeconds?: number }
          | null;
        let message =
          errorBody?.error ||
          errorBody?.message ||
          "Gagal mengirim pesan. Periksa koneksi lalu coba lagi.";
        if (response.status === 429) {
          const retryHeader = Number(response.headers.get("Retry-After") || 0);
          const retrySeconds = retryHeader || Number(errorBody?.retryAfterSeconds || 0);
          const minutes = retrySeconds > 0 ? Math.max(1, Math.ceil(retrySeconds / 60)) : 0;
          message =
            minutes > 0
              ? `Batas pesan demo tercapai. Coba lagi sekitar ${minutes} menit lagi.`
              : "Batas pesan demo tercapai. Coba lagi dalam beberapa menit.";
        }
        setMessages((previous) => previous.filter((item) => item.id !== assistantTempId));
        setError({ message, retryText: text });
        return;
      }

      const contentType = (response.headers.get("content-type") || "").toLowerCase();

      if (contentType.includes("application/json")) {
        const data = (await response.json().catch(() => null)) as
          | {
              content?: string;
              message?: string;
              reply?: string;
              sources?: ChatSource[];
              messageId?: string;
              conversationId?: string;
            }
          | null;
        const finalContent =
          data?.content ||
          data?.message ||
          data?.reply ||
          "Maaf, jawaban belum berhasil diterima. Silakan coba kirim ulang.";
        const sources =
          Array.isArray(data?.sources) && data?.sources.length > 0
            ? data.sources
            : headerSources;
        if (data?.conversationId) updateConversationId(data.conversationId);
        setMessages((previous) =>
          previous.map((item) =>
            item.id === assistantTempId
              ? {
                  ...item,
                  content: finalContent,
                  sources,
                  messageId: data?.messageId || headerMessageId || undefined,
                  pending: false,
                }
              : item,
          ),
        );
        return;
      }

      if (!response.body) {
        throw new Error("Respons streaming tidak tersedia.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";
      let finished = false;
      while (!finished) {
        const { value, done } = await reader.read();
        finished = done;
        if (value) {
          fullText += decoder.decode(value, { stream: !done });
          setMessages((previous) =>
            previous.map((item) =>
              item.id === assistantTempId
                ? { ...item, content: fullText, pending: fullText.length === 0 }
                : item,
            ),
          );
        }
      }
      fullText += decoder.decode();
      const finalContent =
        fullText.trim() ||
        "Maaf, jawaban belum berhasil diterima. Silakan coba kirim ulang.";
      setMessages((previous) =>
        previous.map((item) =>
          item.id === assistantTempId
            ? {
                ...item,
                content: finalContent,
                sources: headerSources,
                messageId: headerMessageId || undefined,
                pending: false,
              }
            : item,
        ),
      );
    } catch {
      setMessages((previous) => previous.filter((item) => item.id !== assistantTempId));
      setError({
        message:
          "Koneksi terputus atau server tidak dapat dihubungi. Periksa jaringan lalu coba kirim ulang.",
        retryText: text,
      });
    } finally {
      busyRef.current = false;
      setIsStreaming(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitMessage(input);
  };

  const handleRetry = () => {
    if (!error?.retryText) return;
    const retryText = error.retryText;
    setError(null);
    void submitMessage(retryText, { appendUser: false });
  };

  const resetSession = () => {
    if (busyRef.current) return;
    setMessages([]);
    setError(null);
    setInput("");
    updateConversationId(null);
    const key = `sapadesk-visitor-${botId}`;
    const nextVisitorId = createId();
    visitorSessionRef.current = nextVisitorId;
    try {
      window.sessionStorage.setItem(key, nextVisitorId);
    } catch {
      // sessionStorage tidak tersedia; ID tetap berlaku di memori.
    }
  };

  const handleFeedback = async (messageId: string, value: "up" | "down") => {
    if (feedbackSavingId) return;
    const target = messages.find((item) => item.messageId === messageId);
    const nextFeedback = target?.feedback === value ? null : value;
    setFeedbackSavingId(messageId);
    try {
      const response = await fetch(
        `/api/messages/${encodeURIComponent(messageId)}/feedback`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ feedback: nextFeedback }),
        },
      );
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Gagal menyimpan feedback. Coba lagi.");
      }
      setMessages((previous) =>
        previous.map((item) =>
          item.messageId === messageId ? { ...item, feedback: nextFeedback } : item,
        ),
      );
    } catch (err) {
      setError({
        message:
          err instanceof Error ? err.message : "Gagal menyimpan feedback. Coba lagi.",
      });
    } finally {
      setFeedbackSavingId(null);
    }
  };

  if (!isPreview && configLoading) {
    return (
      <section
        className={`flex h-full min-h-0 w-full flex-col overflow-hidden bg-[var(--widget-shell-bg)] text-ink ${className}`.trim()}
        style={widgetStyle}
        aria-label="Asisten chat"
      >
        <header className="flex items-center gap-2.5 border-b border-line px-4 py-3">
          <span className="skeleton h-9 w-9 rounded-full" aria-hidden="true" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3.5 w-28" />
            <div className="skeleton h-3 w-40" />
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-3 px-4 py-4" role="status" aria-live="polite">
          <span className="sr-only">Memuat asisten chat...</span>
          <div className="skeleton h-16 w-3/4 rounded-lg" />
          <div className="skeleton h-10 w-1/2 rounded-lg" />
          <div className="skeleton h-10 w-3/4 rounded-lg" />
        </div>
      </section>
    );
  }

  if (!isPreview && configError) {
    return (
      <section
        className={`flex h-full min-h-0 w-full flex-col overflow-hidden bg-[var(--widget-shell-bg)] text-ink ${className}`.trim()}
        style={widgetStyle}
        aria-label="Asisten chat"
      >
        <header className="flex items-center gap-2.5 border-b border-line px-4 py-3">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
            style={{ backgroundColor: accent, color: accentText }}
            aria-hidden="true"
          >
            S
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[15px] font-semibold leading-tight text-ink">
              Asisten Chat
            </h2>
            <p className="truncate text-[12px] text-ink-muted">
              Belum bisa terhubung ke pengaturan bot
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup jendela chat"
            className="flex h-11 w-11 items-center justify-center rounded-sm text-ink-secondary hover:bg-subtle hover:text-ink"
          >
            <X size={19} weight="regular" aria-hidden="true" />
          </button>
        </header>
        <div className="flex flex-1 items-start p-4">
          <ErrorBanner
            message={configError}
            onRetry={() => void loadConfig()}
            retryLabel="Coba lagi"
            className="w-full"
          />
        </div>
      </section>
    );
  }

  const quickPrompts = (activeBot.quickPrompts ?? []).slice(0, 3).filter((prompt) => prompt.trim());
  const botInitial = (activeBot.name || "S").trim().charAt(0).toUpperCase() || "S";

  return (
    <section
      className={`flex h-full min-h-0 w-full flex-col overflow-hidden bg-[var(--widget-shell-bg)] text-ink ${className}`.trim()}
      style={widgetStyle}
      aria-label={`Asisten chat ${activeBot.name}`}
    >
      <header className="flex items-center gap-2.5 border-b border-line px-4 py-3">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
          style={{ backgroundColor: accent, color: accentText }}
          aria-hidden="true"
        >
          {botInitial}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-semibold leading-tight text-ink">
            {activeBot.name}
          </h2>
          <p className="truncate text-[12px] text-ink-muted">
            Siap membantu berdasarkan data toko
          </p>
        </div>
        {isPreview ? (
          <div className="flex items-center gap-1 opacity-50" aria-hidden="true">
            <span className="flex h-9 w-9 items-center justify-center text-ink-secondary">
              <ArrowCounterClockwise size={18} weight="regular" />
            </span>
            <span className="flex h-9 w-9 items-center justify-center text-ink-secondary">
              <X size={18} weight="regular" />
            </span>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={resetSession}
              disabled={isStreaming}
              aria-label="Reset sesi percakapan"
              title="Reset sesi"
              className="flex h-11 w-11 items-center justify-center rounded-sm text-ink-secondary transition-colors hover:bg-subtle hover:text-ink disabled:opacity-40"
            >
              <ArrowCounterClockwise size={19} weight="regular" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Tutup jendela chat"
              title="Tutup"
              className="flex h-11 w-11 items-center justify-center rounded-sm text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
            >
              <X size={19} weight="regular" aria-hidden="true" />
            </button>
          </>
        )}
      </header>

      <div
        className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        role="log"
        aria-label="Riwayat percakapan"
      >
        {messages.length === 0 ? (
          <div className="space-y-3">
            <div
              className="max-w-[88%] px-3.5 py-2.5 text-[15px] leading-relaxed"
              style={{
                backgroundColor: "var(--widget-bubble-bot-bg)",
                color: "var(--widget-bubble-bot-text)",
                borderRadius: "16px 16px 16px 4px",
              }}
            >
              {activeBot.welcomeMessage}
            </div>

            {quickPrompts.length > 0 ? (
              <div className="space-y-2 pt-1">
                <p className="text-[12px] font-medium text-ink-muted">Pertanyaan cepat</p>
                <div className="flex flex-col gap-2">
                  {quickPrompts.map((prompt) =>
                    isPreview ? (
                      <div
                        key={prompt}
                        className="rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-left text-sm text-ink"
                      >
                        {prompt}
                      </div>
                    ) : (
                      <button
                        key={prompt}
                        type="button"
                        disabled={isStreaming}
                        onClick={() => void submitMessage(prompt)}
                        className="min-h-[44px] rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-left text-sm text-ink transition-colors hover:bg-subtle disabled:opacity-50"
                      >
                        {prompt}
                      </button>
                    ),
                  )}
                </div>
              </div>
            ) : null}

            {isPreview ? (
              <div className="space-y-3 pt-2">
                <div className="flex flex-col items-end gap-1">
                  <div
                    className="max-w-[85%] px-3.5 py-2.5 text-[15px] leading-relaxed"
                    style={{
                      backgroundColor: "var(--widget-bubble-user-bg)",
                      color: "var(--widget-bubble-user-text)",
                      borderRadius: "16px 16px 4px 16px",
                    }}
                  >
                    Kopi apa yang tidak terlalu manis dan harganya di bawah 35 ribu?
                  </div>
                </div>
                <div className="flex flex-col items-start gap-1">
                  <div
                    className="max-w-[88%] px-3.5 py-2.5 text-[15px] leading-relaxed"
                    style={{
                      backgroundColor: "var(--widget-bubble-bot-bg)",
                      color: "var(--widget-bubble-bot-text)",
                      borderRadius: "16px 16px 16px 4px",
                    }}
                  >
                    Americano Rp24.000 dan Long Black Rp26.000 bisa jadi pilihan. Keduanya
                    tanpa gula, jadi tidak terlalu manis.
                  </div>
                  <SourceChips
                    sources={[{ documentId: "preview", title: "Menu Minuman & Harga" }]}
                  />
                  <div className="flex items-center gap-1.5 pt-0.5" aria-hidden="true">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-secondary">
                      <ThumbsUp size={16} weight="regular" />
                    </span>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-secondary">
                      <ThumbsDown size={16} weight="regular" />
                    </span>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              onFeedback={isPreview ? undefined : handleFeedback}
              feedbackSaving={Boolean(feedbackSavingId) && feedbackSavingId === message.messageId}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {isPreview ? (
        <div className="border-t border-line bg-surface px-3 pb-3 pt-3">
          <label
            htmlFor={`${inputId}-preview`}
            className="mb-1 block text-[12px] font-medium text-ink-secondary"
          >
            Tulis pertanyaan
          </label>
          <div className="flex items-center gap-2">
            <input
              id={`${inputId}-preview`}
              type="text"
              disabled
              readOnly
              value=""
              placeholder="Pratinjau kolom pertanyaan"
              className="input"
            />
            <span
              className="btn shrink-0 px-3.5"
              style={{
                backgroundColor: "var(--widget-accent)",
                color: "var(--widget-accent-text)",
                borderColor: "transparent",
              }}
              aria-hidden="true"
            >
              <PaperPlaneRight size={18} weight="regular" />
            </span>
          </div>
          <p className="mt-1 text-[12px] text-ink-muted">
            Pratinjau tampilan. Klik Simpan Perubahan untuk menerapkan ke widget live.
          </p>
        </div>
      ) : (
        <div className="border-t border-line bg-surface px-3 pb-3 pt-3">
          {error ? (
            <div
              role="alert"
              className="mb-2 flex flex-col gap-2 rounded-md border px-3 py-2 text-sm sm:flex-row sm:items-center"
              style={{
                backgroundColor: "var(--status-failed-bg)",
                borderColor: "var(--status-failed-text)",
                color: "var(--status-failed-text)",
              }}
            >
              <WarningCircle
                size={18}
                weight="regular"
                aria-hidden="true"
                className="hidden shrink-0 sm:block"
              />
              <span className="flex-1 text-[13px] font-medium leading-snug">
                {error.message}
              </span>
              {error.retryText ? (
                <button
                  type="button"
                  onClick={handleRetry}
                  disabled={isStreaming}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-sm border border-current px-3 text-[13px] font-medium transition-opacity hover:opacity-80 disabled:opacity-50"
                >
                  Coba kirim ulang
                </button>
              ) : null}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate>
            <label
              htmlFor={inputId}
              className="mb-1 block text-[12px] font-medium text-ink-secondary"
            >
              Tulis pertanyaan
            </label>
            <div className="flex items-center gap-2">
              <input
                id={inputId}
                type="text"
                value={input}
                onChange={(event) =>
                  setInput(event.target.value.slice(0, MAX_CHAT_MESSAGE_LENGTH))
                }
                maxLength={MAX_CHAT_MESSAGE_LENGTH}
                placeholder="Contoh: Jam buka hari Sabtu?"
                className="input"
                disabled={isStreaming}
                autoComplete="off"
              />
              <button
                type="submit"
                disabled={isStreaming || input.trim().length === 0}
                aria-label="Kirim pesan"
                className="btn shrink-0 px-3.5"
                style={{
                  backgroundColor: "var(--widget-accent)",
                  color: "var(--widget-accent-text)",
                  borderColor: "transparent",
                }}
              >
                <PaperPlaneRight size={18} weight="regular" aria-hidden="true" />
                <span>Kirim</span>
              </button>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2 text-[12px] text-ink-muted">
              <span>Jawaban bersumber dari data toko.</span>
              <span className="tabular-nums">
                {input.length}/{MAX_CHAT_MESSAGE_LENGTH}
              </span>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

export default ChatWidget;
