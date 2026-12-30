import type { ZodError } from "zod";

export function jsonResponse(
  data: unknown,
  status: number = 200,
  headers?: HeadersInit,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...(headers ?? {}),
    },
  });
}

export function errorResponse(
  message: string,
  status: number,
  extra?: Record<string, unknown>,
  headers?: HeadersInit,
): Response {
  return jsonResponse({ error: message, message, ...(extra ?? {}) }, status, headers);
}

export function zodErrorMessage(error: ZodError): string {
  return error.issues[0]?.message ?? "Input tidak valid.";
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp && realIp.trim()) return realIp.trim();
  return "127.0.0.1";
}

export function routeErrorResponse(error: unknown, fallbackMessage: string): Response {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("belum diatur")) {
    return errorResponse(message, 503, { code: "SERVICE_NOT_CONFIGURED" });
  }
  return errorResponse(fallbackMessage, 500);
}
