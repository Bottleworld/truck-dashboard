"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { money, type PickupOrder } from "@/lib/pickups";
import { clearDraft, readDraft, writeCount, writePhoto, type DraftKey } from "./pickupDrafts";

async function jpeg(file: File) {
  const img = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const ratio = Math.min(1, 1280 / Math.max(img.width, img.height));
  canvas.width = Math.max(1, Math.round(img.width * ratio));
  canvas.height = Math.max(1, Math.round(img.height * ratio));
  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Photo unavailable");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  } finally {
    img.close();
  }
  for (const quality of [0.7, 0.45]) {
    const result = canvas.toDataURL("image/jpeg", quality).split(",")[1];
    if (result && result.length <= 1398104) return result;
  }
  throw new Error("Photo too large");
}

export default function PickupCompletion({order, truckId, back, completed}: {
  order: PickupOrder;
  truckId: string;
  back: () => void;
  completed: (id: string, cleaned: boolean) => void;
}) {
  const key: DraftKey = [truckId, order.id];
  const [actual, setActual] = useState("");
  const [file, setFile] = useState<File>();
  const [image, setImage] = useState<{file: File; jpeg?: string}>();
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("");
  const [errors, setErrors] = useState({read: false, actual: false, photo: false});
  const [pending, setPending] = useState(0);
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    let active = true;
    readDraft([truckId, order.id]).then(draft => {
      if (!active) return;
      setActual(draft.actual);
      setFile(draft.photo);
      if (draft.actual !== "" || draft.photo) setStatus("Draft restored on this device.");
    }).catch(() => {
      if (active) setErrors(e => ({...e, read: true}));
    }).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [truckId, order.id]);

  useEffect(() => {
    if (!file) return;
    let active = true;
    jpeg(file).then(result => { if (active) setImage({file, jpeg: result}); })
      .catch(() => { if (active) setImage({file}); });
    return () => { active = false; };
  }, [file]);

  async function save(field: "actual" | "photo", write: Promise<void>) {
    setPending(n => n + 1);
    try {
      await write;
      setErrors(e => ({...e, [field]: false}));
      setStatus("Draft saved on this device.");
    } catch {
      setErrors(e => ({...e, [field]: true}));
    } finally {
      setPending(n => n - 1);
    }
  }

  const photo = image?.file === file ? image?.jpeg : undefined;
  async function confirm() {
    if (!photo || actual === "" || sending) return;
    setSending(true);
    setSubmitError("");
    try {
      const response = await fetch("/api/pickup/driver", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({action: "complete", id: order.id, actualCount: Number(actual), photo}),
      });
      const data = await response.json();
      if (!response.ok || data.success !== true) throw new Error(data.error || "Pickup could not be confirmed.");
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to confirm pickup. Try again.");
      setSending(false);
      return;
    }
    let cleaned = true;
    try { await clearDraft(key); } catch { cleaned = false; }
    completed(order.id, cleaned);
  }

  return <section className="bw-panel p-6">
    <button disabled={sending} className="bw-btn bw-btn-secondary mb-4" onClick={back}>Back to pickups</button>
    <h2 className="text-2xl font-black text-emerald-950">{order.customer_name}</h2>
    <p className="mt-2 text-lg font-semibold">{order.address}</p>
    <div className="my-4 flex flex-wrap gap-2">
      <a className="bw-btn bw-btn-secondary" href={"tel:"+order.phone}>Call Customer</a>
      <a className="bw-btn bw-btn-primary" href={"https://maps.apple.com/?daddr="+encodeURIComponent(order.address)} target="_blank" rel="noreferrer">Open Map</a>
    </div>
    <p>Requested: <strong>{order.estimated_count}</strong> containers · {money(order.estimated_count)}</p>
    <form className="mt-6" onSubmit={event => {event.preventDefault(); void confirm();}}>
      <fieldset disabled={!ready || sending} className="space-y-4">
        <label className="block font-bold">Actual containers collected
          <input required type="number" min={0} max={1000000} step={1} inputMode="numeric" className="bw-input mt-2" value={actual} onChange={event => {
            const value = event.target.value;
            setActual(value);
            void save("actual", writeCount(key, value));
          }}/>
        </label>
        <p className="font-bold">Final estimated payout: {money(Number(actual) || 0)}</p>
        <label className="block font-bold">Pickup photo
          <input required={!file} type="file" accept="image/*" capture="environment" className="bw-input mt-2" onChange={event => {
            const selected = event.target.files?.[0];
            if (!selected) return;
            setFile(selected);
            void save("photo", writePhoto(key, selected));
          }}/>
        </label>
        {file && !photo && image?.file !== file && <p role="status">Preparing photo…</p>}
        {file && image?.file === file && !photo && <p role="alert">Unable to process this photo. Try a JPEG image.</p>}
        {photo && <Image unoptimized width={1280} height={1280} alt="Pickup proof preview" src={"data:image/jpeg;base64,"+photo} className="h-auto max-h-56 w-auto max-w-full rounded-xl object-contain"/>}
        {errors.read || errors.actual || errors.photo
          ? <p role="alert" className="font-semibold text-red-800">Device storage unavailable. Keep this page open until you confirm the pickup.</p>
          : <p role="status">{!ready ? "Restoring draft…" : pending ? "Saving draft…" : status}</p>}
        {submitError && <p role="alert" className="font-semibold text-red-800">{submitError}</p>}
        <button disabled={!photo || actual === "" || !!pending} className="bw-btn bw-btn-primary w-full">{sending ? "Confirming…" : "Confirm Pickup"}</button>
      </fieldset>
    </form>
  </section>;
}
