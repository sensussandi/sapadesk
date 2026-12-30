import type { Metadata } from "next";
import { ConversationViewer } from "@/components/dashboard/ConversationViewer";

export const metadata: Metadata = {
  title: "Percakapan",
  description: "Riwayat percakapan pengunjung beserta sumber jawaban dan feedback.",
};

export default function ConversationsPage() {
  return <ConversationViewer />;
}
