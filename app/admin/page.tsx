"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Icon from "@/app/components/Icon";
import { useRouter } from "next/navigation";

export default function AdminLogin() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/admin-session", {
        method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        setError(response.status === 401 ? "Wrong password" : "Unable to log in. Please try again.");
        return;
      }
      setPassword("");
      localStorage.setItem("admin", "true");
      router.push("/admin/dashboard");
      router.refresh();
    } catch {
      setError("Connection failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="bw-page" style={{ colorScheme: "light" }}>
      <div className="mx-auto flex min-h-[65vh] max-w-md items-center py-8">
        <div className="bw-panel w-full p-6 sm:p-9">
          <div className="bw-icon-tile mb-6"><Icon name="shield" size={25} /></div>
          <p className="bw-eyebrow mb-2">Administration</p>
          <h1 className="bw-heading">Admin Login</h1>
          <p className="bw-subtitle mt-2 mb-7">Sign in to manage your team, trucks and reports.</p>
          <form onSubmit={(event) => void handleLogin(event)}>
            <label htmlFor="admin-password" className="mb-2 block text-sm font-semibold text-slate-700">Admin password</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter password"
              className="bw-input mb-4 w-full"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            {error && <p role="alert" className="bw-error mb-4">{error}</p>}
            <button type="submit" disabled={busy} className="bw-btn bw-btn-primary w-full">
              <Icon name="lock" size={18} />
              {busy ? "Logging in..." : "Login"}
              {!busy && <Icon name="arrow-right" size={18} />}
            </button>
          </form>
          <Link href="/dashboard" className="bw-btn bw-btn-ghost mt-4 w-full">
            <Icon name="arrow-left" size={18} /> Back to Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
