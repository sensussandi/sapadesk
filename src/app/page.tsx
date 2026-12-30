"use client";

import { useCallback, type ReactNode } from "react";
import {
  ArrowCounterClockwise,
  ArrowRight,
  BookOpenText,
  ChatCircleDots,
  CheckCircle,
  Code,
  Moon,
  ShieldCheck,
  Sun,
  Timer,
} from "@phosphor-icons/react";
import { useTheme } from "@/components/ThemeProvider";
import { FloatingWidget } from "@/components/widget/FloatingWidget";
import { SourceChips } from "@/components/widget/SourceChips";
import { DEMO_BOT_CONFIG, DEMO_BOT_ID } from "@/db/seed-data";
import { getContrastTextColor } from "@/lib/contrast";

const STOREFRONT_MENU = [
  {
    name: "Kopi Tubruk Senja",
    note: "Tanpa gula, diseduh air mendidih",
    price: "Rp20.000",
  },
  {
    name: "Es Kopi Aren",
    note: "Manis sedang, gurih",
    price: "Rp30.000",
  },
  {
    name: "Butter Croissant",
    note: "Dipanggang setiap pagi",
    price: "Rp25.000",
  },
];

function FactItem({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-4">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-ink-secondary"
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <h3 className="text-[16px] font-semibold leading-snug text-ink">{title}</h3>
        <div className="mt-1 text-sm leading-relaxed text-ink-secondary">{children}</div>
      </div>
    </li>
  );
}

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const accent = DEMO_BOT_CONFIG.accentColor;
  const accentText = getContrastTextColor(accent);

  const openWidget = useCallback(() => {
    window.dispatchEvent(
      new CustomEvent("sapadesk:open-widget", { detail: { botId: DEMO_BOT_ID } }),
    );
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-sm focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink focus:shadow-popover"
      >
        Lewati ke konten utama
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-canvas">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <a
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-sm text-ink"
            aria-label="SapaDesk, kembali ke beranda"
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-sm text-sm font-bold"
              style={{
                backgroundColor: "var(--brand-primary)",
                color: "var(--btn-primary-text)",
              }}
            >
              S
            </span>
            <span className="text-[17px] font-bold tracking-tight">SapaDesk</span>
          </a>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"
              }
              className="inline-flex h-11 w-11 items-center justify-center gap-2 rounded-sm border border-line-strong bg-surface text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink lg:w-auto lg:px-3"
            >
              {theme === "dark" ? (
                <Sun size={18} weight="regular" aria-hidden="true" />
              ) : (
                <Moon size={18} weight="regular" aria-hidden="true" />
              )}
              <span className="hidden lg:inline">
                {theme === "dark" ? "Mode terang" : "Mode gelap"}
              </span>
            </button>
            <a
              href="/dashboard"
              className="btn btn-primary px-3 text-[13px] sm:px-4 sm:text-sm"
            >
              Buka Admin Sandbox
            </a>
          </div>
        </div>
      </header>

      <main id="konten-utama" className="flex-1">
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 top-[-140px] h-[340px] w-[340px] rounded-full opacity-70 blur-3xl"
            style={{ backgroundColor: "var(--accent-soft)" }}
          />
          <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 pb-14 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:gap-14 lg:pb-20 lg:pt-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-secondary">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: "var(--accent-primary)" }}
                  aria-hidden="true"
                />
                Demo publik SapaDesk dengan data Kopi Senja Roastery
              </p>
              <h1 className="mt-5 text-[32px] font-bold leading-[1.14] tracking-tight text-ink sm:text-[44px] lg:text-[52px]">
                Asisten chat pelanggan berbasis dokumen bisnis, siap dipasang lewat{" "}
                <span className="underline decoration-[var(--accent-primary)] decoration-[3px] underline-offset-[6px]">
                  satu baris kode
                </span>
                .
              </h1>
              <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-ink-secondary sm:text-[17px]">
                SapaDesk menjawab pertanyaan pengunjung dari FAQ dan dokumen toko Anda,
                menyebutkan sumber jawabannya, dan mengaku jujur saat datanya belum tersedia.
                Coba langsung di halaman ini, lalu buka Admin Sandbox untuk menambah data baru.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={openWidget}
                  className="btn btn-accent w-full px-5 text-[15px] sm:w-auto"
                >
                  <ChatCircleDots size={19} weight="regular" aria-hidden="true" />
                  Uji Widget Demo
                </button>
                <a
                  href="/dashboard"
                  className="btn btn-secondary w-full px-5 text-[15px] sm:w-auto"
                >
                  Buka Admin Sandbox
                  <ArrowRight size={17} weight="regular" aria-hidden="true" />
                </a>
              </div>

              <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
                <CheckCircle
                  size={16}
                  weight="regular"
                  aria-hidden="true"
                  className="mt-0.5 shrink-0"
                />
                <span>
                  Tanpa daftar akun. Data demo bisa dikembalikan ke kondisi awal kapan saja dari
                  tombol Reset Data Demo di Admin Sandbox.
                </span>
              </p>
            </div>

            <figure className="card relative overflow-hidden shadow-float">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
                <span className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: "var(--brand-primary)" }}
                    aria-hidden="true"
                  />
                  Contoh jawaban dari data Kopi Senja
                </span>
                <span className="badge badge-ready">Sumber dikutip</span>
              </div>

              <div className="space-y-3 px-4 py-5 sm:px-5">
                <div className="flex justify-end">
                  <p
                    className="max-w-[90%] px-3.5 py-2.5 text-[15px] leading-relaxed"
                    style={{
                      backgroundColor: accent,
                      color: accentText,
                      borderRadius: "16px 16px 4px 16px",
                    }}
                  >
                    Kopi apa yang tidak terlalu manis dan harganya di bawah 35 ribu?
                  </p>
                </div>
                <div className="flex flex-col items-start">
                  <p
                    className="max-w-[92%] bg-subtle px-3.5 py-2.5 text-[15px] leading-relaxed text-ink"
                    style={{ borderRadius: "16px 16px 16px 4px" }}
                  >
                    Americano Rp24.000 dan Long Black Rp26.000 bisa jadi pilihan. Keduanya tanpa
                    gula, jadi tidak terlalu manis.
                  </p>
                  <SourceChips
                    sources={[{ documentId: "menu-minuman", title: "Menu Minuman & Harga" }]}
                  />
                </div>
              </div>

              <figcaption className="border-t border-line bg-subtle px-4 py-3 text-xs leading-relaxed text-ink-secondary sm:px-5">
                Bot menyusun jawaban dari FAQ dan dokumen toko, lalu menyebutkan judul sumber
                yang dipakai. Jika datanya belum ada, bot mengatakannya terus terang.
              </figcaption>
            </figure>
          </div>
        </section>

        <section
          aria-labelledby="walkthrough-heading"
          className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 lg:pb-20"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
              Alur uji 3 langkah
            </p>
            <h2
              id="walkthrough-heading"
              className="mt-2 text-[26px] font-semibold leading-tight tracking-tight text-ink sm:text-[32px]"
            >
              Coba dari bertanya sampai menambah data baru.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">
              Semua langkah bisa dilakukan langsung tanpa akun. Bot demo memakai enam dokumen
              awal Kopi Senja Roastery yang bisa Anda ubah atau tambah dari Admin Sandbox.
            </p>
          </div>

          <div className="card mt-8 grid overflow-hidden lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            <div className="p-5 sm:p-7 lg:p-8">
              <h3 className="text-[18px] font-semibold text-ink">
                Tiga langkah yang bisa Anda coba sekarang
              </h3>
              <ol className="mt-6 space-y-6">
                <li className="flex gap-4">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums"
                    style={{
                      backgroundColor: "var(--brand-soft)",
                      color: "var(--brand-primary)",
                    }}
                    aria-hidden="true"
                  >
                    1
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-[16px] font-semibold leading-snug text-ink">
                      Tanya soal menu Kopi Senja
                    </h4>
                    <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                      Buka widget lalu pilih pertanyaan cepat soal kopi di bawah Rp35.000 atau
                      tulis pertanyaan Anda sendiri. Jawaban muncul bertahap lengkap dengan chip
                      sumber.
                    </p>
                    <button
                      type="button"
                      onClick={openWidget}
                      className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 rounded-sm text-sm font-medium text-ink underline-offset-2 hover:underline"
                    >
                      Buka widget demo
                      <ArrowRight size={15} weight="regular" aria-hidden="true" />
                    </button>
                  </div>
                </li>

                <li className="flex gap-4">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums"
                    style={{
                      backgroundColor: "var(--brand-soft)",
                      color: "var(--brand-primary)",
                    }}
                    aria-hidden="true"
                  >
                    2
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-[16px] font-semibold leading-snug text-ink">
                      Tambah FAQ di Admin Sandbox
                    </h4>
                    <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                      Masuk ke Knowledge Base dan tambahkan FAQ baru, misalnya promo akhir pekan.
                      Status dokumen berubah menjadi siap setelah isinya dipecah dan diindeks.
                    </p>
                    <a
                      href="/dashboard/knowledge"
                      className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 rounded-sm text-sm font-medium text-ink underline-offset-2 hover:underline"
                    >
                      Buka Knowledge Base
                      <ArrowRight size={15} weight="regular" aria-hidden="true" />
                    </a>
                  </div>
                </li>

                <li className="flex gap-4">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums"
                    style={{
                      backgroundColor: "var(--brand-soft)",
                      color: "var(--brand-primary)",
                    }}
                    aria-hidden="true"
                  >
                    3
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-[16px] font-semibold leading-snug text-ink">
                      Tanya ulang dan lihat sumber baru muncul
                    </h4>
                    <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                      Kembali ke halaman ini dan ajukan pertanyaan yang sama. Chip sumber di
                      bawah jawaban akan menampilkan FAQ yang baru Anda tambahkan.
                    </p>
                    <button
                      type="button"
                      onClick={openWidget}
                      className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 rounded-sm text-sm font-medium text-ink underline-offset-2 hover:underline"
                    >
                      Tanya ulang di widget
                      <ArrowRight size={15} weight="regular" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              </ol>
            </div>

            <div className="border-t border-line bg-subtle p-5 sm:p-7 lg:border-l lg:border-t-0 lg:p-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[18px] font-semibold text-ink">Pratinjau toko Kopi Senja</h3>
                <span className="badge badge-ready">Widget aktif</span>
              </div>

              <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-float">
                <div className="flex items-center gap-2 border-b border-line bg-subtle px-3 py-2">
                  <span className="flex gap-1.5" aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                    <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                    <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                  </span>
                  <span className="mx-auto rounded-full border border-line bg-surface px-2.5 py-0.5 text-[10px] font-medium text-ink-muted">
                    Pratinjau halaman toko
                  </span>
                  <span className="w-8 shrink-0" aria-hidden="true" />
                </div>

                <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                  <div>
                    <p className="text-[15px] font-bold leading-none tracking-tight text-ink">
                      Kopi Senja
                    </p>
                    <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
                      Roastery
                    </p>
                  </div>
                  <div
                    className="hidden items-center gap-3 text-[11px] font-medium text-ink-secondary sm:flex"
                    aria-hidden="true"
                  >
                    <span>Menu</span>
                    <span>Cabang</span>
                    <span>Cerita</span>
                  </div>
                </div>

                <div
                  className="px-4 py-5"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--bg-subtle) 0%, var(--accent-soft) 100%)",
                  }}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                    Braga, Kemang, Kaliurang
                  </p>
                  <p className="mt-2 max-w-[26ch] text-[20px] font-semibold leading-[1.25] tracking-tight text-ink">
                    Kopi yang diseduh pelan, ruang untuk berhenti sebentar.
                  </p>
                </div>

                <ul className="divide-y divide-line border-t border-line">
                  {STOREFRONT_MENU.map((item) => (
                    <li
                      key={item.name}
                      className="flex items-baseline justify-between gap-3 px-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-ink">{item.name}</p>
                        <p className="text-[11px] text-ink-muted">{item.note}</p>
                      </div>
                      <span className="shrink-0 text-[13px] font-semibold tabular-nums text-ink">
                        {item.price}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="flex items-center justify-between gap-3 border-t border-line bg-subtle px-4 py-3">
                  <p className="text-xs leading-snug text-ink-secondary">
                    Ada pertanyaan soal menu atau promo?
                  </p>
                  <button
                    type="button"
                    onClick={openWidget}
                    className="btn btn-accent shrink-0 px-3 text-sm"
                  >
                    <ChatCircleDots size={18} weight="regular" aria-hidden="true" />
                    Tanya Senja
                  </button>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                Tombol Tanya Senja membuka widget sungguhan yang terhubung ke Knowledge Base
                demo. Tombol yang sama juga tersedia di pojok kanan bawah halaman ini.
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="facts-heading" className="border-t border-line">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                Yang bisa diperiksa
              </p>
              <h2
                id="facts-heading"
                className="mt-2 text-[26px] font-semibold leading-tight tracking-tight text-ink sm:text-[32px]"
              >
                Bukan kotak hitam. Semua bisa Anda cek di sandbox.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">
                Setiap jawaban, batas demo, dan perubahan data tersimpan serta bisa ditelusuri
                lewat halaman admin yang sama.
              </p>
            </div>

            <ul className="mt-9 grid gap-x-10 gap-y-8 sm:grid-cols-2">
              <FactItem
                icon={<BookOpenText size={20} weight="regular" />}
                title="Setiap jawaban menyebut sumber"
              >
                <p>
                  Di bawah balasan bot tampil chip sumber berisi judul FAQ atau dokumen yang
                  dipakai. Riwayat lengkapnya bisa dibuka di menu Percakapan pada Admin Sandbox.
                </p>
              </FactItem>

              <FactItem
                icon={<ShieldCheck size={20} weight="regular" />}
                title="Tidak mengarang saat data kosong"
              >
                <p>
                  Jika pencarian tidak menemukan potongan data yang cukup relevan, bot menjawab
                  bahwa informasinya belum tersedia di Knowledge Base dan menyarankan menghubungi
                  admin, tanpa sumber palsu.
                </p>
              </FactItem>

              <FactItem
                icon={<Timer size={20} weight="regular" />}
                title="Batas demo yang terbuka"
              >
                <p>
                  Sandbox membatasi 15 pesan chat per 10 menit dan maksimal 10 dokumen aktif.
                  Tombol Reset Data Demo di sidebar mengembalikan semuanya ke data awal Kopi
                  Senja Roastery.
                </p>
              </FactItem>

              <FactItem
                icon={<Code size={20} weight="regular" />}
                title="Satu baris kode, iframe terisolasi"
              >
                <p>
                  Widget dipasang lewat satu tag{" "}
                  <code className="font-mono-code text-ink">&lt;script&gt;</code>, berjalan di
                  dalam iframe terisolasi, dan bisa ditutup dengan tombol Escape maupun tombol
                  tutup.
                </p>
                <a
                  href="/dashboard/embed"
                  className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 rounded-sm text-sm font-medium text-ink underline-offset-2 hover:underline"
                >
                  Lihat Kode Embed
                  <ArrowRight size={15} weight="regular" aria-hidden="true" />
                </a>
              </FactItem>
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="closing-heading"
          className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 lg:pb-20"
        >
          <div className="card p-6 sm:p-8 lg:flex lg:items-center lg:justify-between lg:gap-10">
            <div className="max-w-2xl">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                <ArrowCounterClockwise size={15} weight="regular" aria-hidden="true" />
                Mode sandbox
              </p>
              <h2
                id="closing-heading"
                className="mt-2 text-[24px] font-semibold leading-tight tracking-tight text-ink sm:text-[28px]"
              >
                Coba juga dari sisi admin.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Kelola FAQ dan dokumen, tinjau percakapan beserta sumbernya, ubah sapaan dan
                warna bot, lalu salin kode embed untuk website Anda. Semua perubahan di sandbox
                bisa direset ke data awal Kopi Senja Roastery.
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:mt-0 lg:shrink-0">
              <a href="/dashboard" className="btn btn-primary text-sm">
                Buka Admin Sandbox
                <ArrowRight size={17} weight="regular" aria-hidden="true" />
              </a>
              <a href="/dashboard/embed" className="btn btn-secondary text-sm">
                Lihat Kode Embed
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 pb-28 pt-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:pb-24">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-sm text-sm font-bold"
              style={{
                backgroundColor: "var(--brand-primary)",
                color: "var(--btn-primary-text)",
              }}
            >
              S
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">SapaDesk</p>
              <p className="text-xs text-ink-muted">
                Demo sandbox memakai data fiktif Kopi Senja Roastery.
              </p>
            </div>
          </div>
          <nav aria-label="Tautan footer">
            <ul className="flex flex-wrap items-center gap-x-5">
              <li>
                <a
                  href="/dashboard"
                  className="inline-flex min-h-[44px] items-center rounded-sm text-sm font-medium text-ink-secondary underline-offset-2 hover:text-ink hover:underline"
                >
                  Admin Sandbox
                </a>
              </li>
              <li>
                <a
                  href="/dashboard/embed"
                  className="inline-flex min-h-[44px] items-center rounded-sm text-sm font-medium text-ink-secondary underline-offset-2 hover:text-ink hover:underline"
                >
                  Kode Embed
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </footer>

      <FloatingWidget botId={DEMO_BOT_ID} />
    </div>
  );
}
