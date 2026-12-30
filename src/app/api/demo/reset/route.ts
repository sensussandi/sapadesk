import { eq } from "drizzle-orm";
import { db } from "@/db";
import { conversations } from "@/db/schema";
import { DEMO_BOT_ID } from "@/db/seed-data";
import { seedDemoBot } from "@/db/seed";
import { generateEmbedding } from "@/lib/rag";
import { jsonResponse, routeErrorResponse } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_request: Request): Promise<Response> {
  try {
    await db.delete(conversations).where(eq(conversations.botId, DEMO_BOT_ID));
    const result = await seedDemoBot(generateEmbedding);
    return jsonResponse({
      ok: true,
      message: "Data demo berhasil dikembalikan ke kondisi awal Kopi Senja Roastery.",
      ...(result ?? {}),
    });
  } catch (error) {
    return routeErrorResponse(error, "Gagal mereset data demo. Coba lagi beberapa saat.");
  }
}
