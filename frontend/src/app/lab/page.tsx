import { LabView } from "@/components/quant/LabView";
import { getFleet } from "@/lib/quant-fleet";

export const revalidate = 60;

export default async function Lab() {
  const { bots, readAt } = await getFleet();
  return <LabView initialBots={bots} renderedAt={readAt} />;
}
