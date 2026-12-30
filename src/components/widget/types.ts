export type WidgetBotConfig = {
  id: string;
  name: string;
  welcomeMessage: string;
  tone: "casual" | "formal";
  accentColor: string;
  quickPrompts: string[];
  isDemo?: boolean;
};

export type ChatSource = {
  documentId: string;
  title: string;
  snippet?: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources: ChatSource[];
  messageId?: string;
  feedback?: "up" | "down" | null;
  pending?: boolean;
  createdAt: string;
};
