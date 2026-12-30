import { eq } from "drizzle-orm";
import { db } from "@/db";
import { documentChunks, documents } from "@/db/schema";
import { chunkText } from "@/lib/chunking";
import { ExtractionError } from "@/lib/extract";
import { generateEmbedding } from "@/lib/rag";
import { knowledgeUpdateSchema } from "@/lib/validation";
import {
  errorResponse,
  jsonResponse,
  routeErrorResponse,
  zodErrorMessage,
} from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  try {
    const { id } = await context.params;
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return errorResponse("Body permintaan harus berupa JSON yang valid.", 400);
    }

    const parsed = knowledgeUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return errorResponse(zodErrorMessage(parsed.error), 400);
    }

    const [existing] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1);

    if (!existing) {
      return errorResponse("Dokumen pengetahuan tidak ditemukan.", 404);
    }

    const nextTitle = parsed.data.title ?? existing.title;
    const hasContentUpdate = parsed.data.content !== undefined;

    if (!hasContentUpdate) {
      const updatedAt = new Date();
      const [updated] = await db
        .update(documents)
        .set({ title: nextTitle, updatedAt })
        .where(eq(documents.id, id))
        .returning();
      return jsonResponse({ document: updated ?? { ...existing, title: nextTitle, updatedAt } });
    }

    const nextContent = parsed.data.content as string;
    const indexingTime = new Date();
    await db
      .update(documents)
      .set({
        title: nextTitle,
        rawContent: nextContent,
        status: "indexing",
        chunkCount: 0,
        updatedAt: indexingTime,
      })
      .where(eq(documents.id, id));

    try {
      const chunks = chunkText(nextContent);
      if (chunks.length === 0) {
        throw new ExtractionError("EMPTY_CONTENT", "Dokumen tidak memiliki teks yang bisa diindeks.");
      }

      await db.delete(documentChunks).where(eq(documentChunks.documentId, id));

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
          documentId: id,
          botId: existing.botId,
          content: chunks[index],
          embedding,
          chunkIndex: index,
        });
      }

      await db.insert(documentChunks).values(rows);
      const updatedAt = new Date();
      const [updated] = await db
        .update(documents)
        .set({
          status: "ready",
          chunkCount: rows.length,
          updatedAt,
        })
        .where(eq(documents.id, id))
        .returning();

      const document = updated ?? {
        ...existing,
        title: nextTitle,
        rawContent: nextContent,
        status: "ready" as const,
        chunkCount: rows.length,
        updatedAt,
      };

      return jsonResponse({
        document,
        id,
        status: document.status,
        chunkCount: document.chunkCount,
      });
    } catch (error) {
      try {
        await db
          .update(documents)
          .set({ status: "failed", updatedAt: new Date() })
          .where(eq(documents.id, id));
      } catch {
        // Abaikan kegagalan update status.
      }

      if (error instanceof ExtractionError) {
        return errorResponse(error.message, 400, { code: error.code });
      }

      return errorResponse(
        "Gagal memproses ulang dokumen. Status dokumen ditandai gagal dan bisa dicoba ulang.",
        500,
        { code: "INGESTION_FAILED", documentId: id, status: "failed" },
      );
    }
  } catch (error) {
    return routeErrorResponse(error, "Gagal memperbarui dokumen pengetahuan.");
  }
}

export async function DELETE(_request: Request, context: RouteContext): Promise<Response> {
  try {
    const { id } = await context.params;
    const deleted = await db
      .delete(documents)
      .where(eq(documents.id, id))
      .returning({ id: documents.id });

    if (!deleted || deleted.length === 0) {
      return errorResponse("Dokumen pengetahuan tidak ditemukan.", 404);
    }

    return jsonResponse({ ok: true, id });
  } catch (error) {
    return routeErrorResponse(error, "Gagal menghapus dokumen pengetahuan.");
  }
}
