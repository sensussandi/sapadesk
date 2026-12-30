"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BookOpenText,
  ChatsCircle,
  ThumbsDown,
  ThumbsUp,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { DEMO_BOT_ID } from "@/db/seed-data";
import { formatDateTime } from "@/lib/format";

type DocumentItem = {
  id: string;
  status: "indexing" | "ready" | "failed";
  title: string;
};

type ConversationItem = {
  id: string;
  visitorSessionId: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  positiveCount: number;
  negativeCount: number;
  feedback: "up" | "down" | "mixed" | null;
};

function feedbackBadge(feedback: ConversationItem["feedback"]) {
  if (feedback === "up") return <Badge variant="up" />;
  if (feedback === "down") return <Badge variant="down" />;
  if (feedback === "mixed") return <Badge variant="mixed" />;
  return <Badge variant="neutral" />;
}

export default function DashboardOverviewPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [docsResponse, convResponse] = await Promise.all([
        fetch(`/api/knowledge?botId=${encodeURIComponent(DEMO_BOT_ID)}`, {
          cache: "no-store",
        }),
        fetch(`/api/conversations?botId=${encodeURIComponent(DEMO_BOT_ID)}`, {
          cache: "no-store",
        }),
      ]);

      const docsData = (await docsResponse.json().catch(() => null)) as
        | { documents?: DocumentItem[]; error?: string }
        | null;
      if (!docsResponse.ok) {
        throw new Error(docsData?.error || "Gagal memuat daftar pengetahuan.");
      }

      const convData = (await convResponse.json().catch(() => null)) as
        | { conversations?: ConversationItem[]; error?: string }
        | null;
      if (!convResponse.ok) {
        throw new Error(convData?.error || "Gagal memuat daftar percakapan.");
      }

      setDocuments(Array.isArray(docsData?.documents) ? docsData.documents : []);
      setConversations(Array.isArray(convData?.conversations) ? convData.conversations : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat ringkasan. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    const handleReset = () => void loadData();
    window.addEventListener("sapadesk:demo-reset", handleReset);
    return () => window.removeEventListener("sapadesk:demo-reset", handleReset);
  }, [loadData]);

  const readyDocuments = documents.filter((doc) => doc.status === "ready").length;
  const positiveCount = conversations.reduce((total, item) => total + item.positiveCount, 0);
  const negativeCount = conversations.reduce((total, item) => total + item.negativeCount, 0);
  const totalFeedback = positiveCount + negativeCount;
  const positiveRatio =
    totalFeedback > 0 ? Math.round((positiveCount / totalFeedback) * 100) : null;
  const recentConversations = conversations.slice(0, 5);

  return (
    <div className="space-y-8">
      <header className="space-y-1.5">
        <h1 className="text-[24px] font-semibold leading-tight text-ink">Ringkasan</h1>
        <p className="max-w-2xl text-sm text-ink-secondary">
          Pantau kondisi Knowledge Base dan percakapan pelanggan. Semua angka di bawah
          dihitung langsung dari data yang tersimpan.
        </p>
      </header>

      {error ? <ErrorBanner message={error} onRetry={() => void loadData()} /> : null}

      {loading ? (
        <div className="space-y-8" role="status" aria-live="polite">
          <span className="sr-only">Memuat ringkasan dashboard...</span>
          <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="card space-y-3 p-5">
                <div className="skeleton h-3.5 w-24" />
                <div className="skeleton h-8 w-16" />
                <div className="skeleton h-3 w-32" />
              </div>
            ))}
          </div>
          <div className="space-y-3">
            <div className="skeleton h-6 w-48" />
            <div className="card divide-y divide-line">
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className="flex items-center gap-4 px-4 py-4">
                  <div className="skeleton h-4 w-40" />
                  <div className="skeleton ml-auto h-4 w-24" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : !error ? (
        <>
          <section aria-label="Metrik utama" className="grid gap-4 sm:grid-cols-3">
            <div className="card p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-ink-secondary">Dokumen siap dipakai</p>
                <BookOpenText
                  size={20}
                  weight="regular"
                  aria-hidden="true"
                  className="text-ink-muted"
                />
              </div>
              <p className="mt-3 text-[28px] font-semibold leading-none text-ink tabular-nums">
                {readyDocuments}
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                {documents.length} dokumen tersimpan di Knowledge Base
              </p>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-ink-secondary">Total percakapan</p>
                <ChatsCircle
                  size={20}
                  weight="regular"
                  aria-hidden="true"
                  className="text-ink-muted"
                />
              </div>
              <p className="mt-3 text-[28px] font-semibold leading-none text-ink tabular-nums">
                {conversations.length}
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                Sesi pengunjung yang tercatat lewat widget
              </p>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-ink-secondary">Rasio feedback</p>
                <span className="flex items-center gap-1 text-ink-muted" aria-hidden="true">
                  <ThumbsUp size={18} weight="regular" />
                  <ThumbsDown size={18} weight="regular" />
                </span>
              </div>
              <p className="mt-3 text-[28px] font-semibold leading-none text-ink tabular-nums">
                {positiveRatio !== null ? `${positiveRatio}%` : "Belum ada"}
              </p>
              <p className="mt-2 text-xs text-ink-muted tabular-nums">
                {totalFeedback > 0
                  ? `${positiveCount} terbantu, ${negativeCount} kurang tepat`
                  : "Feedback muncul setelah pengunjung menilai jawaban bot"}
              </p>
            </div>
          </section>

          <section aria-labelledby="recent-conversations-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="recent-conversations-heading"
                  className="text-[18px] font-semibold text-ink"
                >
                  5 percakapan terakhir
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Lihat pertanyaan terbaru dan sumber yang dipakai bot.
                </p>
              </div>
              <a
                href="/dashboard/conversations"
                className="btn btn-secondary px-3 text-sm"
              >
                Lihat semua percakapan
              </a>
            </div>

            {recentConversations.length === 0 ? (
              <EmptyState
                icon={ChatsCircle}
                title="Belum ada percakapan"
                description="Percakapan akan muncul di sini setelah pengunjung mulai bertanya lewat widget demo."
                action={
                  <a href="/" className="btn btn-secondary">
                    Uji Widget Demo
                  </a>
                }
              />
            ) : (
              <div className="card overflow-hidden">
                <ul className="divide-y divide-line">
                  {recentConversations.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`/dashboard/conversations?selected=${encodeURIComponent(item.id)}`}
                        className="flex min-h-[56px] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-subtle"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-ink">
                            Sesi {item.visitorSessionId.slice(0, 12)}
                          </span>
                          <span className="mt-0.5 block text-xs text-ink-muted tabular-nums">
                            {formatDateTime(item.updatedAt || item.createdAt)}
                          </span>
                        </span>
                        <span className="text-xs text-ink-secondary tabular-nums">
                          {item.messageCount} pesan
                        </span>
                        {feedbackBadge(item.feedback)}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
