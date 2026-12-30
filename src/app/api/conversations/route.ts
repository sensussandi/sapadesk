import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { conversations, messages } from "@/db/schema";
import { DEMO_BOT_ID } from "@/db/seed-data";
import { feedbackQuerySchema } from "@/lib/validation";
import { errorResponse, jsonResponse, routeErrorResponse } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export type ConversationSummary = {
  id: string;
  botId: string;
  visitorSessionId: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  messageCount: number;
  positiveCount: number;
  negativeCount: number;
  feedback: "up" | "down" | "mixed" | null;
};

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const botId = url.searchParams.get("botId")?.trim() || DEMO_BOT_ID;
    const feedbackParam = url.searchParams.get("feedback")?.trim();

    let feedbackFilter: "up" | "down" | null = null;
    if (feedbackParam && feedbackParam !== "all") {
      const parsed = feedbackQuerySchema.safeParse(feedbackParam);
      if (!parsed.success) {
        return errorResponse("Filter feedback harus bernilai up atau down.", 400);
      }
      feedbackFilter = parsed.data;
    }

    const conversationRows = await db
      .select()
      .from(conversations)
      .where(eq(conversations.botId, botId))
      .orderBy(desc(conversations.updatedAt));

    if (!conversationRows || conversationRows.length === 0) {
      return jsonResponse({ conversations: [] });
    }

    const conversationIds = conversationRows.map((row) => row.id);
    const messageRows = await db
      .select({
        conversationId: messages.conversationId,
        feedback: messages.feedback,
      })
      .from(messages)
      .where(inArray(messages.conversationId, conversationIds));

    const stats = new Map<string, { total: number; positive: number; negative: number }>();
    for (const row of messageRows ?? []) {
      const current = stats.get(row.conversationId) ?? { total: 0, positive: 0, negative: 0 };
      current.total += 1;
      if (row.feedback === "up") current.positive += 1;
      if (row.feedback === "down") current.negative += 1;
      stats.set(row.conversationId, current);
    }

    let summaries: ConversationSummary[] = conversationRows.map((row) => {
      const stat = stats.get(row.id) ?? { total: 0, positive: 0, negative: 0 };
      let feedback: ConversationSummary["feedback"] = null;
      if (stat.positive > 0 && stat.negative > 0) feedback = "mixed";
      else if (stat.positive > 0) feedback = "up";
      else if (stat.negative > 0) feedback = "down";

      return {
        id: row.id,
        botId: row.botId,
        visitorSessionId: row.visitorSessionId,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        messageCount: stat.total,
        positiveCount: stat.positive,
        negativeCount: stat.negative,
        feedback,
      };
    });

    if (feedbackFilter) {
      summaries = summaries.filter(
        (item) =>
          (feedbackFilter === "up" && item.positiveCount > 0) ||
          (feedbackFilter === "down" && item.negativeCount > 0),
      );
    }

    return jsonResponse({ conversations: summaries });
  } catch (error) {
    return routeErrorResponse(error, "Gagal memuat daftar percakapan.");
  }
}
