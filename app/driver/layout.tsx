import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Bottle World Driver",
  manifest: "/driver/manifest.webmanifest",
  icons: {
    icon: { url: "/driver-icons/truck-192.png", type: "image/png", sizes: "192x192" },
    apple: { url: "/driver-icons/truck-180.png", sizes: "180x180" },
  },
  appleWebApp: { capable: true, title: "BW Driver", statusBarStyle: "black" },
};

export const viewport: Viewport = { themeColor: "#23ae3d" };

export default function DriverLayout({ children }: { children: ReactNode }) {
  return children;
}
