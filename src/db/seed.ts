import { eq } from "drizzle-orm";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { db, getDb } from "./index";
import { bots, documentChunks, documents, type NewDocumentChunk } from "./schema";
import { DEMO_BOT_CONFIG, DEMO_BOT_ID, DEMO_DOCUMENTS } from "./seed-data";
import { chunkText } from "@/lib/chunking";

export type EmbeddingFunction = (text: string) => Promise<number[]>;

export type SeedResult = {
  botId: string;
  documentsProcessed: number;
  chunksCreated: number;
};

/**
 * Membuat atau menyegarkan bot demo Kopi Senja Roastery beserta seluruh
 * dokumen pengetahuannya. Idempoten: dokumen lama dihapus lebih dulu sehingga
 * pemanggilan berulang tidak menggandakan data.
 */
export async function seedDemoBot(embedFn: EmbeddingFunction): Promise<SeedResult> {
  const database = getDb();

  await database
    .insert(bots)
    .values({
      id: DEMO_BOT_CONFIG.id,
      name: DEMO_BOT_CONFIG.name,
      welcomeMessage: DEMO_BOT_CONFIG.welcomeMessage,
      tone: DEMO_BOT_CONFIG.tone,
      accentColor: DEMO_BOT_CONFIG.accentColor,
      quickPrompts: DEMO_BOT_CONFIG.quickPrompts,
      isDemo: DEMO_BOT_CONFIG.isDemo,
    })
    .onConflictDoUpdate({
      target: bots.id,
      set: {
        name: DEMO_BOT_CONFIG.name,
        welcomeMessage: DEMO_BOT_CONFIG.welcomeMessage,
        tone: DEMO_BOT_CONFIG.tone,
        accentColor: DEMO_BOT_CONFIG.accentColor,
        quickPrompts: DEMO_BOT_CONFIG.quickPrompts,
        isDemo: DEMO_BOT_CONFIG.isDemo,
      },
    });

  await database.delete(documents).where(eq(documents.botId, DEMO_BOT_ID));

  let documentsProcessed = 0;
  let chunksCreated = 0;

  for (const doc of DEMO_DOCUMENTS) {
    const [inserted] = await database
      .insert(documents)
      .values({
        botId: DEMO_BOT_ID,
        title: doc.title,
        sourceType: doc.sourceType,
        rawContent: doc.content,
        status: "indexing",
        chunkCount: 0,
      })
      .returning({ id: documents.id });

    try {
      const chunks = chunkText(doc.content);
      const rows: NewDocumentChunk[] = [];

      for (let index = 0; index < chunks.length; index += 1) {
        const embedding = await embedFn(chunks[index]);
        rows.push({
          documentId: inserted.id,
          botId: DEMO_BOT_ID,
          content: chunks[index],
          embedding,
          chunkIndex: index,
        });
      }

      if (rows.length > 0) {
        await database.insert(documentChunks).values(rows);
      }

      await database
        .update(documents)
        .set({
          status: "ready",
          chunkCount: rows.length,
          updatedAt: new Date(),
        })
        .where(eq(documents.id, inserted.id));

      documentsProcessed += 1;
      chunksCreated += rows.length;
    } catch (error) {
      await database
        .update(documents)
        .set({
          status: "failed",
          updatedAt: new Date(),
        })
        .where(eq(documents.id, inserted.id));
      throw error;
    }
  }

  return { botId: DEMO_BOT_ID, documentsProcessed, chunksCreated };
}

async function runSeedCli() {
  const { generateEmbedding } = await import("@/lib/rag");
  const result = await seedDemoBot(generateEmbedding);
  console.log(
    `Seed selesai untuk ${result.botId}: ${result.documentsProcessed} dokumen, ${result.chunksCreated} chunks.`,
  );
}

const isMainModule =
  typeof process !== "undefined" &&
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMainModule) {
  runSeedCli().catch((error) => {
    console.error("Seed gagal:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
}

export { db };
