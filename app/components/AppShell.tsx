"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "./Icon";

const navigation: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Overview", icon: "dashboard" },
  { href: "/history", label: "Report history", icon: "history" },
  { href: "/staff-schedule", label: "Staff schedule", icon: "calendar" },
  { href: "/admin", label: "Administration", icon: "settings" },
];

function sectionTitle(path: string) {
  if (path.startsWith("/admin")) return "Administration";
  if (path.startsWith("/owner")) return "Device activity";
  if (path.startsWith("/history")) return "Report history";
  if (path.startsWith("/reports")) return "Receiving report";
  if (path.startsWith("/staff-schedule")) return "Staff schedule";
  if (path.startsWith("/trucks-info")) return "Truck documents";
  if (path.startsWith("/trucks/") || path === "/custom-truck") return "Truck receiving";
  return "Overview";
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const workspace = ["/dashboard", "/history", "/trucks", "/trucks-info", "/custom-truck", "/reports", "/staff-schedule", "/admin", "/owner"]
    .some(path => pathname === path || pathname.startsWith(`${path}/`));

  if (!workspace) return <div className="bw-public">{children}</div>;

  return (
    <div className="bw-workspace">
      <a href="#workspace-content" className="bw-skip-link no-print">Skip to content</a>
      <aside className="bw-sidebar no-print">
        <Link href="/dashboard" className="bw-brand" aria-label="Bottle World overview">
          <Image src="/icon.png" alt="" width={44} height={44} className="bw-brand-image" />
          <span><strong>Bottle World</strong><small>OPERATIONS</small></span>
        </Link>
        <p className="bw-nav-label">WORKSPACE</p>
        <nav className="bw-nav" aria-label="Main navigation">
          {navigation.map(item => {
            const active = item.href === "/dashboard"
              ? pathname === "/dashboard" || pathname.startsWith("/trucks") || pathname === "/custom-truck"
              : pathname === item.href || pathname.startsWith(`${item.href}/`) || (item.href === "/history" && pathname.startsWith("/reports/"));
            return <Link key={item.href} href={item.href} className={`bw-nav-link${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}>
              <Icon name={item.icon} size={20} /><span>{item.label}</span>
              {active && <span className="bw-nav-dot" aria-hidden="true" />}
            </Link>;
          })}
        </nav>
        <div className="bw-sidebar-bottom">
          <div className="bw-sidebar-note"><Icon name="recycle" size={26} /><p>Every bottle counts.<br /><span>Keep your day moving.</span></p></div>
          <Link href="/copyright" className="bw-sidebar-legal"><Icon name="shield" size={16} />Copyright &amp; IP Policy</Link>
        </div>
      </aside>
      <div className="bw-workspace-body">
        <header className="bw-topbar no-print">
          <div className="bw-breadcrumb"><span>Workspace</span><Icon name="chevron-right" size={15} /><strong>{sectionTitle(pathname)}</strong></div>
          <span className="bw-topbar-label"><Icon name="bottle" size={17} />Bottle World</span>
        </header>
        <div id="workspace-content" className="bw-workspace-content" tabIndex={-1}>{children}</div>
      </div>
    </div>
  );
}
