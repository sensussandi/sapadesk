import { and, count, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { bots, documentChunks, documents, type DocumentSourceType } from "@/db/schema";
import { DEMO_BOT_ID } from "@/db/seed-data";
import { chunkText } from "@/lib/chunking";
import { ExtractionError, MAX_FILE_BYTES, extractDocumentText } from "@/lib/extract";
import { generateEmbedding } from "@/lib/rag";
import { knowledgeCreateSchema } from "@/lib/validation";
import {
  errorResponse,
  jsonResponse,
  routeErrorResponse,
  zodErrorMessage,
} from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ACTIVE_DOCUMENTS = 10;

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const botId = url.searchParams.get("botId")?.trim() || DEMO_BOT_ID;
    const rows = await db
      .select()
      .from(documents)
      .where(eq(documents.botId, botId))
      .orderBy(desc(documents.createdAt));
    return jsonResponse({ documents: rows });
  } catch (error) {
    return routeErrorResponse(error, "Gagal memuat daftar pengetahuan.");
  }
}

type IngestInput = {
  botId: string;
  title: string;
  content: string;
  sourceType: DocumentSourceType;
};

async function ingestDocument(input: IngestInput): Promise<Response> {
  const { botId, title, content, sourceType } = input;

  const [bot] = await db
    .select({ id: bots.id, isDemo: bots.isDemo })
    .from(bots)
    .where(eq(bots.id, botId))
    .limit(1);

  if (!bot) {
    return errorResponse("Bot tidak ditemukan.", 404);
  }

  if (bot.isDemo) {
    const countRows = await db
      .select({ value: count() })
      .from(documents)
      .where(and(eq(documents.botId, botId), ne(documents.status, "failed")));
    const firstRow = countRows[0] as Record<string, unknown> | undefined;
    const activeCount = Number(firstRow?.value ?? firstRow?.count ?? 0);
    if (activeCount >= MAX_ACTIVE_DOCUMENTS) {
      return errorResponse(
        "Batas maksimal 10 dokumen aktif untuk mode demo tercapai. Hapus salah satu dokumen terlebih dahulu.",
        400,
        { code: "DOCUMENT_LIMIT_REACHED" },
      );
    }
  }

  const [inserted] = await db
    .insert(documents)
    .values({
      botId,
      title,
      sourceType,
      rawContent: content,
      status: "indexing",
      chunkCount: 0,
    })
    .returning({ id: documents.id });

  try {
    const chunks = chunkText(content);
    if (chunks.length === 0) {
      throw new ExtractionError("EMPTY_CONTENT", "Dokumen tidak memiliki teks yang bisa diindeks.");
    }

    const now = new Date();
    const rows: Array<{
      documentId: string;
      botId: string;
      content: string;
      embedding: number[];
      chunkIndex: number;
    }> = [];

    for (let index = 0; index < chunks.length; index += 1) {
      const embedding = await generateEmbedding(chunks[index]);
      rows.push({
        documentId: inserted.id,
        botId,
        content: chunks[index],
        embedding,
        chunkIndex: index,
      });
    }

    await db.insert(documentChunks).values(rows);
    await db
      .update(documents)
      .set({
        status: "ready",
        chunkCount: rows.length,
        updatedAt: now,
      })
      .where(eq(documents.id, inserted.id));

    const document = {
      id: inserted.id,
      botId,
      title,
      sourceType,
      rawContent: content,
      status: "ready" as const,
      chunkCount: rows.length,
      createdAt: now,
      updatedAt: now,
    };

    return jsonResponse(
      {
        document,
        id: document.id,
        status: document.status,
        chunkCount: document.chunkCount,
      },
      201,
    );
  } catch (error) {
    try {
      await db
        .update(documents)
        .set({ status: "failed", updatedAt: new Date() })
        .where(eq(documents.id, inserted.id));
    } catch {
      // Abaikan kegagalan update status agar respons error tetap terkirim.
    }

    if (error instanceof ExtractionError) {
      return errorResponse(error.message, 400, { code: error.code });
    }

    const message = error instanceof Error ? error.message : "";
    if (message.includes("belum diatur")) {
      return errorResponse(message, 503, {
        code: "SERVICE_NOT_CONFIGURED",
        documentId: inserted.id,
        status: "failed",
      });
    }

    return errorResponse(
      "Gagal memproses dokumen. Status dokumen ditandai gagal dan bisa dicoba ulang.",
      500,
      { code: "INGESTION_FAILED", documentId: inserted.id, status: "failed" },
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";

    if (contentType.includes("multipart/form-data")) {
      let form: FormData;
      try {
        form = await request.formData();
      } catch {
        return errorResponse("Data formulir unggahan tidak valid.", 400);
      }

      const botIdField = form.get("botId");
      const botId =
        typeof botIdField === "string" && botIdField.trim()
          ? botIdField.trim()
          : DEMO_BOT_ID;

      const fileField = form.get("file");
      if (
        !fileField ||
        typeof fileField === "string" ||
        typeof (fileField as File).arrayBuffer !== "function"
      ) {
        return errorResponse("File wajib diunggah.", 400, { code: "FILE_REQUIRED" });
      }

      const file = fileField as File;
      if (file.size > MAX_FILE_BYTES) {
        return errorResponse(
          "Ukuran file melebihi batas maksimal 2 MB. Perkecil file lalu unggah kembali.",
          400,
          { code: "FILE_TOO_LARGE" },
        );
      }

      let extracted: { sourceType: "txt" | "md" | "pdf"; content: string };
      try {
        const buffer = Buffer.from(await file.arrayBuffer());
        extracted = await extractDocumentText({
          name: file.name,
          size: file.size,
          buffer,
        });
      } catch (error) {
        if (error instanceof ExtractionError) {
          return errorResponse(error.message, 400, { code: error.code });
        }
        return errorResponse(
          "Gagal membaca file. Pastikan file tidak rusak dan berformat .txt, .md, atau .pdf.",
          400,
          { code: "EXTRACTION_FAILED" },
        );
      }

      const titleField = form.get("title");
      const fallbackTitle =
        file.name
          .replace(/\.[^.]+$/, "")
          .replace(/[_-]+/g, " ")
          .trim() || "Dokumen tanpa judul";
      const title =
        typeof titleField === "string" && titleField.trim()
          ? titleField.trim()
          : fallbackTitle;

      const parsed = knowledgeCreateSchema.safeParse({
        botId,
        title,
        content: extracted.content,
      });
      if (!parsed.success) {
        return errorResponse(zodErrorMessage(parsed.error), 400);
      }

      return ingestDocument({
        botId: parsed.data.botId ?? DEMO_BOT_ID,
        title: parsed.data.title,
        content: parsed.data.content,
        sourceType: extracted.sourceType,
      });
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return errorResponse("Body permintaan harus berupa JSON yang valid.", 400);
    }

    const parsed = knowledgeCreateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return errorResponse(zodErrorMessage(parsed.error), 400);
    }

    return ingestDocument({
      botId: parsed.data.botId?.trim() || DEMO_BOT_ID,
      title: parsed.data.title,
      content: parsed.data.content,
      sourceType: "faq",
    });
  } catch (error) {
    return routeErrorResponse(error, "Gagal menambahkan pengetahuan.");
  }
}
