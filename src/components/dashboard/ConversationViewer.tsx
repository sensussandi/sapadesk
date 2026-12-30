"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowClockwise, ChatsCircle } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { SourceChips } from "@/components/widget/SourceChips";
import type { ChatSource } from "@/components/widget/types";
import { DEMO_BOT_ID } from "@/db/seed-data";
import { formatDateTime } from "@/lib/format";

type FeedbackFilter = "all" | "up" | "down";

type ConversationSummary = {
  id: string;
  visitorSessionId: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  positiveCount: number;
  negativeCount: number;
  feedback: "up" | "down" | "mixed" | null;
};

type ThreadMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources: ChatSource[];
  feedback: "up" | "down" | null;
  createdAt: string;
};

type ConversationDetail = {
  id: string;
  visitorSessionId: string;
  createdAt: string;
  updatedAt: string;
};

const FILTER_OPTIONS: Array<{ value: FeedbackFilter; label: string }> = [
  { value: "all", label: "Semua" },
  { value: "up", label: "Terbantu" },
  { value: "down", label: "Kurang tepat" },
];

function SummaryBadge({ feedback }: { feedback: ConversationSummary["feedback"] }) {
  if (feedback === "up") return <Badge variant="up" />;
  if (feedback === "down") return <Badge variant="down" />;
  if (feedback === "mixed") return <Badge variant="mixed" />;
  return <Badge variant="neutral" />;
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  const data = (await response.json().catch(() => null)) as
    | { error?: string; message?: string }
    | null;
  return data?.error || data?.message || fallback;
}

export function ConversationViewer() {
  const [filter, setFilter] = useState<FeedbackFilter>("all");
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [thread, setThread] = useState<ThreadMessage[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const detailRequestRef = useRef(0);

  const loadConversations = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const params = new URLSearchParams({ botId: DEMO_BOT_ID });
      if (filter !== "all") params.set("feedback", filter);
      const response = await fetch(`/api/conversations?${params.toString()}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response, "Gagal memuat daftar percakapan."));
      }
      const data = (await response.json().catch(() => null)) as
        | { conversations?: ConversationSummary[] }
        | null;
      const list = Array.isArray(data?.conversations) ? data.conversations : [];
      setConversations(list);
      setSelectedId((current) => {
        if (current) return current;
        if (typeof window !== "undefined") {
          const fromQuery = new URLSearchParams(window.location.search).get("selected");
          if (fromQuery) return fromQuery;
        }
        return list[0]?.id ?? null;
      });
    } catch (err) {
      setListError(
        err instanceof Error
          ? err.message
          : "Gagal memuat daftar percakapan. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setListLoading(false);
    }
  }, [filter]);

  const loadDetail = useCallback(async (conversationId: string) => {
    const requestId = detailRequestRef.current + 1;
    detailRequestRef.current = requestId;
    setDetailLoading(true);
    setDetailError(null);
    try {
      const response = await fetch(
        `/api/conversations/${encodeURIComponent(conversationId)}`,
        { cache: "no-store" },
      );
      if (!response.ok) {
        throw new Error(await readErrorMessage(response, "Gagal memuat detail percakapan."));
      }
      const data = (await response.json().catch(() => null)) as
        | { conversation?: ConversationDetail; messages?: ThreadMessage[] }
        | null;
      if (detailRequestRef.current !== requestId) return;
      setDetail(data?.conversation ?? null);
      setThread(Array.isArray(data?.messages) ? data.messages : []);
    } catch (err) {
      if (detailRequestRef.current !== requestId) return;
      setDetailError(
        err instanceof Error
          ? err.message
          : "Gagal memuat detail percakapan. Coba lagi beberapa saat.",
      );
    } finally {
      if (detailRequestRef.current === requestId) setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
    const handleReset = () => void loadConversations();
    window.addEventListener("sapadesk:demo-reset", handleReset);
    return () => window.removeEventListener("sapadesk:demo-reset", handleReset);
  }, [loadConversations]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      setThread([]);
      setDetailError(null);
      return;
    }
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const selectedSummary = conversations.find((item) => item.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-[24px] font-semibold leading-tight text-ink">Percakapan</h1>
        <p className="max-w-2xl text-sm text-ink-secondary">
          Tinjau pertanyaan pengunjung, jawaban bot, sumber yang dirujuk, dan feedback untuk
          membantu memperbaiki Knowledge Base.
        </p>
      </header>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter percakapan berdasarkan feedback">
        {FILTER_OPTIONS.map((option) => {
          const active = filter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              aria-pressed={active}
              className={`btn px-4 text-sm ${active ? "btn-primary" : "btn-secondary"}`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)] lg:items-start">
        <section aria-label="Daftar percakapan" className="card overflow-hidden">
          <div className="border-b border-line px-4 py-3">
            <h2 className="text-sm font-semibold text-ink">Daftar Sesi</h2>
            <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
              {listLoading ? "Memuat..." : `${conversations.length} sesi ditemukan`}
            </p>
          </div>

          {listLoading ? (
            <div role="status" aria-live="polite">
              <span className="sr-only">Memuat daftar percakapan...</span>
              <ul className="divide-y divide-line">
                {[0, 1, 2, 3].map((index) => (
                  <li key={index} className="space-y-2 px-4 py-4">
                    <div className="skeleton h-4 w-40" />
                    <div className="skeleton h-3 w-28" />
                  </li>
                ))}
              </ul>
            </div>
          ) : listError ? (
            <div className="p-4">
              <ErrorBanner message={listError} onRetry={() => void loadConversations()} />
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={ChatsCircle}
                title="Belum ada percakapan"
                description={
                  filter === "all"
                    ? "Belum ada percakapan yang tercatat. Percakapan akan muncul setelah pengunjung mengirim pertanyaan lewat widget."
                    : filter === "up"
                      ? "Belum ada percakapan dengan feedback Terbantu."
                      : "Belum ada percakapan dengan feedback Kurang tepat."
                }
                action={
                  filter !== "all" ? (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setFilter("all")}
                    >
                      Tampilkan Semua
                    </button>
                  ) : (
                    <a href="/" className="btn btn-secondary">
                      Uji Widget Demo
                    </a>
                  )
                }
              />
            </div>
          ) : (
            <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
              {conversations.map((item) => {
                const active = item.id === selectedId;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      aria-pressed={active}
                      className={`flex min-h-[68px] w-full flex-col gap-1.5 px-4 py-3 text-left transition-colors ${
                        active ? "bg-subtle" : "hover:bg-subtle"
                      }`}
                      style={
                        active
                          ? { boxShadow: "inset 3px 0 0 var(--brand-primary)" }
                          : undefined
                      }
                    >
                      <span className="flex w-full items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-ink">
                          Sesi {item.visitorSessionId.slice(0, 12)}
                        </span>
                        <SummaryBadge feedback={item.feedback} />
                      </span>
                      <span className="flex w-full items-center justify-between gap-2 text-xs text-ink-muted tabular-nums">
                        <span>{formatDateTime(item.updatedAt || item.createdAt)}</span>
                        <span>{item.messageCount} pesan</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-label="Detail percakapan" className="card min-h-[320px] overflow-hidden">
          {!selectedId ? (
            <div className="p-5">
              <EmptyState
                icon={ChatsCircle}
                title="Pilih percakapan"
                description="Pilih salah satu sesi di daftar untuk melihat pertanyaan, jawaban bot, sumber yang dirujuk, dan feedback pengunjung."
              />
            </div>
          ) : detailLoading ? (
            <div role="status" aria-live="polite" className="space-y-4 p-5">
              <span className="sr-only">Memuat detail percakapan...</span>
              <div className="skeleton h-5 w-48" />
              <div className="ml-auto skeleton h-16 w-2/3 rounded-lg" />
              <div className="skeleton h-24 w-3/4 rounded-lg" />
              <div className="skeleton h-12 w-1/2 rounded-lg" />
            </div>
          ) : detailError ? (
            <div className="p-5">
              <ErrorBanner
                message={detailError}
                onRetry={() => selectedId && void loadDetail(selectedId)}
              />
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
                <div className="min-w-0">
                  <h2 className="text-[18px] font-semibold text-ink">
                    Sesi {detail?.visitorSessionId?.slice(0, 16) ?? selectedId.slice(0, 12)}
                  </h2>
                  <p className="mt-1 text-xs text-ink-muted tabular-nums">
                    Mulai {formatDateTime(detail?.createdAt)} | Terakhir{" "}
                    {formatDateTime(detail?.updatedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {selectedSummary ? <SummaryBadge feedback={selectedSummary.feedback} /> : null}
                  <button
                    type="button"
                    onClick={() => void loadDetail(selectedId)}
                    aria-label="Muat ulang detail percakapan"
                    className="btn btn-secondary px-3 text-sm"
                  >
                    <ArrowClockwise size={16} weight="regular" aria-hidden="true" />
                    Muat ulang
                  </button>
                </div>
              </div>

              {thread.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    icon={ChatsCircle}
                    title="Percakapan masih kosong"
                    description="Belum ada pesan yang tercatat pada sesi ini."
                  />
                </div>
              ) : (
                <div className="space-y-6 px-4 py-5 sm:px-5">
                  {thread.map((message) => {
                    const isUser = message.role === "user";
                    return (
                      <article
                        key={message.id}
                        className={`flex flex-col gap-2 ${isUser ? "items-end" : "items-start"}`}
                      >
                        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                          <span className="font-medium text-ink-secondary">
                            {isUser ? "Pengunjung" : "Bot"}
                          </span>
                          <span className="tabular-nums">{formatDateTime(message.createdAt)}</span>
                          {!isUser ? (
                            message.feedback === "up" ? (
                              <Badge variant="up" />
                            ) : message.feedback === "down" ? (
                              <Badge variant="down" />
                            ) : (
                              <Badge variant="neutral" />
                            )
                          ) : null}
                        </div>
                        <div
                          className={`max-w-[92%] whitespace-pre-wrap break-words px-4 py-3 text-sm leading-relaxed ${
                            isUser
                              ? "bg-[var(--brand-soft)] text-ink"
                              : "bg-subtle text-ink"
                          }`}
                          style={{
                            borderRadius: isUser
                              ? "16px 16px 4px 16px"
                              : "16px 16px 16px 4px",
                          }}
                        >
                          {message.content}
                        </div>
                        {!isUser && message.sources?.length > 0 ? (
                          <SourceChips sources={message.sources} />
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default ConversationViewer;
