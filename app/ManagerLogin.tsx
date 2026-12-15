"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import OwnerUnlockButton from "./OwnerUnlockButton";
import Icon from "./components/Icon";

const managers = ["VANESSA", "DOSTON", "BOBIR"];

export default function ManagerLogin() {
  const router = useRouter();
  const [selectedManager, setSelectedManager] = useState("");
  const [password, setPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      try {
        const res = await fetch("/api/manager-session", { cache: "no-store" });
        if (!res.ok) throw new Error("Session unavailable");
        const data = await res.json();
        if (cancelled) return;
        if (data.authenticated && typeof data.manager === "string") {
          localStorage.setItem("managerLoggedIn", "true");
          localStorage.setItem("managerName", data.manager);
          router.replace("/dashboard");
          return;
        }
      } catch {
        // The manager can log in normally if their prior session expired.
      }
      if (!cancelled) {
        localStorage.removeItem("managerLoggedIn");
        localStorage.removeItem("managerName");
      }
    }
    void restoreSession();
    return () => { cancelled = true; };
  }, [router]);

  async function login() {
    if (loggingIn || !selectedManager || !password) return;
    setLoggingIn(true);
    try {
      const response = await fetch("/api/manager-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ manager: selectedManager, password }),
      });
      if (!response.ok) {
        alert(response.status === 401 ? "Wrong manager or password" : "Unable to log in. Try again.");
        return;
      }
      localStorage.setItem("managerLoggedIn", "true");
      localStorage.setItem("managerName", selectedManager);
      router.replace("/dashboard");
    } catch {
      alert("Unable to log in. Try again.");
    } finally {
      setLoggingIn(false);
    }
  }

  return (
    <main className="bw-login" style={{ colorScheme: "light" }}>
      <div className="bw-login-frame">
        <aside className="bw-login-story">
          <div className="bw-login-kicker"><Icon name="recycle" size={21} />Bottle World Operations</div>
          <h2>A better flow.<br /> <span>For every bottle.</span></h2>
          <p>Your daily operations, together in one place. Receive trucks, count bottles, and keep every report in order.</p>
          <div className="bw-login-features">
            <div><Icon name="truck" size={19} />Truck receiving</div>
            <div><Icon name="bottle" size={19} />Bottle &amp; bag counting</div>
            <div><Icon name="file" size={19} />Reports &amp; history</div>
          </div>
          <div className="bw-login-orbit" aria-hidden="true" />
        </aside>
        <section className="bw-login-form" aria-label="Manager login">
        <Image src="/icon.png" alt="" width={60} height={60} className="bw-login-logo" priority />
        <OwnerUnlockButton asTitle />
        <p className="bw-login-description">Welcome back. Sign in to your workspace.</p>
        <label htmlFor="manager" className="bw-field-label">Choose the Manager</label>
        <div className="bw-field-icon mb-5">
        <Icon name="users" size={18} />
        <select
          id="manager"
          name="username"
          autoComplete="username"
          value={selectedManager}
          onChange={(e) => setSelectedManager(e.target.value)}
          className="bw-input"
        >
          <option value="">Select manager</option>
          {managers.map((manager) => <option key={manager} value={manager}>{manager}</option>)}
        </select>
        </div>
        <label htmlFor="password" className="bw-field-label">Password</label>
        <div className="bw-field-icon mb-6">
        <Icon name="lock" size={18} />
        <input
          id="password"
          name="password"
          autoComplete="current-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Use saved password / Face ID"
          className="bw-input"
          onKeyDown={(e) => { if (e.key === "Enter") void login(); }}
        />
        </div>
        <button
          onClick={() => void login()}
          disabled={loggingIn || !selectedManager || !password}
          className="bw-btn bw-btn-primary w-full"
        >{loggingIn ? "Logging in..." : "Login"}<Icon name="arrow-right" size={17} /></button>
        <p className="bw-login-help"><Icon name="shield" size={13} />Secure manager access</p>
        <p className="mt-6 border-t border-emerald-950/8 pt-5 text-center text-[10px]">
          <Link href="/copyright" className="font-medium text-emerald-800 underline-offset-4 hover:underline">
            Copyright &amp; IP Policy
          </Link>
        </p>
        </section>
      </div>
    </main>
  );
}
