"use client";

import { useRef, useState, type FormEvent } from "react";
import Icon from "./components/Icon";

export default function OwnerUnlockButton({ asTitle = false }: { asTitle?: boolean }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lastTap = useRef(0);
  const tapCount = useRef(0);

  function onTitleTap() {
    const now = Date.now();
    // Three consecutive taps/clicks on the Bottle World heading.
    // A gap over 1.1 seconds restarts the sequence.
    tapCount.current = now - lastTap.current <= 1100 ? tapCount.current + 1 : 1;
    lastTap.current = now;
    if (tapCount.current === 3) {
      tapCount.current = 0;
      setOpen(true);
      setError("");
      setPassword("");
    }
  }


  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/site-owner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Access denied");
        return;
      }
      window.location.assign("/staff");
    } catch {
      setError("Connection failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {asTitle ? (
        <h1 className="bw-login-title">
          <button type="button" aria-label="Bottle World"
            onClick={onTitleTap}
            className="cursor-default select-none touch-manipulation focus-visible:outline-2 focus-visible:outline-emerald-600">
            Bottle World
          </button>
        </h1>
      ) : (
        <button type="button" onClick={() => { setOpen(true); setError(""); setPassword(""); }}
          title="Site owner access" aria-label="Site owner access"
          className="bw-icon-tile mx-auto mb-5 hover:bg-emerald-100">
          <Icon name="lock" size={24} />
        </button>
      )}
      {open && (
        <div className="bw-modal-overlay">
          <div role="dialog" aria-modal="true" aria-labelledby="owner-title"
            className="bw-modal"
            style={{ colorScheme: "light" }}>
            <div className="bw-icon-tile mb-5"><Icon name="shield" size={24} /></div>
            <h2 id="owner-title" className="mb-2 text-2xl font-semibold tracking-tight text-emerald-950">Owner Access</h2>
            <p className="mb-5 text-sm text-slate-600">Enter your private site-owner password to inspect the dashboard.</p>
            <form onSubmit={(event) => void unlock(event)}>
              <label htmlFor="owner-secret" className="bw-field-label">Password</label>
              <input id="owner-secret" autoFocus type="password" autoComplete="off" required
                className="bw-input mb-4"
                value={password} onChange={(event) => setPassword(event.target.value)} />
              {error && <p role="alert" className="mb-3 text-sm font-semibold text-red-700">{error}</p>}
              <button disabled={busy || !password} type="submit"
                className="bw-btn bw-btn-primary w-full">
                {busy ? "Checking..." : "Unlock Dashboard"}
              </button>
            </form>
            <button type="button" onClick={() => { setOpen(false); setPassword(""); setError(""); }}
              className="bw-btn bw-btn-ghost mt-2 w-full">
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}
