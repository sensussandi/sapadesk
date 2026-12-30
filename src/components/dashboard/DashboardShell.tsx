"use client";

import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowCounterClockwise,
  ArrowSquareOut,
  BookOpenText,
  ChatsCircle,
  Code,
  List,
  Moon,
  SlidersHorizontal,
  SquaresFour,
  Sun,
  X,
} from "@phosphor-icons/react";
import { useTheme } from "@/components/ThemeProvider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

type NavIcon = ComponentType<{
  size?: number | string;
  weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone";
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

const NAV_ITEMS: Array<{ href: string; label: string; icon: NavIcon }> = [
  { href: "/dashboard", label: "Ringkasan", icon: SquaresFour },
  { href: "/dashboard/knowledge", label: "Knowledge Base", icon: BookOpenText },
  { href: "/dashboard/conversations", label: "Percakapan", icon: ChatsCircle },
  { href: "/dashboard/settings", label: "Pengaturan Bot", icon: SlidersHorizontal },
  { href: "/dashboard/embed", label: "Kode Embed", icon: Code },
];

function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

type ShellSidebarProps = {
  pathname: string | null;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onOpenReset: () => void;
  onNavigate?: () => void;
  resetSuccess: string | null;
};

function SidebarContent({
  pathname,
  theme,
  onToggleTheme,
  onOpenReset,
  onNavigate,
  resetSuccess,
}: ShellSidebarProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pb-5 pt-5">
        <a
          href="/dashboard"
          onClick={onNavigate}
          className="inline-flex items-center gap-2.5 rounded-sm text-ink"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-sm text-sm font-bold"
            style={{
              backgroundColor: "var(--brand-primary)",
              color: "var(--text-inverse)",
            }}
          >
            S
          </span>
          <span className="text-[17px] font-bold tracking-tight">SapaDesk</span>
        </a>
      </div>

      <div className="px-3">
        <p className="px-2 pb-2 text-xs font-medium text-ink-muted">Menu Admin</p>
        <nav aria-label="Navigasi Admin Dashboard">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = isActivePath(pathname, item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[44px] items-center gap-3 rounded-sm px-3 text-sm font-medium transition-colors ${
                      active
                        ? "bg-subtle text-ink"
                        : "text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                    style={
                      active
                        ? { boxShadow: "inset 3px 0 0 var(--brand-primary)" }
                        : undefined
                    }
                  >
                    <Icon
                      size={20}
                      weight="regular"
                      aria-hidden="true"
                      className={active ? "text-brand" : "text-ink-muted"}
                    />
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="mt-auto border-t border-line px-3 py-4">
        <p className="px-2 pb-2 text-xs font-medium text-ink-muted">Mode Sandbox Demo</p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-sm px-3 text-left text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
            aria-label={
              theme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"
            }
          >
            {theme === "dark" ? (
              <Sun size={20} weight="regular" aria-hidden="true" className="text-ink-muted" />
            ) : (
              <Moon size={20} weight="regular" aria-hidden="true" className="text-ink-muted" />
            )}
            {theme === "dark" ? "Mode Terang" : "Mode Gelap"}
          </button>

          <a
            href="/"
            className="flex min-h-[44px] items-center gap-3 rounded-sm px-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
          >
            <ArrowSquareOut size={20} weight="regular" aria-hidden="true" className="text-ink-muted" />
            Lihat Demo Live
          </a>

          <button
            type="button"
            onClick={onOpenReset}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-sm px-3 text-left text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
          >
            <ArrowCounterClockwise
              size={20}
              weight="regular"
              aria-hidden="true"
              className="text-ink-muted"
            />
            Reset Data Demo
          </button>
        </div>

        {resetSuccess ? (
          <p
            role="status"
            className="mt-3 rounded-sm px-3 py-2 text-xs font-medium"
            style={{
              backgroundColor: "var(--status-ready-bg)",
              color: "var(--status-ready-text)",
            }}
          >
            {resetSuccess}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  const openResetDialog = () => {
    setResetError(null);
    setResetSuccess(null);
    setResetOpen(true);
  };

  const handleReset = async () => {
    setResetting(true);
    setResetError(null);
    try {
      const response = await fetch("/api/demo/reset", { method: "POST" });
      const data = (await response.json().catch(() => null)) as
        | { error?: string; message?: string }
        | null;
      if (!response.ok) {
        throw new Error(data?.error || "Gagal mereset data demo.");
      }
      setResetOpen(false);
      setResetSuccess("Data demo berhasil dikembalikan ke Kopi Senja Roastery.");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("sapadesk:demo-reset"));
      }
    } catch (error) {
      setResetError(error instanceof Error ? error.message : "Gagal mereset data demo.");
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] border-r border-line bg-surface lg:block">
        <SidebarContent
          pathname={pathname}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenReset={openResetDialog}
          resetSuccess={resetSuccess}
        />
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
        <a href="/dashboard" className="inline-flex items-center gap-2 rounded-sm text-ink">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-sm text-xs font-bold"
            style={{ backgroundColor: "var(--brand-primary)", color: "var(--text-inverse)" }}
          >
            S
          </span>
          <span className="text-base font-bold">SapaDesk</span>
        </a>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Buka menu navigasi"
          aria-expanded={drawerOpen}
          className="flex h-11 w-11 items-center justify-center rounded-sm text-ink transition-colors hover:bg-subtle"
        >
          <List size={22} weight="regular" aria-hidden="true" />
        </button>
      </header>

      {drawerOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Navigasi Admin Dashboard"
            className="animate-fade-up absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-line bg-surface shadow-float"
          >
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu navigasi"
              className="absolute right-3 top-4 flex h-11 w-11 items-center justify-center rounded-sm text-ink-secondary hover:bg-subtle hover:text-ink"
            >
              <X size={20} weight="regular" aria-hidden="true" />
            </button>
            <SidebarContent
              pathname={pathname}
              theme={theme}
              onToggleTheme={toggleTheme}
              onOpenReset={openResetDialog}
              onNavigate={() => setDrawerOpen(false)}
              resetSuccess={resetSuccess}
            />
          </aside>
        </div>
      ) : null}

      <main className="lg:pl-[240px]">
        <div className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>

      <ConfirmDialog
        open={resetOpen}
        title="Reset data demo?"
        description="Semua perubahan dokumen, pengaturan bot, dan riwayat percakapan di sandbox akan dikembalikan ke data awal Kopi Senja Roastery."
        confirmLabel="Reset Data Demo"
        cancelLabel="Batal"
        loadingLabel="Mereset data..."
        confirmVariant="danger"
        loading={resetting}
        error={resetError}
        onConfirm={handleReset}
        onCancel={() => {
          if (!resetting) setResetOpen(false);
        }}
      />
    </div>
  );
}

export default DashboardShell;
