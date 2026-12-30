import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { bots, conversations, messages } from "@/db/schema";
import { DEMO_BOT_ID } from "@/db/seed-data";
import {
  HONEST_FALLBACK_MESSAGE,
  buildRagSystemPrompt,
  generateEmbedding,
  searchRelevantChunks,
} from "@/lib/rag";
import { checkRateLimit } from "@/lib/rate-limit";
import { chatRequestSchema } from "@/lib/validation";
import {
  errorResponse,
  getClientIp,
  jsonResponse,
  routeErrorResponse,
  zodErrorMessage,
} from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse("Body permintaan harus berupa JSON yang valid.", 400);
  }

  const parsed = chatRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return errorResponse(zodErrorMessage(parsed.error), 400);
  }

  const body = parsed.data;
  const botId = body.botId?.trim() || DEMO_BOT_ID;
  const ip = getClientIp(request);

  const rateLimit = await checkRateLimit(`chat:${ip}:${botId}`, 15, 10 * 60 * 1000);
  if (!rateLimit.allowed) {
    return errorResponse(
      "Batas pesan demo tercapai. Coba lagi dalam beberapa menit.",
      429,
      { retryAfterSeconds: rateLimit.retryAfterSeconds },
      { "Retry-After": String(rateLimit.retryAfterSeconds) },
    );
  }

  const rawHistory = body.messages?.length
    ? body.messages.map((item) => ({ role: item.role, content: item.content }))
    : body.message
      ? [{ role: "user" as const, content: body.message }]
      : [];
  const lastUserMessage = [...rawHistory].reverse().find((item) => item.role === "user");
  if (!lastUserMessage) {
    return errorResponse("Pesan pengguna wajib diisi.", 400);
  }
  const userMessage = lastUserMessage.content.trim();

  // Pastikan riwayat yang dikirim ke model diakhiri oleh pesan pengguna terakhir.
  const lastUserIndex = rawHistory.map((item) => item.role).lastIndexOf("user");
  const history = rawHistory.slice(0, lastUserIndex + 1).slice(-12);

  try {
    const [bot] = await db.select().from(bots).where(eq(bots.id, botId)).limit(1);
    if (!bot) {
      return errorResponse("Bot tidak ditemukan.", 404);
    }

    let conversationId: string | null =
      typeof body.conversationId === "string" && body.conversationId.length > 0
        ? body.conversationId
        : null;

    if (conversationId) {
      const [existing] = await db
        .select({ id: conversations.id })
        .from(conversations)
        .where(and(eq(conversations.id, conversationId), eq(conversations.botId, botId)))
        .limit(1);
      if (!existing) conversationId = null;
    }

    if (!conversationId) {
      const visitorSessionId = body.visitorSessionId?.trim() || `visitor-${randomUUID()}`;
      const [created] = await db
        .insert(conversations)
        .values({ botId, visitorSessionId })
        .returning({ id: conversations.id });
      conversationId = created.id;
    }

    await db.insert(messages).values({
      conversationId,
      role: "user",
      content: userMessage,
      sources: [],
    });

    const queryEmbedding = await generateEmbedding(userMessage);
    const chunks = await searchRelevantChunks(botId, queryEmbedding, 5, 0.65);

    if (chunks.length === 0) {
      const messageId = randomUUID();
      await db.insert(messages).values({
        id: messageId,
        conversationId,
        role: "assistant",
        content: HONEST_FALLBACK_MESSAGE,
        sources: [],
      });
      await db
        .update(conversations)
        .set({ updatedAt: new Date() })
        .where(eq(conversations.id, conversationId));

      const headers = {
        "X-Conversation-Id": conversationId,
        "X-Message-Id": messageId,
        "X-Sources": encodeURIComponent(JSON.stringify([])),
      };

      return jsonResponse(
        {
          content: HONEST_FALLBACK_MESSAGE,
          message: HONEST_FALLBACK_MESSAGE,
          reply: HONEST_FALLBACK_MESSAGE,
          sources: [],
          conversationId,
          messageId,
        },
        200,
        headers,
      );
    }

    const sourceMap = new Map<string, { documentId: string; title: string }>();
    for (const chunk of chunks) {
      if (!sourceMap.has(chunk.documentId)) {
        sourceMap.set(chunk.documentId, {
          documentId: chunk.documentId,
          title: chunk.title,
        });
      }
    }
    const sources = Array.from(sourceMap.values());

    const system = buildRagSystemPrompt({
      botName: bot.name,
      tone: bot.tone,
      chunks: chunks.map((chunk) => ({ title: chunk.title, content: chunk.content })),
    });

    const messageId = randomUUID();
    const { streamText } = await import("ai");
    const { getChatModel } = await import("@/lib/rag");

    const result = streamText({
      model: getChatModel(),
      system,
      messages: history,
      maxTokens: 512,
      temperature: 0.2,
      onFinish: async ({ text }) => {
        try {
          await db.insert(messages).values({
            id: messageId,
            conversationId,
            role: "assistant",
            content: text.trim() || HONEST_FALLBACK_MESSAGE,
            sources,
          });
          await db
            .update(conversations)
            .set({ updatedAt: new Date() })
            .where(eq(conversations.id, conversationId));
        } catch (persistError) {
          console.error(
            "Gagal menyimpan jawaban asisten:",
            persistError instanceof Error ? persistError.message : persistError,
          );
        }
      },
    });

    return result.toTextStreamResponse({
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Conversation-Id": conversationId,
        "X-Message-Id": messageId,
        "X-Sources": encodeURIComponent(JSON.stringify(sources)),
      },
    });
  } catch (error) {
    return routeErrorResponse(
      error,
      "Gagal memproses pertanyaan. Silakan coba beberapa saat lagi.",
    );
  }
}
