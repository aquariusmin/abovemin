import { notFound } from "next/navigation";
import { getFleet } from "@/lib/quant-fleet";
import { LabView } from "@/components/quant/LabView";
import { labItalic } from "@/components/quant/lab-fonts";

export const revalidate = 60;

export default async function BotPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const botId = decodeURIComponent(id);
  const { bots, readAt, failed } = await getFleet();

  // 조회 실패는 404가 아니다 — "없다"가 아니라 "모른다"이고, 클라이언트가 다시 시도한다(soft-404 방지).
  if (!failed && !bots?.some((b) => b.id === botId)) notFound();

  return (
    <div className={labItalic.variable}>
      <LabView initialBots={bots} selectedId={botId} renderedAt={readAt} />
    </div>
  );
}
