import type { Metadata } from "next";
import { SettingsEditor } from "@/components/dashboard/SettingsEditor";

export const metadata: Metadata = {
  title: "Pengaturan Bot",
  description: "Ubah nama bot, pesan sapaan, nada bicara, pertanyaan cepat, dan warna aksen widget SapaDesk.",
};

export default function SettingsPage() {
  return <SettingsEditor />;
}
