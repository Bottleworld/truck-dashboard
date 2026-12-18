"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import DriverInstall from "./DriverInstall";
import PickupCompletion from "./PickupCompletion";
import type { PickupOrder } from "@/lib/pickups";

function subscribeSelection(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function selectedPickup() {
  return new URLSearchParams(window.location.hash.slice(1)).get("pickup");
}

function backToPickups() {
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  window.dispatchEvent(new Event("hashchange"));
}

export default function DriverPage() {
  const [orders, setOrders] = useState<PickupOrder[]>([]);
  const [truck, setTruck] = useState<number | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const selected = useSyncExternalStore(subscribeSelection, selectedPickup, () => null);
  const order = orders.find(item => item.id === selected);
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const response = await fetch("/api/pickup/driver", {cache: "no-store"});
      if (request !== latestRequest.current) return;
      if (response.status === 401) {
        setTruck(null);
        setOrders([]);
        return;
      }
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (request !== latestRequest.current) return;
      setTruck(data.truck.truck_number);
      setOrders(data.orders);
      setError(previous => previous === "Connection unavailable. Retrying." ? "" : previous);
    } catch {
      if (request === latestRequest.current) setError("Connection unavailable. Retrying.");
    }
  }, []);

  useEffect(() => {
    let stopped = false;
    let timer = window.setTimeout(poll, 0);
    async function poll() {
      await load();
      if (!stopped) timer = window.setTimeout(poll, 5000);
    }
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      latestRequest.current = 0;
    };
  }, [load]);

  async function pair() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/pickup/driver", {
        method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({action: "pair", code: code.trim()}),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setCode("");
      setMessage("Saved successfully.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Try again.");
    } finally { setBusy(false); }
  }

  function completed(id: string, cleaned: boolean) {
    backToPickups();
    setOrders(current => current.filter(item => item.id !== id));
    setMessage(cleaned ? "Pickup confirmed." : "Pickup confirmed. The device could not clear the local draft.");
    void load();
  }

  return <main className="bw-page">
    <header className="mb-6"><h1 className="bw-heading">{truck === null ? "Driver Dashboard" : "TRUCK #"+truck+" — Pickups"}</h1></header>
    <DriverInstall />
    {error && <p role="alert" className="mb-4 font-bold text-red-800">{error}</p>}
    {message && <p role="status" className="mb-4 font-bold text-emerald-900">{message}</p>}
    {truck === null ? <form className="bw-panel p-6" onSubmit={event => { event.preventDefault(); void pair(); }}>
      <h2 className="mb-4 text-xl font-bold">Pair this truck tablet</h2>
      <p className="mb-4">Ask the administrator for this truck’s private pairing code.</p>
      <input required type="password" autoComplete="off" className="bw-input" value={code} onChange={event => setCode(event.target.value)} placeholder="Pairing code"/>
      <button disabled={busy} className="bw-btn bw-btn-primary mt-4">Connect Tablet</button>
    </form> : order?.truck_id ? <PickupCompletion key={order.truck_id+":"+order.id} order={order} truckId={order.truck_id} back={backToPickups} completed={completed}/>
      : <div className="grid gap-4 sm:grid-cols-2">
        {orders.map(item => <button key={item.id} className="rounded-2xl border-2 border-blue-900 bg-blue-900 p-5 text-left text-white" onClick={() => {
          setMessage("");
          window.location.hash = "pickup=" + encodeURIComponent(item.id);
        }}>
          <span className="block text-lg font-black">PICK UP · {item.customer_name}</span>
          <span className="mt-2 block">{item.address}</span>
          <span className="mt-2 block font-bold">{item.estimated_count} containers</span>
        </button>)}
        {!orders.length && <p className="bw-panel p-6 font-bold">No assigned pickups. Updates automatically every 5 seconds.</p>}
      </div>}
  </main>;
}
