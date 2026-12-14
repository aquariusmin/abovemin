import "server-only";
import { supabase } from "@/lib/supabase";
import { log } from "@/lib/logger";
import type { FleetBot } from "@/lib/quant";

// select('*'): 동기화 컨테이너가 스키마를 소유해 컬럼이 늦게 온다. readAt은 하이드레이션 불일치를 막는다.
export async function getFleet(): Promise<{ bots: FleetBot[] | null; readAt: number; failed: boolean }> {
  const { data, error } = await supabase
    .from("quant_fleet")
    .select("*")
    .order("equity", { ascending: false });
  const readAt = Date.now();
  if (error) {
    log.warn("lab.fleet_ssr", error);
    return { bots: null, readAt, failed: true };
  }
  return { bots: (data ?? []) as FleetBot[], readAt, failed: false };
}
