import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { conversations, messages } from "@/db/schema";
import { errorResponse, jsonResponse, routeErrorResponse } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  try {
    const { id } = await context.params;
    const [conversation] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, id))
      .limit(1);

    if (!conversation) {
      return errorResponse("Percakapan tidak ditemukan.", 404);
    }

    const messageRows = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(asc(messages.createdAt));

    return jsonResponse({
      conversation: { ...conversation, messages: messageRows ?? [] },
      messages: messageRows ?? [],
    });
  } catch (error) {
    return routeErrorResponse(error, "Gagal memuat detail percakapan.");
  }
}
