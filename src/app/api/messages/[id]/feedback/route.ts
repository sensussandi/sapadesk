import { eq } from "drizzle-orm";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { feedbackSchema } from "@/lib/validation";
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

    const parsed = feedbackSchema.safeParse(rawBody);
    if (!parsed.success) {
      return errorResponse(zodErrorMessage(parsed.error), 400, { code: "INVALID_FEEDBACK" });
    }

    const [updated] = await db
      .update(messages)
      .set({ feedback: parsed.data.feedback })
      .where(eq(messages.id, id))
      .returning();

    if (!updated) {
      return errorResponse("Pesan tidak ditemukan.", 404);
    }

    return jsonResponse({
      ok: true,
      message: updated,
      id,
      feedback: updated.feedback,
    });
  } catch (error) {
    return routeErrorResponse(error, "Gagal menyimpan feedback.");
  }
}
