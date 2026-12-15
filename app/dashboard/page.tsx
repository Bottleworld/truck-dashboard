"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/app/components/Icon";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { ReceivingLocation } from "@/lib/receivingLocations";

type Truck = {
  id: string;
  truck_number: number;
  truck_name: string;
  plate_number?: string;
  insurance_expiration?: string;
  registration_expiration?: string;
  inspection_expiration?: string;
  nvt_tax_expiration?: string;
};

export default function DashboardPage() {
  const router = useRouter();

  const [managerName, setManagerName] = useState("");
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [locations, setLocations] = useState<ReceivingLocation[]>([]);
  const [locationError, setLocationError] = useState(false);
  const [stats, setStats] = useState({ trucks: 0, bags: 0, bottles: 0 });
  const [subscriptionDays, setSubscriptionDays] = useState<number | null>(null);
  const [subscriptionStatusError, setSubscriptionStatusError] = useState(false);
  const [isSiteOwner, setIsSiteOwner] = useState(false);

  useEffect(() => {
    const loggedIn = localStorage.getItem("managerLoggedIn");
    const name = localStorage.getItem("managerName");

    if (!loggedIn || !name) {
      router.push("/");
      return;
    }

    setManagerName(name);

    fetchAll();
    const interval = setInterval(fetchAll, 5000);
    return () => clearInterval(interval);
  }, [router]);

  useEffect(() => {
    let mounted = true;
    async function refreshSubscription() {
      try {
        const response = await fetch("/api/subscription-status", { cache: "no-store" });
        if (!response.ok) throw new Error("Subscription status unavailable");
        const state: { active: boolean; ownerAuthorized?: boolean; daysRemaining: number | null } = await response.json();
        if (!mounted) return;
        if (!state.active && !state.ownerAuthorized) {
          localStorage.removeItem("managerLoggedIn");
          localStorage.removeItem("managerName");
          window.location.replace("/");
          return;
        }
        setIsSiteOwner(Boolean(state.ownerAuthorized));
        setSubscriptionDays(state.daysRemaining);
        setSubscriptionStatusError(false);
      } catch {
        if (mounted) setSubscriptionStatusError(true);
      }
    }
    void refreshSubscription();
    const interval = setInterval(() => void refreshSubscription(), 15_000);
    const onFocus = () => void refreshSubscription();
    const onVisible = () => { if (document.visibilityState === "visible") void refreshSubscription(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      mounted = false;
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  async function fetchAll() {
    fetchStats();
    fetchTrucks();
    void fetchLocations();
  }

  async function fetchStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { data } = await supabase
      .from("truck_sessions")
      .select("*")
      .gte("created_at", today.toISOString());

    const rows = data || [];

    setStats({
      trucks: rows.filter(row => !row.location_id).length,
      bags: rows.reduce((sum, item) => sum + (item.total_bags || 0), 0),
      bottles: rows.reduce((sum, item) => sum + (item.total_bottles || 0), 0),
    });
  }

  async function fetchTrucks() {
    const { data } = await supabase
      .from("trucks")
      .select(
        "id, truck_number, truck_name, plate_number, insurance_expiration, registration_expiration, inspection_expiration, nvt_tax_expiration"
      )
      .order("truck_number", { ascending: true });

    setTrucks(data || []);
  }

  async function fetchLocations() {
    const {data,error} = await supabase.from("receiving_locations").select("id,business_name,address,active").eq("active",true).order("created_at",{ascending:true});
    setLocationError(Boolean(error));
    if (!error) setLocations(data || []);
  }

  async function logout() {
    try { await fetch("/api/manager-logout", { method: "POST" }); } catch { /* Clear local state regardless. */ }
    localStorage.removeItem("managerLoggedIn");
    localStorage.removeItem("managerName");
    router.push("/");
  }

  function getDaysLeft(dateString?: string) {
    if (!dateString) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const date = new Date(dateString);
    date.setHours(0, 0, 0, 0);

    return Math.ceil(
      (date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
  }

  function getDocsStatus(truck: Truck) {
    const docs = [
      { name: "Insurance", days: getDaysLeft(truck.insurance_expiration) },
      { name: "Registration", days: getDaysLeft(truck.registration_expiration) },
      { name: "Inspection", days: getDaysLeft(truck.inspection_expiration) },
      { name: "NVT Tax", days: getDaysLeft(truck.nvt_tax_expiration) },
    ];

    const expired = docs.find((doc) => doc.days !== null && doc.days < 0);
    if (expired) {
      return {
        level: "expired",
        text: `Update ${expired.name}`,
      };
    }

    const soon = docs.find((doc) => doc.days !== null && doc.days <= 7);
    if (soon) {
      return {
        level: "soon",
        text: "",
      };
    }

    const warning = docs.find((doc) => doc.days !== null && doc.days <= 30);
    if (warning) {
      return {
        level: "warning",
        text: "",
      };
    }

    return {
      level: "ok",
      text: "",
    };
  }

  return (
    <div className="bw-page">
      <div className="bw-section-header mb-7">
        <div>
          <p className="bw-eyebrow mb-2">Operations overview</p>
          <h1 className="bw-heading">Today at Bottle World</h1>
          <p className="bw-subtitle mt-2">Truck receiving, bottle counts, and reports in one place.</p>
          {managerName && (
            <p className="mt-3 flex items-center gap-2 text-sm font-medium text-slate-700">
              <Icon name="users" size={16} />
              Logged in as <span className="font-semibold text-emerald-900">{managerName}</span>
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {isSiteOwner && (
            <Link href="/owner/devices" className="bw-btn bw-btn-secondary">
              <Icon name="activity" size={18} /> Device Activity
            </Link>
          )}
          <Link href="/history" className="bw-btn bw-btn-secondary">
            <Icon name="history" size={18} /> History
          </Link>
          <Link href="/admin" className="bw-btn bw-btn-secondary">
            <Icon name="shield" size={18} /> Admin
          </Link>
          <button onClick={logout} className="bw-btn bw-btn-secondary">
            <Icon name="logout" size={18} /> Logout
          </button>
        </div>
      </div>

      <div
        role="status"
        aria-live="polite"
        className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border-2 border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-950"
      >
        <Icon name={subscriptionStatusError ? "warning" : "shield"} size={16} />
        {subscriptionStatusError
          ? "Subscription status temporarily unavailable"
          : isSiteOwner
            ? "OWNER INSPECTION ACCESS"
            : subscriptionDays === null
              ? "Checking subscription..."
              : `SUBSCRIPTION ACTIVE FOR ${subscriptionDays} ${subscriptionDays === 1 ? "DAY" : "DAYS"}`}
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="bw-panel p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-slate-800">Today Trucks</p>
            <span className="bw-icon-tile"><Icon name="truck" size={22} /></span>
          </div>
          <p className="text-4xl font-semibold tracking-tight tabular-nums text-emerald-950">{stats.trucks}</p>
          <p className="mt-2 text-sm font-medium text-slate-700">Receiving reports today</p>
        </div>
        <div className="bw-panel p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-slate-800">Today Bags</p>
            <span className="bw-icon-tile"><Icon name="bag" size={22} /></span>
          </div>
          <p className="text-4xl font-semibold tracking-tight tabular-nums text-emerald-950">{stats.bags}</p>
          <p className="mt-2 text-sm font-medium text-slate-700">Total rows received</p>
        </div>
        <div className="rounded-2xl border border-emerald-900 bg-emerald-900 p-5 text-white shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-white">Today Bottles</p>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/40 bg-white/10 text-white"><Icon name="bottle" size={27} strokeWidth={2.2} /></span>
          </div>
          <p className="text-4xl font-semibold tracking-tight tabular-nums">{stats.bottles}</p>
          <p className="mt-2 text-sm font-medium text-white">Bottles counted today</p>
        </div>
      </div>

      <section className="bw-panel p-4 sm:p-6" aria-labelledby="trucks-heading">
        <div className="bw-section-header mb-6">
          <div>
            <h2 id="trucks-heading" className="text-xl font-bold tracking-tight text-emerald-950">Trucks &amp; Locations</h2>
            <p className="bw-subtitle mt-1">Choose a truck or location to start a receiving report.</p>
          </div>
          <span className="bw-badge"><Icon name="refresh" size={14} /> Auto refresh every 5s</span>
        </div>

        <div className="grid grid-cols-1 gap-4 min-[700px]:grid-cols-2">
          {trucks.map((truck) => {
            const status = getDocsStatus(truck);
            return (
              <div key={truck.id} className="flex rounded-2xl border-2 border-[#a7c4b2] bg-[#eef5f0] p-3 shadow-sm">
                <div className="flex w-full items-stretch gap-2 xl:gap-3">
                  <Link href={`/trucks/${truck.truck_number}`} className="group grid min-h-28 min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border-2 border-[#125d3b] bg-[#125d3b] p-3 text-white shadow-sm transition-colors hover:border-[#0c452a] hover:bg-[#0c452a] xl:grid-cols-[auto_minmax(0,1fr)_auto_auto] xl:gap-3 xl:p-4">
                    <span className="col-start-1 row-start-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/40 bg-white/10 text-white xl:h-11 xl:w-11"><Icon name="truck" size={27} strokeWidth={2.2} /></span>
                    <span className="col-start-2 row-start-1 min-w-0">
                      <span className="block break-words text-base font-bold text-white sm:text-lg">{truck.truck_name}</span>
                      <span className="mt-1 block text-sm font-medium text-white">Truck #{truck.truck_number}</span>
                    </span>
                    {status.level === "expired" && (
                      <span className="col-span-3 col-start-1 row-start-2 inline-flex max-w-full items-center justify-center gap-1.5 justify-self-center rounded-lg border-2 border-red-400 bg-red-50 px-2 py-1.5 text-center text-xs font-bold text-red-900 xl:col-span-1 xl:col-start-3 xl:row-start-1">
                        <Icon name="warning" size={15} /><span className="min-w-0 break-words">{status.text}</span>
                      </span>
                    )}
                    <span className="col-start-3 row-start-1 flex shrink-0 items-center gap-1 rounded-lg bg-white p-1.5 text-sm font-bold text-[#125d3b] lg:px-3 lg:py-2 xl:col-start-4"><span className="hidden lg:inline">Start</span><Icon name="arrow-right" size={19} strokeWidth={2.2} /></span>
                  </Link>
                  <Link href={`/trucks-info/${truck.truck_number}`} aria-label={`View documents for ${truck.truck_name}`} className="relative flex w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#125d3b] bg-white text-[#125d3b] shadow-sm transition-colors hover:bg-[#dceee3] xl:w-12">
                    {status.level === "expired" && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-red-600" />}
                    {status.level === "soon" && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-red-500" />}
                    {status.level === "warning" && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-amber-400" />}
                    <Icon name="info" size={23} strokeWidth={2.2} />
                  </Link>
                </div>
              </div>
            );
          })}
          <div className="flex rounded-2xl border-2 border-[#a7c4b2] bg-[#eef5f0] p-3 shadow-sm">
            <div className="flex w-full items-stretch gap-2 xl:gap-3">
              <Link href="/custom-truck" className="group grid min-h-28 min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border-2 border-[#125d3b] bg-[#125d3b] p-3 text-white shadow-sm transition-colors hover:border-[#0c452a] hover:bg-[#0c452a] xl:gap-3 xl:p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/40 bg-white/10 text-white xl:h-11 xl:w-11"><Icon name="plus" size={27} strokeWidth={2.2} /></span>
                <span className="min-w-0">
                  <span className="block break-words text-base font-bold text-white sm:text-lg">Custom Truck</span>
                  <span className="mt-1 block text-sm font-medium text-white">Create a customer receiving report</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 rounded-lg bg-white p-1.5 text-sm font-bold text-[#125d3b] lg:px-3 lg:py-2"><span className="hidden lg:inline">Start</span><Icon name="arrow-right" size={19} strokeWidth={2.2} /></span>
              </Link>
              <Link href="/custom-truck" aria-label="Create a custom truck report" className="flex w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#125d3b] bg-white text-[#125d3b] shadow-sm transition-colors hover:bg-[#dceee3] xl:w-12">
                <Icon name="plus" size={23} strokeWidth={2.2} />
              </Link>
            </div>
          </div>
          {locations.map(location => (
            <div key={location.id} className="flex rounded-2xl border-2 border-[#9bb4d0] bg-[#eaf1fa] p-3 shadow-sm">
              <Link href={`/locations/${location.id}`} className="grid min-h-28 min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border-2 border-[#194b80] bg-[#194b80] p-3 text-white shadow-sm transition-colors hover:bg-[#12385f] xl:p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/50 bg-white/10"><Icon name="map-pin" size={26}/></span>
                <span className="min-w-0"><span className="block break-words text-base font-bold text-white sm:text-lg">{location.business_name}</span><span className="mt-1 block break-words text-sm font-medium text-white">{location.address}</span></span>
                <span className="flex items-center gap-1 rounded-lg bg-white p-1.5 text-sm font-bold text-[#194b80] lg:px-3 lg:py-2"><span className="hidden lg:inline">Start</span><Icon name="arrow-right" size={19}/></span>
              </Link>
            </div>
          ))}
        </div>
        {locationError && <p role="alert" className="mt-4 font-semibold text-red-800">Locations could not be loaded. Retrying automatically.</p>}
        {trucks.length === 0 && (
          <div className="mt-5 rounded-xl border-2 border-dashed border-slate-400 p-8 text-center text-sm font-medium text-slate-700">
            <Icon name="truck" size={28} className="mx-auto mb-3 text-slate-700" />
            No trucks found. Add trucks from Admin Panel.
          </div>
        )}
      </section>
    </div>
  );
}
