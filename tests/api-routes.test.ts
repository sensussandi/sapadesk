import { describe, it, expect, beforeEach, vi } from "vitest";
import { DEMO_BOT_ID, DEMO_BOT_CONFIG } from "@/db/seed-data";

const { mockDb, mockSeedDemoBot } = vi.hoisted(() => ({
  mockDb: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  mockSeedDemoBot: vi.fn(),
}));

vi.mock("@/db", () => ({ db: mockDb }));
vi.mock("@/db/seed", () => ({ seedDemoBot: mockSeedDemoBot }));
vi.mock("@/lib/rate-limit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/rate-limit")>();
  return { ...actual, checkRateLimit: vi.fn() };
});
vi.mock("@/lib/rag", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/rag")>();
  return {
    ...actual,
    generateEmbedding: vi.fn(),
    searchRelevantChunks: vi.fn(),
    buildRagSystemPrompt: vi.fn(() => "SYSTEM_PROMPT"),
    getChatModel: vi.fn(() => ({}) as never),
  };
});

import { POST as chatPOST } from "@/app/api/chat/route";
import { GET as knowledgeGET, POST as knowledgePOST } from "@/app/api/knowledge/route";
import {
  PATCH as knowledgePatch,
  DELETE as knowledgeDelete,
} from "@/app/api/knowledge/[id]/route";
import { PATCH as feedbackPATCH } from "@/app/api/messages/[id]/feedback/route";
import { POST as resetPOST } from "@/app/api/demo/reset/route";
import { HONEST_FALLBACK_MESSAGE } from "@/lib/rag";
import * as ragModule from "@/lib/rag";
import * as rateLimitModule from "@/lib/rate-limit";

function chain(result: unknown) {
  const target = function mockChainTarget() {} as unknown as Record<PropertyKey, unknown>;
  const proxy: Record<PropertyKey, unknown> = new Proxy(target, {
    get(_target, prop) {
      if (prop === "then") {
        return (resolve: (value: unknown) => void, reject?: (reason: unknown) => void) =>
          Promise.resolve(result).then(resolve, reject);
      }
      if (prop === "catch") {
        return (reject: (reason: unknown) => void) => Promise.resolve(result).catch(reject);
      }
      if (prop === "finally") {
        return (onFinally: () => void) => Promise.resolve(result).finally(onFinally);
      }
      if (prop === "toString") return () => "[db-chain]";
      return () => proxy;
    },
  });
  return proxy;
}

function queueSelect(...results: unknown[]) {
  for (const result of results) {
    mockDb.select.mockReturnValueOnce(chain(result));
  }
}

function queueInsert(...results: unknown[]) {
  for (const result of results) {
    mockDb.insert.mockReturnValueOnce(chain(result));
  }
}

function queueUpdate(...results: unknown[]) {
  for (const result of results) {
    mockDb.update.mockReturnValueOnce(chain(result));
  }
}

const demoBot = {
  id: DEMO_BOT_ID,
  name: DEMO_BOT_CONFIG.name,
  welcomeMessage: DEMO_BOT_CONFIG.welcomeMessage,
  tone: DEMO_BOT_CONFIG.tone,
  accentColor: DEMO_BOT_CONFIG.accentColor,
  quickPrompts: DEMO_BOT_CONFIG.quickPrompts,
  isDemo: true,
  createdAt: new Date(),
};

const mockedCheckRateLimit = vi.mocked(rateLimitModule.checkRateLimit);
const mockedGenerateEmbedding = vi.mocked(ragModule.generateEmbedding);
const mockedSearchChunks = vi.mocked(ragModule.searchRelevantChunks);
const mockedBuildPrompt = vi.mocked(ragModule.buildRagSystemPrompt);

beforeEach(() => {
  vi.clearAllMocks();
  mockDb.select.mockReset();
  mockDb.insert.mockReset();
  mockDb.update.mockReset();
  mockDb.delete.mockReset();
  mockSeedDemoBot.mockReset();
  mockedCheckRateLimit.mockReset();
  mockedGenerateEmbedding.mockReset();
  mockedSearchChunks.mockReset();
  mockedBuildPrompt.mockReset();
  mockedBuildPrompt.mockReturnValue("SYSTEM_PROMPT");
  mockedCheckRateLimit.mockResolvedValue({
    allowed: true,
    remaining: 14,
    retryAfterSeconds: 0,
  });
});

describe("POST /api/chat", () => {
  it("returns 429 with Retry-After when the rate limiter denies the request", async () => {
    mockedCheckRateLimit.mockResolvedValueOnce({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 120,
    });

    const request = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.9" },
      body: JSON.stringify({
        botId: DEMO_BOT_ID,
        visitorSessionId: "session-1",
        messages: [{ role: "user", content: "Kopi apa yang di bawah 35 ribu?" }],
      }),
    });

    const response = await chatPOST(request);
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("120");
    const body = (await response.json()) as { error: string; retryAfterSeconds: number };
    expect(body.error).toMatch(/Batas pesan demo tercapai/i);
    expect(body.retryAfterSeconds).toBe(120);
    expect(mockDb.select).not.toHaveBeenCalled();
  });

  it("rejects messages longer than 500 characters with 400", async () => {
    const request = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        botId: DEMO_BOT_ID,
        messages: [{ role: "user", content: "x".repeat(501) }],
      }),
    });
    const response = await chatPOST(request);
    expect(response.status).toBe(400);
    expect(mockedCheckRateLimit).not.toHaveBeenCalled();
  });

  it("returns the honest fallback with empty sources when zero chunks are relevant", async () => {
    queueSelect([demoBot]);
    queueInsert([{ id: "conv-1" }], [], []);
    queueUpdate([]);
    mockedGenerateEmbedding.mockResolvedValueOnce(new Array(768).fill(0.1));
    mockedSearchChunks.mockResolvedValueOnce([]);

    const request = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.10" },
      body: JSON.stringify({
        botId: DEMO_BOT_ID,
        visitorSessionId: "session-2",
        messages: [{ role: "user", content: "Apakah ada promo akhir pekan?" }],
      }),
    });

    const response = await chatPOST(request);
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      content: string;
      message: string;
      sources: unknown[];
      conversationId: string;
      messageId: string;
    };
    expect(body.content).toBe(HONEST_FALLBACK_MESSAGE);
    expect(body.message).toBe(HONEST_FALLBACK_MESSAGE);
    expect(body.sources).toEqual([]);
    expect(body.conversationId).toBe("conv-1");
    expect(body.messageId).toBeTruthy();
    expect(response.headers.get("X-Conversation-Id")).toBe("conv-1");
    expect(decodeURIComponent(response.headers.get("X-Sources") ?? "")).toBe("[]");
    expect(mockedBuildPrompt).not.toHaveBeenCalled();
  });
});

describe("POST /api/knowledge", () => {
  it("returns 400 for files larger than 2 MB and never inserts a document row", async () => {
    const form = new FormData();
    form.append(
      "file",
      new File([new Uint8Array(2 * 1024 * 1024 + 5)], "besar.txt", { type: "text/plain" }),
    );
    const request = new Request("http://localhost/api/knowledge", {
      method: "POST",
      body: form,
    });

    const response = await knowledgePOST(request);
    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: string; code: string };
    expect(body.code).toBe("FILE_TOO_LARGE");
    expect(body.error).toMatch(/2 MB/i);
    expect(mockDb.insert).not.toHaveBeenCalled();
  });

  it("returns 400 for empty files and corrupted PDFs without inserting rows", async () => {
    const emptyForm = new FormData();
    emptyForm.append("file", new File(["   \n  "], "kosong.txt", { type: "text/plain" }));
    const emptyResponse = await knowledgePOST(
      new Request("http://localhost/api/knowledge", { method: "POST", body: emptyForm }),
    );
    expect(emptyResponse.status).toBe(400);
    expect(((await emptyResponse.json()) as { code: string }).code).toBe("EMPTY_CONTENT");

    const corruptForm = new FormData();
    corruptForm.append("file", new File(["bukan pdf"], "rusak.pdf", { type: "application/pdf" }));
    const corruptResponse = await knowledgePOST(
      new Request("http://localhost/api/knowledge", { method: "POST", body: corruptForm }),
    );
    expect(corruptResponse.status).toBe(400);
    expect(((await corruptResponse.json()) as { code: string }).code).toBe("EXTRACTION_FAILED");
    expect(mockDb.insert).not.toHaveBeenCalled();
  });

  it("returns 400 when the demo bot already has 10 active documents", async () => {
    queueSelect([{ id: DEMO_BOT_ID, isDemo: true }], [{ value: 10 }]);

    const request = new Request("http://localhost/api/knowledge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        botId: DEMO_BOT_ID,
        title: "Promo akhir pekan",
        content: "Promo akhir pekan: diskon 20% untuk pembelian 2 gelas.",
      }),
    });

    const response = await knowledgePOST(request);
    expect(response.status).toBe(400);
    const body = (await response.json()) as { code: string };
    expect(body.code).toBe("DOCUMENT_LIMIT_REACHED");
    expect(mockDb.insert).not.toHaveBeenCalled();
  });

  it("ingests a text FAQ and returns a ready document with chunk count", async () => {
    queueSelect([{ id: DEMO_BOT_ID, isDemo: true }], [{ value: 2 }]);
    queueInsert([{ id: "doc-1" }], []);
    queueUpdate([]);
    mockedGenerateEmbedding.mockResolvedValueOnce(new Array(768).fill(0.2));

    const request = new Request("http://localhost/api/knowledge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        botId: DEMO_BOT_ID,
        title: "Promo akhir pekan",
        content: "Promo akhir pekan: diskon 20% untuk pembelian 2 gelas di semua cabang.",
      }),
    });

    const response = await knowledgePOST(request);
    expect(response.status).toBe(201);
    const body = (await response.json()) as {
      document: { status: string; chunkCount: number; title: string };
    };
    expect(body.document.status).toBe("ready");
    expect(body.document.chunkCount).toBe(1);
    expect(body.document.title).toBe("Promo akhir pekan");
    expect(mockedGenerateEmbedding).toHaveBeenCalledTimes(1);
  });

  it("lists documents for the requested bot", async () => {
    queueSelect([
      {
        id: "doc-1",
        botId: DEMO_BOT_ID,
        title: "Menu Minuman & Harga",
        sourceType: "faq",
        rawContent: "Americano Rp24.000",
        status: "ready",
        chunkCount: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    const response = await knowledgeGET(
      new Request(`http://localhost/api/knowledge?botId=${DEMO_BOT_ID}`),
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { documents: unknown[] };
    expect(body.documents).toHaveLength(1);
  });
});

describe("PATCH /api/knowledge/[id]", () => {
  it("updates only the title when content is not sent", async () => {
    const existing = {
      id: "doc-1",
      botId: DEMO_BOT_ID,
      title: "Judul lama",
      sourceType: "faq",
      rawContent: "Isi lama",
      status: "ready",
      chunkCount: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    queueSelect([existing]);
    queueUpdate([{ ...existing, title: "Judul baru" }]);

    const response = await knowledgePatch(
      new Request("http://localhost/api/knowledge/doc-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Judul baru" }),
      }),
      { params: Promise.resolve({ id: "doc-1" }) },
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { document: { title: string } };
    expect(body.document.title).toBe("Judul baru");
  });

  it("rejects empty PATCH payloads with 400", async () => {
    const response = await knowledgePatch(
      new Request("http://localhost/api/knowledge/doc-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ id: "doc-1" }) },
    );
    expect(response.status).toBe(400);
  });
});

describe("DELETE /api/knowledge/[id]", () => {
  it("deletes the document and returns ok", async () => {
    mockDb.delete.mockReturnValueOnce(chain([{ id: "doc-1" }]));
    const response = await knowledgeDelete(
      new Request("http://localhost/api/knowledge/doc-1", { method: "DELETE" }),
      { params: Promise.resolve({ id: "doc-1" }) },
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { ok: boolean; id: string };
    expect(body.ok).toBe(true);
    expect(body.id).toBe("doc-1");
  });

  it("returns 404 when deleting a missing document", async () => {
    mockDb.delete.mockReturnValueOnce(chain([]));
    const response = await knowledgeDelete(
      new Request("http://localhost/api/knowledge/tidak-ada", { method: "DELETE" }),
      { params: Promise.resolve({ id: "tidak-ada" }) },
    );
    expect(response.status).toBe(404);
  });
});

describe("PATCH /api/messages/[id]/feedback", () => {
  it("rejects invalid feedback values with 400 and does not persist", async () => {
    const response = await feedbackPATCH(
      new Request("http://localhost/api/messages/msg-1/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback: "mantap" }),
      }),
      { params: Promise.resolve({ id: "msg-1" }) },
    );
    expect(response.status).toBe(400);
    const body = (await response.json()) as { code: string };
    expect(body.code).toBe("INVALID_FEEDBACK");
    expect(mockDb.update).not.toHaveBeenCalled();
  });

  it("persists up and down feedback for a valid message", async () => {
    queueUpdate([{ id: "msg-1", feedback: "up" }]);
    const upResponse = await feedbackPATCH(
      new Request("http://localhost/api/messages/msg-1/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback: "up" }),
      }),
      { params: Promise.resolve({ id: "msg-1" }) },
    );
    expect(upResponse.status).toBe(200);
    expect(((await upResponse.json()) as { feedback: string }).feedback).toBe("up");

    queueUpdate([{ id: "msg-2", feedback: "down" }]);
    const downResponse = await feedbackPATCH(
      new Request("http://localhost/api/messages/msg-2/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback: "down" }),
      }),
      { params: Promise.resolve({ id: "msg-2" }) },
    );
    expect(downResponse.status).toBe(200);
    expect(((await downResponse.json()) as { feedback: string }).feedback).toBe("down");
  });

  it("returns 404 when the message does not exist", async () => {
    queueUpdate([]);
    const response = await feedbackPATCH(
      new Request("http://localhost/api/messages/missing/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback: "up" }),
      }),
      { params: Promise.resolve({ id: "missing" }) },
    );
    expect(response.status).toBe(404);
  });
});

describe("POST /api/demo/reset", () => {
  it("clears conversations and re-runs seedDemoBot with generateEmbedding", async () => {
    mockDb.delete.mockReturnValueOnce(chain([]));
    mockSeedDemoBot.mockResolvedValueOnce({
      botId: DEMO_BOT_ID,
      documentsProcessed: 6,
      chunksCreated: 12,
    });

    const response = await resetPOST(
      new Request("http://localhost/api/demo/reset", { method: "POST" }),
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      ok: boolean;
      documentsProcessed: number;
      chunksCreated: number;
    };
    expect(body.ok).toBe(true);
    expect(body.documentsProcessed).toBe(6);
    expect(mockSeedDemoBot).toHaveBeenCalledTimes(1);
    expect(mockSeedDemoBot).toHaveBeenCalledWith(ragModule.generateEmbedding);
  });
});
