"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowSquareOut,
  CheckCircle,
  Code,
  Copy,
  WarningCircle,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { DEMO_BOT_ID } from "@/db/seed-data";

const COPY_RESET_MS = 4000;

export function EmbedPanel() {
  const [origin, setOrigin] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const [copyError, setCopyError] = useState<string | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const snippet = origin
    ? `<script src="${origin}/widget.js" data-bot-id="${DEMO_BOT_ID}" async></script>`
    : "";

  const handleCopy = async () => {
    if (!snippet) return;
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    setCopyError(null);
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
        throw new Error("Clipboard API tidak tersedia di browser ini.");
      }
      await navigator.clipboard.writeText(snippet);
      setCopyState("copied");
      resetTimerRef.current = window.setTimeout(() => {
        setCopyState((current) => (current === "copied" ? "idle" : current));
        resetTimerRef.current = null;
      }, COPY_RESET_MS);
    } catch {
      setCopyState("error");
      setCopyError(
        "Gagal menyalin otomatis. Pilih teks kode di atas lalu salin manual dengan Ctrl+C atau Command+C.",
      );
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-[24px] font-semibold leading-tight text-ink">Kode Embed</h1>
        <p className="max-w-2xl text-sm text-ink-secondary">
          Pasang widget SapaDesk di website mana pun dengan satu baris kode. Widget berjalan di
          dalam iframe terisolasi sehingga tidak mengubah gaya CSS website Anda.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <section aria-labelledby="embed-snippet-heading" className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
            <h2
              id="embed-snippet-heading"
              className="flex items-center gap-2 text-sm font-semibold text-ink"
            >
              <Code size={18} weight="regular" aria-hidden="true" className="text-ink-muted" />
              Cuplikan Kode Embed
            </h2>
            <span className="badge badge-neutral font-mono-code !text-[12px]">
              bot: {DEMO_BOT_ID}
            </span>
          </div>

          <div className="space-y-4 p-4 sm:p-5">
            {origin === null ? (
              <div role="status" aria-live="polite">
                <span className="sr-only">Menyiapkan kode embed...</span>
                <div className="rounded-md border border-line bg-subtle p-4">
                  <div className="skeleton h-4 w-11/12" />
                  <div className="skeleton mt-2 h-4 w-2/3" />
                </div>
              </div>
            ) : (
              <pre className="overflow-x-auto rounded-md border border-line bg-subtle p-4">
                <code className="font-mono-code block select-all whitespace-pre-wrap break-all text-ink">
                  {snippet}
                </code>
              </pre>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Button
                onClick={() => void handleCopy()}
                disabled={!snippet}
                aria-busy={false}
                className="w-full text-sm sm:w-auto"
              >
                {copyState === "copied" ? (
                  <CheckCircle size={18} weight="regular" aria-hidden="true" />
                ) : (
                  <Copy size={18} weight="regular" aria-hidden="true" />
                )}
                {copyState === "copied" ? "Kode Tersalin" : "Salin Kode Embed"}
              </Button>
              <p className="text-xs text-ink-muted">
                Tempel sebelum tag{" "}
                <code className="font-mono-code text-ink-secondary">&lt;/body&gt;</code> di
                website Anda.
              </p>
            </div>

            <div aria-live="polite" className="min-h-[0px]">
              {copyState === "copied" ? (
                <p
                  role="status"
                  className="flex items-start gap-2 rounded-sm border px-3 py-2 text-sm font-medium"
                  style={{
                    backgroundColor: "var(--status-ready-bg)",
                    borderColor: "var(--status-ready-text)",
                    color: "var(--status-ready-text)",
                  }}
                >
                  <CheckCircle
                    size={18}
                    weight="regular"
                    aria-hidden="true"
                    className="mt-0.5 shrink-0"
                  />
                  Kode embed berhasil disalin ke clipboard.
                </p>
              ) : null}

              {copyState === "error" && copyError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-sm border px-3 py-2 text-sm font-medium"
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
                    className="mt-0.5 shrink-0"
                  />
                  <span>{copyError}</span>
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-subtle px-4 py-3 text-xs text-ink-secondary sm:px-5">
            <span>
              Skrip dimuat dari{" "}
              <code className="font-mono-code text-ink">/widget.js</code> dan membuka iframe ke{" "}
              <code className="font-mono-code text-ink">/widget/{DEMO_BOT_ID}</code>.
            </span>
            <a
              href={`/widget/${DEMO_BOT_ID}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm font-medium text-ink underline-offset-2 hover:underline"
            >
              Buka jendela widget
              <ArrowSquareOut size={14} weight="regular" aria-hidden="true" />
              <span className="sr-only">(tab baru)</span>
            </a>
          </div>
        </section>

        <aside aria-labelledby="embed-steps-heading" className="space-y-4">
          <section className="card p-5">
            <h2 id="embed-steps-heading" className="text-[18px] font-semibold text-ink">
              Cara Pemasangan
            </h2>
            <ol className="mt-4 space-y-4">
              <li className="flex gap-3">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--brand-soft)",
                    color: "var(--brand-primary)",
                  }}
                  aria-hidden="true"
                >
                  1
                </span>
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium text-ink">Salin kode embed</p>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    Tekan tombol Salin Kode Embed, lalu tempel sebelum tag penutup{" "}
                    <code className="font-mono-code text-ink">&lt;/body&gt;</code> di halaman
                    website Anda.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--brand-soft)",
                    color: "var(--brand-primary)",
                  }}
                  aria-hidden="true"
                >
                  2
                </span>
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium text-ink">Simpan dan muat ulang website</p>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    Tombol chat akan muncul di pojok kanan bawah. Pengunjung dapat membuka dan
                    menutup jendela chat tanpa mengganggu tampilan website.
                  </p>
                </div>
              </li>
            </ol>
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Catatan Sandbox Demo</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Widget yang dipasang dengan kode ini memakai bot{" "}
              <code className="font-mono-code text-ink">{DEMO_BOT_ID}</code>. Perubahan pada
              Knowledge Base dan Pengaturan Bot langsung berlaku untuk widget tersebut.
            </p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <a
                href="/dashboard/knowledge"
                className="inline-flex min-h-[44px] items-center font-medium text-ink underline-offset-2 hover:underline"
              >
                Kelola Knowledge Base
              </a>
              <a
                href="/dashboard/settings"
                className="inline-flex min-h-[44px] items-center font-medium text-ink underline-offset-2 hover:underline"
              >
                Ubah Pengaturan Bot
              </a>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default EmbedPanel;
