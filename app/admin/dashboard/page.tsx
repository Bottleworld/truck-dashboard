"use client";

import Link from "next/link";
import DeliveryWarning from "../pickups/DeliveryWarning";
import Icon from "@/app/components/Icon";
import { useRouter } from "next/navigation";

export default function AdminDashboardPage() {
  const router = useRouter();

  async function logout() {
    try { await fetch("/api/admin-session", { method: "DELETE" }); } catch { /* Local state still clears. */ }
    localStorage.removeItem("admin");
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="bw-page">
      <div className="bw-section-header mb-8">
        <div>
          <p className="bw-eyebrow mb-2">Workspace management</p>
          <h1 className="bw-heading">Admin Panel</h1>
          <p className="bw-subtitle mt-2">Your trucks, team and business activity in one place.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/dashboard" className="bw-btn bw-btn-secondary">
            <Icon name="arrow-left" size={18} /> Back to Dashboard
          </Link>
          <button onClick={logout} className="bw-btn bw-btn-secondary">
            <Icon name="logout" size={18} /> Logout
          </button>
        </div>
      </div>

      <DeliveryWarning linkToDispatch />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Link href="/admin/pickups" className="bw-panel group flex flex-col p-6 transition hover:border-blue-500 hover:shadow-md"><div className="bw-icon-tile mb-6"><Icon name="truck" size={24}/></div><h2 className="text-lg font-semibold text-slate-900">Pickup Dispatch</h2><p className="bw-subtitle mt-2 mb-7">Assign requests, pair truck tablets, view archive and customers.</p><span className="mt-auto text-sm font-bold text-blue-900">Manage Pickups →</span></Link>
        <Link href="/admin/trucks" className="bw-panel group flex flex-col p-6 transition hover:border-emerald-300 hover:shadow-md">
          <div className="bw-icon-tile mb-6"><Icon name="truck" size={24} /></div>
          <h2 className="text-lg font-semibold text-slate-900">Manage Trucks</h2>
          <p className="bw-subtitle mt-2 mb-7">Update your fleet and truck documentation.</p>
          <span className="mt-auto flex items-center gap-2 text-sm font-semibold text-emerald-800">View trucks <Icon name="arrow-right" size={17} /></span>
        </Link>
        <Link href="/admin/locations" className="bw-panel group flex flex-col p-6 transition hover:border-blue-500 hover:shadow-md">
          <div className="bw-icon-tile mb-6"><Icon name="map-pin" size={24}/></div>
          <h2 className="text-lg font-semibold text-slate-900">Manage Locations</h2>
          <p className="bw-subtitle mt-2 mb-7">Add Location, edit business names and addresses.</p>
          <span className="mt-auto flex items-center gap-2 text-sm font-semibold text-blue-900">Add / Manage Locations <Icon name="arrow-right" size={17}/></span>
        </Link>
        <Link href="/admin/workers" className="bw-panel group flex flex-col p-6 transition hover:border-emerald-300 hover:shadow-md">
          <div className="bw-icon-tile mb-6"><Icon name="users" size={24} /></div>
          <h2 className="text-lg font-semibold text-slate-900">Manage Workers</h2>
          <p className="bw-subtitle mt-2 mb-7">Add workers and manage schedule availability.</p>
          <span className="mt-auto flex items-center gap-2 text-sm font-semibold text-emerald-800">View team <Icon name="arrow-right" size={17} /></span>
        </Link>
        <Link href="/staff-schedule" className="bw-panel group flex flex-col p-6 transition hover:border-emerald-300 hover:shadow-md">
          <div className="bw-icon-tile mb-6"><Icon name="calendar" size={24} /></div>
          <h2 className="text-lg font-semibold text-slate-900">Open Staff Schedule</h2>
          <p className="bw-subtitle mt-2 mb-7">Record daily bag counts for each worker.</p>
          <span className="mt-auto flex items-center gap-2 text-sm font-semibold text-emerald-800">Open schedule <Icon name="arrow-right" size={17} /></span>
        </Link>
        <Link href="/admin/workers-total" className="bw-panel group flex flex-col p-6 transition hover:border-emerald-300 hover:shadow-md">
          <div className="bw-icon-tile mb-6"><Icon name="clipboard" size={24} /></div>
          <h2 className="text-lg font-semibold text-slate-900">Workers Total Schedule</h2>
          <p className="bw-subtitle mt-2 mb-7">Review weekly totals across the whole team.</p>
          <span className="mt-auto flex items-center gap-2 text-sm font-semibold text-emerald-800">View weekly totals <Icon name="arrow-right" size={17} /></span>
        </Link>
        <Link href="/admin/analytics" className="bw-panel group flex flex-col p-6 transition hover:border-emerald-300 hover:shadow-md">
          <div className="bw-icon-tile mb-6"><Icon name="chart" size={24} /></div>
          <h2 className="text-lg font-semibold text-slate-900">Analytics</h2>
          <p className="bw-subtitle mt-2 mb-7">Explore receiving activity and truck performance.</p>
          <span className="mt-auto flex items-center gap-2 text-sm font-semibold text-emerald-800">View analytics <Icon name="arrow-right" size={17} /></span>
        </Link>
      </div>
    </div>
  );
}
