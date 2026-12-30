"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowCounterClockwise,
  CheckCircle,
  Plus,
  SlidersHorizontal,
  Trash,
  WarningCircle,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { ChatWidget } from "@/components/widget/ChatWidget";
import type { WidgetBotConfig } from "@/components/widget/types";
import { DEMO_BOT_ID } from "@/db/seed-data";
import { getContrastRatio, getContrastTextColor } from "@/lib/contrast";
import { MAX_QUICK_PROMPTS } from "@/lib/validation";

type BotTone = "casual" | "formal";

type BotSettingsResponse = {
  id: string;
  name: string;
  welcomeMessage: string;
  tone: BotTone;
  accentColor: string;
  quickPrompts: string[];
  isDemo?: boolean;
};

type Draft = {
  name: string;
  welcomeMessage: string;
  tone: BotTone;
  accentColor: string;
  quickPrompts: string[];
};

const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;
const ACCENT_PRESETS: Array<{ hex: string; label: string }> = [
  { hex: "#14532D", label: "Hijau Hutan" },
  { hex: "#C2410C", label: "Terakota" },
  { hex: "#1D4ED8", label: "Biru Tua" },
  { hex: "#9D174D", label: "Merah Marun" },
  { hex: "#FDE047", label: "Kuning Terang" },
];

const TONE_OPTIONS: Array<{ value: BotTone; label: string; description: string }> = [
  {
    value: "casual",
    label: "Ramah Santai",
    description: "Bahasa hangat dan akrab, cocok untuk kafe dan toko ritel.",
  },
  {
    value: "formal",
    label: "Profesional Formal",
    description: "Bahasa ringkas dan sopan, cocok untuk layanan bisnis.",
  },
];

function normalizeDraft(draft: Draft): Draft {
  return {
    name: draft.name.trim(),
    welcomeMessage: draft.welcomeMessage.trim(),
    tone: draft.tone,
    accentColor: draft.accentColor.trim().toUpperCase(),
    quickPrompts: draft.quickPrompts.map((prompt) => prompt.trim()).filter(Boolean),
  };
}

function draftFromBot(bot: BotSettingsResponse): Draft {
  return {
    name: bot.name,
    welcomeMessage: bot.welcomeMessage,
    tone: bot.tone === "formal" ? "formal" : "casual",
    accentColor: bot.accentColor.toUpperCase(),
    quickPrompts: (bot.quickPrompts ?? []).slice(0, MAX_QUICK_PROMPTS),
  };
}

function serializeDraft(draft: Draft): string {
  return JSON.stringify(normalizeDraft(draft));
}

export function SettingsEditor() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [welcomeMessage, setWelcomeMessage] = useState("");
  const [tone, setTone] = useState<BotTone>("casual");
  const [quickPrompts, setQuickPrompts] = useState<string[]>([]);
  const [accentColor, setAccentColor] = useState("#C2410C");
  const [accentInput, setAccentInput] = useState("#C2410C");
  const [savedDraft, setSavedDraft] = useState<Draft | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch(
        `/api/bot/settings?botId=${encodeURIComponent(DEMO_BOT_ID)}`,
        { cache: "no-store" },
      );
      const data = (await response.json().catch(() => null)) as
        | { bot?: BotSettingsResponse; error?: string; message?: string }
        | null;
      if (!response.ok || !data?.bot) {
        throw new Error(data?.error || data?.message || "Gagal memuat pengaturan bot.");
      }
      const draft = draftFromBot(data.bot);
      setName(draft.name);
      setWelcomeMessage(draft.welcomeMessage);
      setTone(draft.tone);
      setQuickPrompts(draft.quickPrompts);
      const normalizedAccent = HEX_PATTERN.test(draft.accentColor)
        ? draft.accentColor
        : "#C2410C";
      setAccentColor(normalizedAccent);
      setAccentInput(normalizedAccent);
      setSavedDraft(draft);
      setFormError(null);
      setSaveError(null);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Gagal memuat pengaturan bot. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
    const handleReset = () => {
      setSuccessMessage(null);
      void loadSettings();
    };
    window.addEventListener("sapadesk:demo-reset", handleReset);
    return () => window.removeEventListener("sapadesk:demo-reset", handleReset);
  }, [loadSettings]);

  const accentValid = HEX_PATTERN.test(accentInput.trim());
  const previewAccent = accentValid ? accentInput.trim().toUpperCase() : accentColor;
  const contrastText = getContrastTextColor(previewAccent);
  const contrastRatio = getContrastRatio(contrastText, previewAccent);
  const passesAA = contrastRatio >= 4.5;

  const currentDraft: Draft = useMemo(
    () => ({
      name,
      welcomeMessage,
      tone,
      accentColor: accentValid ? accentInput.trim().toUpperCase() : accentColor,
      quickPrompts,
    }),
    [accentColor, accentInput, accentValid, name, quickPrompts, tone, welcomeMessage],
  );

  const dirty = savedDraft ? serializeDraft(currentDraft) !== serializeDraft(savedDraft) : false;

  useEffect(() => {
    if (dirty) setSuccessMessage(null);
  }, [dirty]);

  const removeQuickPrompt = (index: number) => {
    setQuickPrompts((previous) => previous.filter((_, itemIndex) => itemIndex !== index));
    setFormError(null);
  };

  const setQuickPromptAt = (index: number, value: string) => {
    setQuickPrompts((previous) =>
      previous.map((item, itemIndex) => (itemIndex === index ? value : item)),
    );
    setFormError(null);
  };

  const handleRevert = () => {
    if (!savedDraft) return;
    setName(savedDraft.name);
    setWelcomeMessage(savedDraft.welcomeMessage);
    setTone(savedDraft.tone);
    setQuickPrompts(savedDraft.quickPrompts);
    setAccentColor(savedDraft.accentColor);
    setAccentInput(savedDraft.accentColor);
    setFormError(null);
    setSaveError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setFormError(null);
    setSaveError(null);
    setSuccessMessage(null);

    const trimmedName = name.trim();
    const trimmedWelcome = welcomeMessage.trim();
    const cleanedPrompts = quickPrompts.map((prompt) => prompt.trim()).filter(Boolean);
    const normalizedAccent = accentInput.trim().toUpperCase();

    if (!trimmedName) {
      setFormError("Nama bot wajib diisi.");
      return;
    }
    if (trimmedName.length > 60) {
      setFormError("Nama bot maksimal 60 karakter.");
      return;
    }
    if (!trimmedWelcome) {
      setFormError("Pesan sapaan wajib diisi.");
      return;
    }
    if (trimmedWelcome.length > 400) {
      setFormError("Pesan sapaan maksimal 400 karakter.");
      return;
    }
    if (!HEX_PATTERN.test(normalizedAccent)) {
      setFormError("Warna aksen harus berformat hex 6 digit, contoh #14532D.");
      return;
    }
    if (cleanedPrompts.length > MAX_QUICK_PROMPTS) {
      setFormError(`Maksimal ${MAX_QUICK_PROMPTS} pertanyaan cepat.`);
      return;
    }
    if (cleanedPrompts.some((prompt) => prompt.length > 120)) {
      setFormError("Setiap pertanyaan cepat maksimal 120 karakter.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/bot/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          botId: DEMO_BOT_ID,
          name: trimmedName,
          welcomeMessage: trimmedWelcome,
          tone,
          accentColor: normalizedAccent,
          quickPrompts: cleanedPrompts,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { bot?: BotSettingsResponse; error?: string; message?: string }
        | null;
      if (!response.ok || !data?.bot) {
        throw new Error(data?.error || data?.message || "Gagal menyimpan pengaturan bot.");
      }
      const saved = draftFromBot(data.bot);
      setName(saved.name);
      setWelcomeMessage(saved.welcomeMessage);
      setTone(saved.tone);
      setQuickPrompts(saved.quickPrompts);
      const savedAccent = HEX_PATTERN.test(saved.accentColor) ? saved.accentColor : normalizedAccent;
      setAccentColor(savedAccent);
      setAccentInput(savedAccent);
      setSavedDraft(saved);
      setSuccessMessage("Pengaturan bot berhasil disimpan dan langsung dipakai widget.");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("sapadesk:settings-updated"));
      }
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan pengaturan bot. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setSaving(false);
    }
  };

  const previewBot: WidgetBotConfig = {
    id: DEMO_BOT_ID,
    name: name.trim() || "Nama Bot",
    welcomeMessage:
      welcomeMessage.trim() ||
      "Pesan sapaan akan tampil di sini setelah Anda mengisi kolom pesan sapaan.",
    tone,
    accentColor: previewAccent,
    quickPrompts: quickPrompts
      .map((prompt) => prompt.trim())
      .filter(Boolean)
      .slice(0, MAX_QUICK_PROMPTS),
    isDemo: true,
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-[24px] font-semibold leading-tight text-ink">Pengaturan Bot</h1>
        <p className="max-w-2xl text-sm text-ink-secondary">
          Ubah identitas, sapaan, nada bicara, pertanyaan cepat, dan warna aksen widget. Semua
          perubahan langsung terlihat di pratinjau sebelum disimpan.
        </p>
      </header>

      {loading ? (
        <div
          className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_380px]"
          role="status"
          aria-live="polite"
        >
          <span className="sr-only">Memuat pengaturan bot...</span>
          <div className="card space-y-5 p-5">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="space-y-2">
                <div className="skeleton h-4 w-32" />
                <div className="skeleton h-11 w-full" />
              </div>
            ))}
            <div className="skeleton h-11 w-40" />
          </div>
          <div className="space-y-3">
            <div className="skeleton h-6 w-36" />
            <div className="skeleton h-[520px] w-full rounded-lg" />
          </div>
        </div>
      ) : loadError ? (
        <ErrorBanner message={loadError} onRetry={() => void loadSettings()} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <form onSubmit={handleSubmit} noValidate className="card overflow-hidden">
            <div className="space-y-6 p-5 sm:p-6">
              <div>
                <label htmlFor="bot-name" className="label">
                  Nama bot
                </label>
                <input
                  id="bot-name"
                  type="text"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setFormError(null);
                  }}
                  maxLength={60}
                  placeholder="Contoh: Senja"
                  className="input"
                  disabled={saving}
                  aria-invalid={formError?.includes("Nama bot") || undefined}
                />
                <div className="mt-1 flex items-start justify-between gap-3">
                  <p className="hint">Nama ini tampil di header widget dan saat bot menyapa.</p>
                  <span className="shrink-0 text-xs text-ink-muted tabular-nums">
                    {name.length}/60
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="bot-welcome" className="label">
                  Pesan sapaan
                </label>
                <textarea
                  id="bot-welcome"
                  value={welcomeMessage}
                  onChange={(event) => {
                    setWelcomeMessage(event.target.value);
                    setFormError(null);
                  }}
                  rows={4}
                  maxLength={400}
                  placeholder="Tulis kalimat pembuka yang dilihat pengunjung saat widget dibuka."
                  className="input min-h-[110px] resize-y"
                  disabled={saving}
                  aria-invalid={formError?.includes("Pesan sapaan") || undefined}
                />
                <div className="mt-1 flex items-start justify-between gap-3">
                  <p className="hint">
                    Sebutkan nama toko dan topik yang bisa ditanyakan agar pengunjung tahu harus
                    mulai dari mana.
                  </p>
                  <span className="shrink-0 text-xs text-ink-muted tabular-nums">
                    {welcomeMessage.length}/400
                  </span>
                </div>
              </div>

              <fieldset>
                <legend className="label">Nada bicara</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {TONE_OPTIONS.map((option) => {
                    const active = tone === option.value;
                    return (
                      <label
                        key={option.value}
                        className={`flex min-h-[64px] cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors ${
                          active
                            ? "border-[var(--brand-primary)] bg-subtle"
                            : "border-line hover:bg-subtle"
                        }`}
                      >
                        <input
                          type="radio"
                          name="bot-tone"
                          value={option.value}
                          checked={active}
                          onChange={() => {
                            setTone(option.value);
                            setFormError(null);
                          }}
                          disabled={saving}
                          className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand-primary)]"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-ink">
                            {option.label}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-ink-secondary">
                            {option.description}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="label !mb-0">Pertanyaan cepat</span>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {quickPrompts.length}/{MAX_QUICK_PROMPTS}
                  </span>
                </div>
                <p className="hint mb-3">
                  Tampil sebagai tombol saran di bawah pesan sapaan. Kosongkan jika tidak ingin
                  menampilkan pertanyaan cepat.
                </p>

                {quickPrompts.length === 0 ? (
                  <p className="rounded-sm border border-dashed border-line-strong px-3 py-3 text-sm text-ink-secondary">
                    Belum ada pertanyaan cepat. Tambahkan hingga {MAX_QUICK_PROMPTS} pertanyaan
                    agar pengunjung lebih mudah memulai percakapan.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {quickPrompts.map((prompt, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <label htmlFor={`quick-prompt-${index}`} className="sr-only">
                            Pertanyaan cepat {index + 1}
                          </label>
                          <input
                            id={`quick-prompt-${index}`}
                            type="text"
                            value={prompt}
                            onChange={(event) => setQuickPromptAt(index, event.target.value)}
                            maxLength={120}
                            placeholder={
                              index === 0
                                ? "Contoh: Jam buka dan lokasi cabang di mana saja?"
                                : "Tulis pertanyaan cepat lainnya"
                            }
                            className="input"
                            disabled={saving}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeQuickPrompt(index)}
                          disabled={saving}
                          aria-label={`Hapus pertanyaan cepat ${index + 1}`}
                          title="Hapus pertanyaan"
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-line-strong bg-surface text-ink-secondary transition-colors hover:bg-subtle hover:text-ink disabled:opacity-45"
                        >
                          <Trash size={17} weight="regular" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setQuickPrompts((previous) =>
                      previous.length >= MAX_QUICK_PROMPTS ? previous : [...previous, ""],
                    );
                    setFormError(null);
                  }}
                  disabled={saving || quickPrompts.length >= MAX_QUICK_PROMPTS}
                  className="btn btn-secondary mt-3 px-3 text-sm"
                >
                  <Plus size={16} weight="regular" aria-hidden="true" />
                  Tambah Pertanyaan Cepat
                </button>
              </div>

              <div>
                <span className="label">Warna aksen widget</span>
                <div className="flex flex-wrap items-start gap-3">
                  <input
                    id="bot-accent-picker"
                    type="color"
                    value={previewAccent}
                    onChange={(event) => {
                      const next = event.target.value.toUpperCase();
                      setAccentColor(next);
                      setAccentInput(next);
                      setFormError(null);
                    }}
                    disabled={saving}
                    aria-label="Pilih warna aksen dari palet"
                    className="h-11 w-14 shrink-0 rounded-sm border border-line-strong bg-surface p-1"
                  />
                  <div className="min-w-[150px] flex-1">
                    <label htmlFor="bot-accent" className="sr-only">
                      Kode hex warna aksen
                    </label>
                    <input
                      id="bot-accent"
                      type="text"
                      value={accentInput}
                      onChange={(event) => {
                        const next = event.target.value;
                        setAccentInput(next);
                        if (HEX_PATTERN.test(next.trim())) {
                          setAccentColor(next.trim().toUpperCase());
                        }
                        setFormError(null);
                      }}
                      maxLength={7}
                      spellCheck={false}
                      autoComplete="off"
                      placeholder="#C2410C"
                      aria-describedby="bot-accent-hint"
                      aria-invalid={!accentValid || undefined}
                      className="input font-mono-code uppercase"
                      disabled={saving}
                    />
                  </div>
                  <div
                    className="inline-flex h-11 shrink-0 items-center rounded-sm px-4 text-sm font-medium"
                    style={{ backgroundColor: previewAccent, color: contrastText }}
                    aria-hidden="true"
                  >
                    Contoh tombol
                  </div>
                </div>
                <p
                  id="bot-accent-hint"
                  className="hint mt-1"
                  style={accentValid ? undefined : { color: "var(--status-failed-text)" }}
                >
                  {accentValid
                    ? "Gunakan format hex 6 digit, contoh #14532D. Warna teks pada tombol dan gelembung pengunjung dipilih otomatis."
                    : "Format warna belum valid. Gunakan format hex 6 digit, contoh #14532D."}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-ink-secondary">Pilihan cepat:</span>
                  {ACCENT_PRESETS.map((preset) => {
                    const active = previewAccent === preset.hex;
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => {
                          setAccentColor(preset.hex);
                          setAccentInput(preset.hex);
                          setFormError(null);
                        }}
                        disabled={saving}
                        aria-label={`Pakai warna ${preset.label} ${preset.hex}`}
                        aria-pressed={active}
                        title={`${preset.label} ${preset.hex}`}
                        className={`inline-flex min-h-[44px] items-center gap-2 rounded-sm border px-2.5 text-xs font-medium transition-colors ${
                          active
                            ? "border-[var(--brand-primary)] bg-subtle text-ink"
                            : "border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ backgroundColor: preset.hex }}
                          aria-hidden="true"
                        />
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-md border border-line bg-subtle p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium text-ink">Pratinjau kontras WCAG</p>
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                      style={
                        passesAA
                          ? {
                              backgroundColor: "var(--status-ready-bg)",
                              color: "var(--status-ready-text)",
                            }
                          : {
                              backgroundColor: "var(--status-failed-bg)",
                              color: "var(--status-failed-text)",
                            }
                      }
                    >
                      {passesAA ? (
                        <CheckCircle size={13} weight="regular" aria-hidden="true" />
                      ) : (
                        <WarningCircle size={13} weight="regular" aria-hidden="true" />
                      )}
                      {passesAA ? "Lulus AA" : "Di bawah AA"}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                    <span className="tabular-nums">
                      Warna teks otomatis:{" "}
                      <span className="font-mono-code font-medium text-ink">{contrastText}</span>
                    </span>
                    <span className="tabular-nums">
                      Rasio kontras:{" "}
                      <span className="font-mono-code font-medium text-ink">
                        {contrastRatio.toFixed(2)}:1
                      </span>
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-ink-muted">
                    Latar terang memakai teks gelap #1C1B18, latar gelap memakai teks putih.
                    Rasio minimal teks normal WCAG AA adalah 4.5:1.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 border-t border-line bg-subtle px-5 py-4 sm:px-6">
              {formError ? (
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
                  <span>{formError}</span>
                </div>
              ) : null}

              {saveError ? (
                <ErrorBanner message={saveError} onRetry={() => setSaveError(null)} retryLabel="Tutup" />
              ) : null}

              {successMessage ? (
                <div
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
                  <span>{successMessage}</span>
                </div>
              ) : null}

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
                <Button
                  variant="secondary"
                  onClick={handleRevert}
                  disabled={!dirty || saving}
                  className="text-sm"
                >
                  <ArrowCounterClockwise size={17} weight="regular" aria-hidden="true" />
                  Batalkan Perubahan
                </Button>
                <Button
                  type="submit"
                  disabled={saving || !dirty}
                  aria-busy={saving || undefined}
                  className="text-sm"
                >
                  <SlidersHorizontal size={17} weight="regular" aria-hidden="true" />
                  {saving ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
              {!dirty && !saving ? (
                <p className="text-xs text-ink-muted sm:text-right">
                  Belum ada perubahan yang belum disimpan.
                </p>
              ) : null}
            </div>
          </form>

          <aside aria-labelledby="live-preview-heading" className="space-y-3 lg:sticky lg:top-6">
            <div>
              <h2 id="live-preview-heading" className="text-[18px] font-semibold text-ink">
                Pratinjau Langsung
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Tampilan widget mengikuti isian di formulir. Perubahan baru dikirim ke widget live
                setelah Anda menekan Simpan Perubahan.
              </p>
            </div>
            <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-popover">
              <div className="h-[540px]">
                <ChatWidget
                  botId={DEMO_BOT_ID}
                  mode="preview"
                  previewBot={previewBot}
                  className="h-full"
                />
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export default SettingsEditor;
