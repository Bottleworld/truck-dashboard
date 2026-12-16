"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function DeliveryWarning({ linkToDispatch = false }: { linkToDispatch?: boolean }) {
  const [pending, setPending] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const res = await fetch("/api/admin/pickups?view=delivery-status", { cache: "no-store", signal: controller.signal });
        if (!res.ok) throw new Error("Delivery status unavailable");
        const status = await res.json();
        if (!controller.signal.aborted) {
          setPending(status.pending);
          setUnavailable(false);
        }
      } catch {
        if (!controller.signal.aborted) setUnavailable(true);
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, 15000);
      }
    }
    void refresh();
    return () => { controller.abort(); clearTimeout(timer); };
  }, []);
  if (!pending && !unavailable) return null;
  return (
    <aside role="alert" className="mb-4 rounded-xl border-2 border-red-700 bg-red-50 p-4 font-semibold text-red-900">
      {unavailable ? "Telegram delivery status is unavailable. Check active pickups."
        : `${pending} pickup notification${pending === 1 ? " is" : "s are"} waiting for Telegram delivery. Automatic retries are active.`}
      {linkToDispatch && <Link className="ml-2 underline" href="/admin/pickups">View pickups</Link>}
    </aside>
  );
}
