"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowClockwise,
  BookOpenText,
  FilePdf,
  FileText,
  PencilSimple,
  Plus,
  Trash,
  UploadSimple,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Modal } from "@/components/ui/Modal";
import { DEMO_BOT_ID } from "@/db/seed-data";
import { formatDateTime, formatFileSize } from "@/lib/format";

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_ACTIVE_DOCUMENTS = 10;
const ALLOWED_EXTENSIONS = [".txt", ".md", ".pdf"];

type KnowledgeDocument = {
  id: string;
  botId: string;
  title: string;
  sourceType: "faq" | "txt" | "md" | "pdf";
  rawContent: string;
  status: "indexing" | "ready" | "failed";
  chunkCount: number;
  createdAt: string;
  updatedAt: string;
};

const SOURCE_LABELS: Record<KnowledgeDocument["sourceType"], string> = {
  faq: "FAQ",
  txt: "TXT",
  md: "MD",
  pdf: "PDF",
};

function SourceIcon({ type }: { type: KnowledgeDocument["sourceType"] }) {
  if (type === "pdf") {
    return <FilePdf size={17} weight="regular" aria-hidden="true" className="shrink-0 text-ink-muted" />;
  }
  if (type === "faq") {
    return <BookOpenText size={17} weight="regular" aria-hidden="true" className="shrink-0 text-ink-muted" />;
  }
  return <FileText size={17} weight="regular" aria-hidden="true" className="shrink-0 text-ink-muted" />;
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  const data = (await response.json().catch(() => null)) as
    | { error?: string; message?: string }
    | null;
  return data?.error || data?.message || fallback;
}

export function KnowledgeManager() {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addTab, setAddTab] = useState<"text" | "file">("text");
  const [addTitle, setAddTitle] = useState("");
  const [addContent, setAddContent] = useState("");
  const [addFile, setAddFile] = useState<File | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [addSubmitting, setAddSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editDoc, setEditDoc] = useState<KnowledgeDocument | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<KnowledgeDocument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/knowledge?botId=${encodeURIComponent(DEMO_BOT_ID)}`,
        { cache: "no-store" },
      );
      if (!response.ok) {
        throw new Error(await readErrorMessage(response, "Gagal memuat daftar dokumen."));
      }
      const data = (await response.json().catch(() => null)) as
        | { documents?: KnowledgeDocument[] }
        | null;
      setDocuments(Array.isArray(data?.documents) ? data.documents : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat daftar dokumen. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDocuments();
    const handleReset = () => void loadDocuments();
    window.addEventListener("sapadesk:demo-reset", handleReset);
    return () => window.removeEventListener("sapadesk:demo-reset", handleReset);
  }, [loadDocuments]);

  const activeCount = documents.filter((doc) => doc.status !== "failed").length;

  const openAddModal = () => {
    setAddTab("text");
    setAddTitle("");
    setAddContent("");
    setAddFile(null);
    setAddError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setAddOpen(true);
  };

  const closeAddModal = () => {
    if (addSubmitting) return;
    setAddOpen(false);
    setAddError(null);
  };

  const handleAddSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (addSubmitting) return;
    setAddError(null);

    if (addTab === "text") {
      const title = addTitle.trim();
      const content = addContent.trim();
      if (!title) {
        setAddError("Judul pengetahuan wajib diisi.");
        return;
      }
      if (!content) {
        setAddError("Isi pengetahuan wajib diisi.");
        return;
      }

      setAddSubmitting(true);
      try {
        const response = await fetch("/api/knowledge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ botId: DEMO_BOT_ID, title, content }),
        });
        if (!response.ok) {
          throw new Error(await readErrorMessage(response, "Gagal menambahkan pengetahuan."));
        }
        const data = (await response.json()) as { document?: KnowledgeDocument };
        if (data.document) {
          setDocuments((previous) => [
            data.document as KnowledgeDocument,
            ...previous.filter((doc) => doc.id !== data.document?.id),
          ]);
        } else {
          await loadDocuments();
        }
        setAddOpen(false);
      } catch (err) {
        setAddError(err instanceof Error ? err.message : "Gagal menambahkan pengetahuan.");
      } finally {
        setAddSubmitting(false);
      }
      return;
    }

    if (!addFile) {
      setAddError("Pilih file .txt, .md, atau .pdf terlebih dahulu.");
      return;
    }
    if (addFile.size > MAX_FILE_BYTES) {
      setAddError("Ukuran file melebihi batas maksimal 2 MB. Perkecil file lalu unggah kembali.");
      return;
    }
    const lowerName = addFile.name.toLowerCase();
    const extension = lowerName.slice(lowerName.lastIndexOf("."));
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      setAddError("Format file tidak didukung. Gunakan file .txt, .md, atau .pdf.");
      return;
    }
    if (addFile.size === 0) {
      setAddError("File kosong atau tidak memiliki teks yang bisa dibaca.");
      return;
    }

    setAddSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("botId", DEMO_BOT_ID);
      formData.append("file", addFile);
      const title = addTitle.trim();
      if (title) formData.append("title", title);
      const response = await fetch("/api/knowledge", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response, "Gagal mengunggah dokumen."));
      }
      const data = (await response.json()) as { document?: KnowledgeDocument };
      if (data.document) {
        setDocuments((previous) => [
          data.document as KnowledgeDocument,
          ...previous.filter((doc) => doc.id !== data.document?.id),
        ]);
      } else {
        await loadDocuments();
      }
      setAddOpen(false);
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Gagal mengunggah dokumen.");
    } finally {
      setAddSubmitting(false);
    }
  };

  const openEditModal = (doc: KnowledgeDocument) => {
    setEditDoc(doc);
    setEditTitle(doc.title);
    setEditContent(doc.rawContent ?? "");
    setEditError(null);
  };

  const closeEditModal = () => {
    if (editSubmitting) return;
    setEditDoc(null);
    setEditError(null);
  };

  const handleEditSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editDoc || editSubmitting) return;
    setEditError(null);
    const title = editTitle.trim();
    const content = editContent.trim();
    if (!title) {
      setEditError("Judul pengetahuan wajib diisi.");
      return;
    }
    if (!content) {
      setEditError("Isi pengetahuan wajib diisi.");
      return;
    }

    setEditSubmitting(true);
    try {
      const response = await fetch(`/api/knowledge/${encodeURIComponent(editDoc.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response, "Gagal menyimpan perubahan dokumen."));
      }
      const data = (await response.json()) as { document?: KnowledgeDocument };
      if (data.document) {
        const updated = data.document;
        setDocuments((previous) =>
          previous.map((doc) => (doc.id === updated.id ? updated : doc)),
        );
      } else {
        await loadDocuments();
      }
      setEditDoc(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Gagal menyimpan perubahan dokumen.");
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const response = await fetch(
        `/api/knowledge/${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        throw new Error(await readErrorMessage(response, "Gagal menghapus dokumen."));
      }
      setDocuments((previous) => previous.filter((doc) => doc.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Gagal menghapus dokumen.");
    } finally {
      setDeleting(false);
    }
  };

  const handleRetryIndexing = async (doc: KnowledgeDocument) => {
    if (retryingId) return;
    setActionError(null);
    if (!doc.rawContent) {
      setActionError("Isi dokumen tidak tersedia. Hapus lalu tambahkan ulang dokumen ini.");
      return;
    }
    setRetryingId(doc.id);
    try {
      const response = await fetch(`/api/knowledge/${encodeURIComponent(doc.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: doc.rawContent }),
      });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response, "Gagal memproses ulang dokumen."));
      }
      const data = (await response.json()) as { document?: KnowledgeDocument };
      if (data.document) {
        const updated = data.document;
        setDocuments((previous) =>
          previous.map((item) => (item.id === updated.id ? updated : item)),
        );
      } else {
        await loadDocuments();
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Gagal memproses ulang dokumen.");
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-[24px] font-semibold leading-tight text-ink">Knowledge Base</h1>
          <p className="max-w-2xl text-sm text-ink-secondary">
            Tambah FAQ atau unggah dokumen agar bot menjawab berdasarkan data toko. Setiap
            perubahan langsung memperbarui indeks jawaban.
          </p>
        </div>
        <Button onClick={openAddModal} className="shrink-0 self-start sm:self-auto">
          <Plus size={18} weight="regular" aria-hidden="true" />
          Tambah Pengetahuan
        </Button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-sm text-ink-secondary">
        <span>
          {activeCount} dari {MAX_ACTIVE_DOCUMENTS} dokumen aktif (mode demo)
        </span>
        <span className="text-xs text-ink-muted">Format yang didukung: .txt, .md, .pdf maksimal 2 MB</span>
      </div>

      {actionError ? (
        <ErrorBanner message={actionError} onRetry={() => setActionError(null)} retryLabel="Tutup" />
      ) : null}

      {loading ? (
        <div className="card overflow-hidden" role="status" aria-live="polite">
          <span className="sr-only">Memuat daftar pengetahuan...</span>
          <div className="hidden border-b border-line px-4 py-3 text-xs font-medium text-ink-muted sm:grid sm:grid-cols-[minmax(0,1fr)_120px_80px_150px_190px] sm:gap-4">
            <span>Dokumen</span>
            <span>Status</span>
            <span>Chunks</span>
            <span>Diperbarui</span>
            <span>Aksi</span>
          </div>
          <ul className="divide-y divide-line">
            {[0, 1, 2, 3].map((index) => (
              <li
                key={index}
                className="flex min-h-[76px] flex-col gap-3 px-4 py-4 sm:grid sm:grid-cols-[minmax(0,1fr)_120px_80px_150px_190px] sm:items-center sm:gap-4"
              >
                <div className="space-y-2">
                  <div className="skeleton h-4 w-48" />
                  <div className="skeleton h-3 w-24" />
                </div>
                <div className="skeleton h-5 w-20 rounded-full" />
                <div className="skeleton h-4 w-8" />
                <div className="skeleton h-4 w-28" />
                <div className="skeleton h-10 w-36" />
              </li>
            ))}
          </ul>
        </div>
      ) : error ? (
        <ErrorBanner message={error} onRetry={() => void loadDocuments()} />
      ) : documents.length === 0 ? (
        <EmptyState
          icon={BookOpenText}
          title="Belum ada data pengetahuan"
          description="Belum ada data pengetahuan. Tambahkan FAQ atau unggah dokumen agar bot bisa menjawab pertanyaan pelanggan."
          action={
            <Button onClick={openAddModal}>
              <Plus size={18} weight="regular" aria-hidden="true" />
              Tambah Pengetahuan
            </Button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden border-b border-line px-4 py-3 text-xs font-medium text-ink-muted sm:grid sm:grid-cols-[minmax(0,1fr)_120px_80px_150px_190px] sm:gap-4">
            <span>Dokumen</span>
            <span>Status</span>
            <span>Chunks</span>
            <span>Diperbarui</span>
            <span>Aksi</span>
          </div>
          <ul className="divide-y divide-line">
            {documents.map((doc) => (
              <li
                key={doc.id}
                className="flex min-h-[76px] flex-col gap-3 px-4 py-4 sm:grid sm:grid-cols-[minmax(0,1fr)_120px_80px_150px_190px] sm:items-center sm:gap-4"
              >
                <div className="min-w-0">
                  <p className="flex items-start gap-2 text-sm font-medium text-ink">
                    <span className="mt-0.5">
                      <SourceIcon type={doc.sourceType} />
                    </span>
                    <span className="break-words">{doc.title}</span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">
                      {SOURCE_LABELS[doc.sourceType] ?? doc.sourceType.toUpperCase()}
                    </Badge>
                    <span className="text-xs text-ink-muted">
                      {doc.rawContent ? `${doc.rawContent.length.toLocaleString("id-ID")} karakter` : ""}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge status={doc.status} />
                  {doc.status === "failed" ? (
                    <button
                      type="button"
                      onClick={() => void handleRetryIndexing(doc)}
                      disabled={retryingId === doc.id}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm px-2 text-xs font-medium text-ink-secondary underline-offset-2 hover:underline disabled:opacity-50"
                    >
                      <ArrowClockwise
                        size={14}
                        weight="regular"
                        aria-hidden="true"
                        className={retryingId === doc.id ? "animate-spin" : undefined}
                      />
                      {retryingId === doc.id ? "Memproses..." : "Coba ulang"}
                    </button>
                  ) : null}
                </div>

                <div className="text-sm text-ink tabular-nums">
                  <span className="font-mono-code">{doc.chunkCount}</span>
                  <span className="ml-1 text-xs text-ink-muted sm:hidden">chunks</span>
                </div>

                <div className="text-xs text-ink-secondary tabular-nums">
                  {formatDateTime(doc.updatedAt || doc.createdAt)}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(doc)}
                    aria-label={`Edit ${doc.title}`}
                    className="btn btn-secondary px-3 text-sm"
                  >
                    <PencilSimple size={16} weight="regular" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null);
                      setDeleteTarget(doc);
                    }}
                    aria-label={`Hapus ${doc.title}`}
                    className="btn btn-danger px-3 text-sm"
                  >
                    <Trash size={16} weight="regular" aria-hidden="true" />
                    Hapus
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Modal
        open={addOpen}
        title="Tambah Pengetahuan"
        description="Pilih ketik FAQ langsung atau unggah dokumen teks. Bot akan memakai isi ini sebagai sumber jawaban."
        onClose={closeAddModal}
        maxWidthClassName="max-w-2xl"
        footer={
          <>
            <Button variant="secondary" onClick={closeAddModal} disabled={addSubmitting}>
              Batal
            </Button>
            <Button
              type="submit"
              form="add-knowledge-form"
              disabled={addSubmitting}
              aria-busy={addSubmitting || undefined}
            >
              {addSubmitting ? "Memproses..." : "Tambah Pengetahuan"}
            </Button>
          </>
        }
      >
        <div className="mb-5 flex gap-2 border-b border-line" role="tablist" aria-label="Cara menambah pengetahuan">
          <button
            type="button"
            role="tab"
            id="tab-text"
            aria-selected={addTab === "text"}
            aria-controls="panel-text"
            onClick={() => {
              setAddTab("text");
              setAddError(null);
            }}
            className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors ${
              addTab === "text"
                ? "border-[var(--brand-primary)] text-ink"
                : "border-transparent text-ink-secondary hover:text-ink"
            }`}
          >
            <BookOpenText size={18} weight="regular" aria-hidden="true" />
            Teks / FAQ
          </button>
          <button
            type="button"
            role="tab"
            id="tab-file"
            aria-selected={addTab === "file"}
            aria-controls="panel-file"
            onClick={() => {
              setAddTab("file");
              setAddError(null);
            }}
            className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors ${
              addTab === "file"
                ? "border-[var(--brand-primary)] text-ink"
                : "border-transparent text-ink-secondary hover:text-ink"
            }`}
          >
            <UploadSimple size={18} weight="regular" aria-hidden="true" />
            Unggah File
          </button>
        </div>

        {addError ? (
          <div
            role="alert"
            className="mb-4 rounded-sm border px-3 py-2 text-sm font-medium"
            style={{
              backgroundColor: "var(--status-failed-bg)",
              borderColor: "var(--status-failed-text)",
              color: "var(--status-failed-text)",
            }}
          >
            {addError}
          </div>
        ) : null}

        <form id="add-knowledge-form" onSubmit={handleAddSubmit} noValidate>
          {addTab === "text" ? (
            <div id="panel-text" role="tabpanel" aria-labelledby="tab-text" className="space-y-4">
              <div>
                <label htmlFor="add-faq-title" className="label">
                  Judul
                </label>
                <input
                  id="add-faq-title"
                  type="text"
                  value={addTitle}
                  onChange={(event) => setAddTitle(event.target.value)}
                  maxLength={160}
                  placeholder="Contoh: Promo Akhir Pekan"
                  className="input"
                  disabled={addSubmitting}
                />
              </div>
              <div>
                <label htmlFor="add-faq-content" className="label">
                  Isi FAQ atau informasi
                </label>
                <textarea
                  id="add-faq-content"
                  value={addContent}
                  onChange={(event) => setAddContent(event.target.value)}
                  rows={7}
                  placeholder="Tulis informasi lengkap yang ingin dijawab bot, misalnya detail promo, syarat, dan masa berlaku."
                  className="input min-h-[170px] resize-y"
                  disabled={addSubmitting}
                />
                <p className="hint mt-1">
                  Semakin jelas dan spesifik isinya, semakin akurat jawaban bot.
                </p>
              </div>
            </div>
          ) : (
            <div id="panel-file" role="tabpanel" aria-labelledby="tab-file" className="space-y-4">
              <div>
                <label htmlFor="add-file-title" className="label">
                  Judul dokumen (opsional)
                </label>
                <input
                  id="add-file-title"
                  type="text"
                  value={addTitle}
                  onChange={(event) => setAddTitle(event.target.value)}
                  maxLength={160}
                  placeholder="Kosongkan untuk memakai nama file"
                  className="input"
                  disabled={addSubmitting}
                />
              </div>
              <div>
                <label htmlFor="add-file-input" className="label">
                  Pilih file (.txt, .md, .pdf, maksimal 2 MB)
                </label>
                <input
                  ref={fileInputRef}
                  id="add-file-input"
                  type="file"
                  accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf"
                  onChange={(event) => {
                    const selected = event.target.files?.[0] ?? null;
                    setAddFile(selected);
                    setAddError(null);
                  }}
                  className="input block cursor-pointer py-2 file:mr-3 file:cursor-pointer file:rounded-sm file:border-0 file:bg-subtle file:px-3 file:py-2 file:text-sm file:font-medium file:text-ink"
                  disabled={addSubmitting}
                />
                {addFile ? (
                  <p className="hint mt-2">
                    File terpilih: {addFile.name} ({formatFileSize(addFile.size)})
                  </p>
                ) : (
                  <p className="hint mt-2">
                    File akan diekstrak, dipecah menjadi potongan teks, lalu diindeks ke Knowledge Base.
                  </p>
                )}
              </div>
            </div>
          )}
        </form>
      </Modal>

      <Modal
        open={Boolean(editDoc)}
        title="Edit Pengetahuan"
        description="Perubahan isi akan memproses ulang indeks jawaban untuk dokumen ini."
        onClose={closeEditModal}
        maxWidthClassName="max-w-2xl"
        footer={
          <>
            <Button variant="secondary" onClick={closeEditModal} disabled={editSubmitting}>
              Batal
            </Button>
            <Button
              type="submit"
              form="edit-knowledge-form"
              disabled={editSubmitting}
              aria-busy={editSubmitting || undefined}
            >
              {editSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </>
        }
      >
        {editError ? (
          <div
            role="alert"
            className="mb-4 rounded-sm border px-3 py-2 text-sm font-medium"
            style={{
              backgroundColor: "var(--status-failed-bg)",
              borderColor: "var(--status-failed-text)",
              color: "var(--status-failed-text)",
            }}
          >
            {editError}
          </div>
        ) : null}
        <form id="edit-knowledge-form" onSubmit={handleEditSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="edit-doc-title" className="label">
              Judul
            </label>
            <input
              id="edit-doc-title"
              type="text"
              value={editTitle}
              onChange={(event) => setEditTitle(event.target.value)}
              maxLength={160}
              className="input"
              disabled={editSubmitting}
            />
          </div>
          <div>
            <label htmlFor="edit-doc-content" className="label">
              Isi dokumen
            </label>
            <textarea
              id="edit-doc-content"
              value={editContent}
              onChange={(event) => setEditContent(event.target.value)}
              rows={8}
              className="input min-h-[190px] resize-y"
              disabled={editSubmitting}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus dokumen pengetahuan?"
        description={
          deleteTarget
            ? `Dokumen "${deleteTarget.title}" beserta seluruh potongan teksnya akan dihapus permanen dan tidak lagi dipakai bot untuk menjawab.`
            : ""
        }
        confirmLabel="Hapus Dokumen"
        cancelLabel="Batal"
        loadingLabel="Menghapus..."
        confirmVariant="danger"
        loading={deleting}
        error={deleteError}
        onConfirm={() => void handleDelete()}
        onCancel={() => {
          if (!deleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
      />
    </div>
  );
}

export default KnowledgeManager;
