import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { notifyPickup, pickupAccessMode } from "@/lib/pickupServer";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const expected = process.env.PICKUP_RETRY_WORKER_SHA256;
  const token = request.headers.get("authorization")?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
  if (!expected || !/^[0-9a-f]{64}$/.test(expected) || !token ||
      !timingSafeEqual(createHash("sha256").update(token).digest(), Buffer.from(expected, "hex"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (process.env.VERCEL_ENV !== "production" || pickupAccessMode() === "closed") {
    return NextResponse.json({ error: "Pickup delivery is paused" }, { status: 503 });
  }
  const now = new Date().toISOString();
  const { data, error } = await db.from("pickup_orders").select("id")
    .eq("status", "pending").eq("telegram_sent", false).lte("telegram_retry_at", now)
    .or(`telegram_lease_until.is.null,telegram_lease_until.lte.${now}`)
    .order("telegram_retry_at").order("id").limit(5);
  if (error) return NextResponse.json({ error: "Unable to load pending notifications" }, { status: 503 });
  let delivered = 0;
  for (const order of data ?? []) {
    if (await notifyPickup(order.id)) delivered++;
  }
  return NextResponse.json({ checked: data?.length ?? 0, delivered });
}
