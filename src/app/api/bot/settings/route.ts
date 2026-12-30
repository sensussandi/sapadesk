import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bots } from "@/db/schema";
import { DEMO_BOT_ID } from "@/db/seed-data";
import { botSettingsPatchSchema } from "@/lib/validation";
import {
  errorResponse,
  jsonResponse,
  routeErrorResponse,
  zodErrorMessage,
} from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function resolveBotId(request: Request): string {
  try {
    const fromQuery = new URL(request.url).searchParams.get("botId")?.trim();
    if (fromQuery) return fromQuery;
  } catch {
    // URL relatif pada pengujian dapat gagal diparse; abaikan dan pakai default.
  }
  return DEMO_BOT_ID;
}

export async function GET(request: Request): Promise<Response> {
  try {
    const botId = resolveBotId(request);
    const [bot] = await db.select().from(bots).where(eq(bots.id, botId)).limit(1);
    if (!bot) {
      return errorResponse("Bot tidak ditemukan.", 404);
    }
    return jsonResponse({ bot });
  } catch (error) {
    return routeErrorResponse(error, "Gagal memuat pengaturan bot.");
  }
}

export async function PATCH(request: Request): Promise<Response> {
  try {
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return errorResponse("Body permintaan harus berupa JSON yang valid.", 400);
    }

    const parsed = botSettingsPatchSchema.safeParse(rawBody);
    if (!parsed.success) {
      return errorResponse(zodErrorMessage(parsed.error), 400);
    }

    const body = parsed.data;
    const botId = body.botId?.trim() || resolveBotId(request);
    const updates: Record<string, unknown> = {};

    if (body.name !== undefined) updates.name = body.name;
    if (body.welcomeMessage !== undefined) updates.welcomeMessage = body.welcomeMessage;
    if (body.tone !== undefined) updates.tone = body.tone;
    if (body.accentColor !== undefined) updates.accentColor = body.accentColor;
    if (body.quickPrompts !== undefined) updates.quickPrompts = body.quickPrompts;

    if (Object.keys(updates).length === 0) {
      return errorResponse("Tidak ada perubahan yang dikirim.", 400);
    }

    const [updated] = await db
      .update(bots)
      .set(updates)
      .where(eq(bots.id, botId))
      .returning();

    if (!updated) {
      return errorResponse("Bot tidak ditemukan.", 404);
    }

    return jsonResponse({ bot: updated });
  } catch (error) {
    return routeErrorResponse(error, "Gagal menyimpan pengaturan bot.");
  }
}
