import type { Metadata } from "next";
import { WidgetFrame } from "@/components/widget/WidgetFrame";

export const metadata: Metadata = {
  title: "Asisten Chat",
  description: "Jendela chat SapaDesk yang dapat disematkan ke website bisnis.",
};

export default async function WidgetPage({
  params,
}: {
  params: Promise<{ botId: string }>;
}) {
  const { botId } = await params;
  return <WidgetFrame botId={botId} />;
}
