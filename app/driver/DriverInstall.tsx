"use client";

import { useEffect, useState } from "react";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function DriverInstall() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [appleDevice, setAppleDevice] = useState(false);

  useEffect(() => {
    const display = window.matchMedia("(display-mode: standalone)");
    const ios = navigator as Navigator & { standalone?: boolean };
    const updateDisplay = () => setInstalled(display.matches || ios.standalone === true);
    function capture(event: Event) {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
      setShowHelp(false);
    }
    function finish() {
      setInstalled(true);
      setPrompt(null);
    }

    updateDisplay();
    setAppleDevice(/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", finish);
    display.addEventListener("change", updateDisplay);
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/driver-sw.js", { scope: "/driver" }).catch(() => {});
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", finish);
      display.removeEventListener("change", updateDisplay);
    };
  }, []);

  async function install() {
    if (!prompt) {
      setShowHelp(true);
      return;
    }
    setPrompt(null);
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {
      setShowHelp(true);
    }
  }

  if (installed) return null;
  return (
    <div className="mb-4 no-print">
      <button type="button" className="bw-btn bw-btn-secondary" onClick={install}>
        Install Driver App
      </button>
      {showHelp && (
        <p role="status" className="mt-2 text-sm font-semibold">
          {appleDevice
            ? "Open this page in Safari. Tap Share, then Add to Home Screen. If shown, turn on Open as Web App and tap Add."
            : "In Chrome, open the browser menu and choose Install app or Add to Home screen. If asked, choose Install."}
        </p>
      )}
    </div>
  );
}
