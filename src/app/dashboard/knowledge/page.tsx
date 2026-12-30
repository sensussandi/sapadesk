import type { Metadata } from "next";
import { KnowledgeManager } from "@/components/dashboard/KnowledgeManager";

export const metadata: Metadata = {
  title: "Knowledge Base",
  description: "Kelola FAQ dan dokumen sumber pengetahuan bot SapaDesk.",
};

export default function KnowledgePage() {
  return <KnowledgeManager />;
}
