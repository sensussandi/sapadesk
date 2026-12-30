import type { Metadata } from "next";
import { EmbedPanel } from "@/components/dashboard/EmbedPanel";

export const metadata: Metadata = {
  title: "Kode Embed",
  description: "Salin satu baris kode untuk memasang widget chat SapaDesk di website Anda.",
};

export default function EmbedPage() {
  return <EmbedPanel />;
}
