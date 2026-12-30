import { z } from "zod";

export const MAX_CHAT_MESSAGE_LENGTH = 500;
export const MAX_QUICK_PROMPTS = 3;
export const MAX_CHAT_HISTORY = 40;

export const chatHistoryMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1, "Isi pesan tidak boleh kosong.").max(8000),
});

export const chatRequestSchema = z
  .object({
    botId: z.string().trim().min(1).max(80).optional(),
    conversationId: z.string().uuid().nullable().optional().or(z.literal("")),
    visitorSessionId: z.string().trim().min(1).max(120).optional(),
    message: z.string().trim().min(1).max(10000).optional(),
    messages: z.array(chatHistoryMessageSchema).max(MAX_CHAT_HISTORY).optional(),
  })
  .superRefine((data, ctx) => {
    const lastUserMessage = data.messages
      ? [...data.messages].reverse().find((item) => item.role === "user")
      : undefined;
    const primaryText = data.message ?? lastUserMessage?.content;

    if (!primaryText || !primaryText.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pesan pengguna wajib diisi.",
        path: ["message"],
      });
    } else if (primaryText.length > MAX_CHAT_MESSAGE_LENGTH) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Pesan maksimal ${MAX_CHAT_MESSAGE_LENGTH} karakter.`,
        path: ["message"],
      });
    }

    if (data.message && data.message.length > MAX_CHAT_MESSAGE_LENGTH && !data.messages) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Pesan maksimal ${MAX_CHAT_MESSAGE_LENGTH} karakter.`,
        path: ["message"],
      });
    }

    if (data.messages) {
      data.messages.forEach((item, index) => {
        if (item.role === "user" && item.content.length > MAX_CHAT_MESSAGE_LENGTH) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Pesan maksimal ${MAX_CHAT_MESSAGE_LENGTH} karakter.`,
            path: ["messages", index, "content"],
          });
        }
      });
    }
  });

export const knowledgeCreateSchema = z.object({
  botId: z.string().trim().min(1).max(80).optional(),
  title: z
    .string()
    .trim()
    .min(1, "Judul pengetahuan wajib diisi.")
    .max(160, "Judul maksimal 160 karakter."),
  content: z
    .string()
    .trim()
    .min(1, "Isi pengetahuan wajib diisi.")
    .max(100000, "Isi pengetahuan terlalu panjang."),
});

export const knowledgeUpdateSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Judul pengetahuan wajib diisi.")
      .max(160, "Judul maksimal 160 karakter.")
      .optional(),
    content: z
      .string()
      .trim()
      .min(1, "Isi pengetahuan wajib diisi.")
      .max(100000, "Isi pengetahuan terlalu panjang.")
      .optional(),
  })
  .refine((data) => data.title !== undefined || data.content !== undefined, {
    message: "Minimal satu field harus diubah.",
  });

export const botSettingsSchema = z.object({
  name: z.string().trim().min(1, "Nama bot wajib diisi.").max(60, "Nama bot maksimal 60 karakter."),
  welcomeMessage: z
    .string()
    .trim()
    .min(1, "Pesan sapaan wajib diisi.")
    .max(400, "Pesan sapaan maksimal 400 karakter."),
  tone: z.enum(["casual", "formal"], {
    errorMap: () => ({ message: "Nada bicara harus casual atau formal." }),
  }),
  accentColor: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Warna aksen harus berformat hex 6 digit, contoh #14532D."),
  quickPrompts: z
    .array(z.string().trim().min(1, "Pertanyaan cepat tidak boleh kosong.").max(120))
    .max(MAX_QUICK_PROMPTS, "Maksimal 3 pertanyaan cepat."),
});

export const botSettingsPatchSchema = z
  .object({
    botId: z.string().trim().min(1).max(80).optional(),
    name: z.string().trim().min(1, "Nama bot wajib diisi.").max(60).optional(),
    welcomeMessage: z
      .string()
      .trim()
      .min(1, "Pesan sapaan wajib diisi.")
      .max(400, "Pesan sapaan maksimal 400 karakter.")
      .optional(),
    tone: z
      .enum(["casual", "formal"], {
        errorMap: () => ({ message: "Nada bicara harus casual atau formal." }),
      })
      .optional(),
    accentColor: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, "Warna aksen harus berformat hex 6 digit, contoh #14532D.")
      .optional(),
    quickPrompts: z
      .array(z.string().trim().min(1, "Pertanyaan cepat tidak boleh kosong.").max(120))
      .max(MAX_QUICK_PROMPTS, "Maksimal 3 pertanyaan cepat.")
      .optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.welcomeMessage !== undefined ||
      data.tone !== undefined ||
      data.accentColor !== undefined ||
      data.quickPrompts !== undefined,
    { message: "Tidak ada perubahan yang dikirim." },
  );

export const feedbackSchema = z.object({
  feedback: z.enum(["up", "down"], {
    errorMap: () => ({ message: "Feedback harus bernilai up atau down." }),
  }).nullable(),
});

export const feedbackQuerySchema = z.enum(["up", "down"]);

export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
export type KnowledgeCreateInput = z.infer<typeof knowledgeCreateSchema>;
export type KnowledgeUpdateInput = z.infer<typeof knowledgeUpdateSchema>;
export type BotSettingsInput = z.infer<typeof botSettingsSchema>;
export type BotSettingsPatchInput = z.infer<typeof botSettingsPatchSchema>;
export type FeedbackInput = z.infer<typeof feedbackSchema>;

// Alias nama pendek yang umum dipakai.
export const chatSchema = chatRequestSchema;
export const knowledgeSchema = knowledgeCreateSchema;
