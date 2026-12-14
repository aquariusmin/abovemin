import { LabView } from "@/components/quant/LabView";
import { labItalic } from "@/components/quant/lab-fonts";
import { getFleet } from "@/lib/quant-fleet";

export const revalidate = 60;

export default async function Lab() {
  const { bots, readAt } = await getFleet();
  return (
    <div className={labItalic.variable}>
      <LabView initialBots={bots} renderedAt={readAt} />
    </div>
  );
}
