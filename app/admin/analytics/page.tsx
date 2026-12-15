"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/app/components/Icon";
import { supabase } from "@/lib/supabase";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

type Session = {
  id: string;
  truck_id: string | null;
  location_id?: string | null;
  location_name?: string | null;
  manager_name: string;
  total_bags: number;
  total_bottles: number;
  total_glass: number;
  total_trash: number;
  total_straight: number;
  total_case: number;
  created_at: string;
};

export default function AdminAnalyticsPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  async function loadAnalytics() {
    setLoading(true);

    const { data, error } = await supabase
      .from("truck_sessions")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      alert("Error loading analytics");
      setLoading(false);
      return;
    }

    setSessions(data || []);
    setLoading(false);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const monthAgo = new Date();
  monthAgo.setDate(monthAgo.getDate() - 30);

  const todaySessions = sessions.filter(
    (s) => new Date(s.created_at) >= today
  );

  const weekSessions = sessions.filter(
    (s) => new Date(s.created_at) >= weekAgo
  );

  const monthSessions = sessions.filter(
    (s) => new Date(s.created_at) >= monthAgo
  );

  function sum(rows: Session[], key: keyof Session) {
    return rows.reduce((total, s) => total + Number(s[key] || 0), 0);
  }

  function totalBags(rows: Session[]) {
    return rows.reduce((total, s) => total + Number(s.total_bags || 0), 0);
  }

  function getTruckName(session: Session) {
    if (session.location_id) return session.location_name || "Location";
    return session.truck_id === "CUSTOM"
      ? "Truck CUSTOM"
      : `Truck ${session.truck_id}`;
  }

  const chartMap: Record<string, any> = {};

  sessions.forEach((session) => {
    const date = new Date(session.created_at).toLocaleDateString();

    if (!chartMap[date]) {
      chartMap[date] = {
        date,
        total: 0,
      };
    }

    chartMap[date].total +=
      Number(session.total_bottles || 0) +
      Number(session.total_glass || 0) +
      Number(session.total_trash || 0) +
      Number(session.total_straight || 0) +
      Number(session.total_case || 0);
  });

  const chartData = Object.values(chartMap).reverse();

  function getBarColor(value: number) {
    if (value < 1000) return "#ef4444"; // red
    if (value < 5000) return "#facc15"; // yellow
    return "#22c55e"; // green
  }

  const topTrucks = Object.values(
    sessions.filter(s=>!s.location_id && s.truck_id !== null).reduce((acc: any, session) => {
      if (!acc[session.truck_id!]) {
        acc[session.truck_id!] = {
          truck_id: session.truck_id,
          trips: 0,
          bags: 0,
          bottles: 0,
          glass: 0,
          garbage: 0,
          straight: 0,
          case: 0,
          total: 0,
        };
      }

      acc[session.truck_id!].trips += 1;
      acc[session.truck_id!].bags += session.total_bags || 0;
      acc[session.truck_id!].bottles += session.total_bottles || 0;
      acc[session.truck_id!].glass += session.total_glass || 0;
      acc[session.truck_id!].garbage += session.total_trash || 0;
      acc[session.truck_id!].straight += session.total_straight || 0;
      acc[session.truck_id!].case += session.total_case || 0;

      acc[session.truck_id!].total =
        acc[session.truck_id!].bottles +
        acc[session.truck_id!].glass +
        acc[session.truck_id!].garbage +
        acc[session.truck_id!].straight +
        acc[session.truck_id!].case;

      return acc;
    }, {})
  )
    .sort((a: any, b: any) => b.total - a.total)
    .slice(0, 5);

  return (
    <div className="bw-page">
      <Link href="/admin/dashboard" className="bw-btn bw-btn-ghost mb-6">
        <Icon name="arrow-left" size={18} /> Back to Admin
      </Link>
      <div className="mb-7">
        <p className="bw-eyebrow mb-2">Business overview</p>
        <h1 className="bw-heading">Analytics</h1>
        <p className="bw-subtitle mt-2">Receiving activity, bottle counts and fleet performance.</p>
      </div>

      {loading ? (
        <div className="bw-panel p-8 text-slate-500">Loading...</div>
      ) : (
        <div className="space-y-6">
          <div className="bw-panel p-5 sm:p-7">
            <div className="bw-section-header mb-7">
              <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-900"><Icon name="activity" size={20} className="text-emerald-700" /> Daily Total Activity</h2>
              <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-500">
                <p className="flex items-center gap-1.5"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-red-500" /> Low</p>
                <p className="flex items-center gap-1.5"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-yellow-400" /> Medium</p>
                <p className="flex items-center gap-1.5"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-green-500" /> High</p>
              </div>
            </div>
            <div className="h-[300px] w-full sm:h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 6, right: 6, left: -16, bottom: 0 }}>
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: "#64746b", fontSize: 11 }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64746b", fontSize: 11 }} />
                  <Tooltip cursor={{ fill: "#f0f7f2" }} contentStyle={{ borderRadius: 12, border: "1px solid #dce8df", boxShadow: "0 8px 24px #123d2412", fontSize: 13 }} />
                  <Bar dataKey="total" name="Total Count" radius={[5, 5, 0, 0]}>
                    {chartData.map((entry: any, index) => (
                      <Cell key={"cell-" + index} fill={getBarColor(entry.total)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="bw-panel p-6">
              <p className="bw-eyebrow">Today</p>
              <div className="mt-5 flex items-start justify-between gap-3">
                <div><p className="text-3xl font-bold tracking-tight tabular-nums text-slate-900">{sum(todaySessions, "total_bottles")}</p><p className="mt-1 text-sm text-slate-500">Bottles</p></div>
                <div className="bw-icon-tile"><Icon name="bottle" size={23} /></div>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-4 text-sm">
                <div><dt className="text-slate-500">Glass</dt><dd className="mt-1 font-semibold tabular-nums">{sum(todaySessions, "total_glass")}</dd></div>
                <div><dt className="text-slate-500">Garbage</dt><dd className="mt-1 font-semibold tabular-nums">{sum(todaySessions, "total_trash")}</dd></div>
                <div><dt className="text-slate-500">Straight</dt><dd className="mt-1 font-semibold tabular-nums">{sum(todaySessions, "total_straight")}</dd></div>
                <div><dt className="text-slate-500">Case</dt><dd className="mt-1 font-semibold tabular-nums">{sum(todaySessions, "total_case")}</dd></div>
              </dl>
              <p className="mt-4 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900"><span>Bags</span><span className="font-semibold tabular-nums">{totalBags(todaySessions)}</span></p>
            </div>
            <div className="bw-panel p-6">
              <p className="bw-eyebrow">Last 7 Days</p>
              <div className="mt-5 flex items-start justify-between gap-3">
                <div><p className="text-3xl font-bold tracking-tight tabular-nums text-slate-900">{sum(weekSessions, "total_bottles")}</p><p className="mt-1 text-sm text-slate-500">Bottles</p></div>
                <div className="bw-icon-tile"><Icon name="bottle" size={23} /></div>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-4 text-sm">
                <div><dt className="text-slate-500">Glass</dt><dd className="mt-1 font-semibold tabular-nums">{sum(weekSessions, "total_glass")}</dd></div>
                <div><dt className="text-slate-500">Garbage</dt><dd className="mt-1 font-semibold tabular-nums">{sum(weekSessions, "total_trash")}</dd></div>
                <div><dt className="text-slate-500">Straight</dt><dd className="mt-1 font-semibold tabular-nums">{sum(weekSessions, "total_straight")}</dd></div>
                <div><dt className="text-slate-500">Case</dt><dd className="mt-1 font-semibold tabular-nums">{sum(weekSessions, "total_case")}</dd></div>
              </dl>
              <p className="mt-4 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900"><span>Bags</span><span className="font-semibold tabular-nums">{totalBags(weekSessions)}</span></p>
            </div>
            <div className="bw-panel p-6">
              <p className="bw-eyebrow">Last 30 Days</p>
              <div className="mt-5 flex items-start justify-between gap-3">
                <div><p className="text-3xl font-bold tracking-tight tabular-nums text-slate-900">{sum(monthSessions, "total_bottles")}</p><p className="mt-1 text-sm text-slate-500">Bottles</p></div>
                <div className="bw-icon-tile"><Icon name="bottle" size={23} /></div>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-4 text-sm">
                <div><dt className="text-slate-500">Glass</dt><dd className="mt-1 font-semibold tabular-nums">{sum(monthSessions, "total_glass")}</dd></div>
                <div><dt className="text-slate-500">Garbage</dt><dd className="mt-1 font-semibold tabular-nums">{sum(monthSessions, "total_trash")}</dd></div>
                <div><dt className="text-slate-500">Straight</dt><dd className="mt-1 font-semibold tabular-nums">{sum(monthSessions, "total_straight")}</dd></div>
                <div><dt className="text-slate-500">Case</dt><dd className="mt-1 font-semibold tabular-nums">{sum(monthSessions, "total_case")}</dd></div>
              </dl>
              <p className="mt-4 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900"><span>Bags</span><span className="font-semibold tabular-nums">{totalBags(monthSessions)}</span></p>
            </div>
          </div>

          <div className="bw-panel p-5 sm:p-7">
            <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-900"><Icon name="truck" size={20} className="text-emerald-700" /> Top Trucks</h2>
            {topTrucks.length === 0 ? (
              <p className="py-6 text-sm text-slate-500">No data yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {topTrucks.map((truck: any, index) => (
                  <div key={truck.truck_id} className="py-5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-sm font-bold text-emerald-800">{index + 1}</span>
                        <div><p className="font-semibold text-slate-900">Truck {truck.truck_id}</p><p className="mt-1 text-xs text-slate-500">Trips: {truck.trips}</p></div>
                      </div>
                      <div className="text-right"><p className="text-xs text-slate-500">Total</p><p className="mt-1 text-xl font-bold tabular-nums text-emerald-900">{truck.total}</p></div>
                    </div>
                    <dl className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 px-4 py-3 text-xs sm:grid-cols-6">
                      <div><dt className="text-slate-500">Bags</dt><dd className="mt-1 font-semibold tabular-nums">{truck.bags}</dd></div>
                      <div><dt className="text-slate-500">Bottles</dt><dd className="mt-1 font-semibold tabular-nums">{truck.bottles}</dd></div>
                      <div><dt className="text-slate-500">Glass</dt><dd className="mt-1 font-semibold tabular-nums">{truck.glass}</dd></div>
                      <div><dt className="text-slate-500">Garbage</dt><dd className="mt-1 font-semibold tabular-nums">{truck.garbage}</dd></div>
                      <div><dt className="text-slate-500">Straight</dt><dd className="mt-1 font-semibold tabular-nums">{truck.straight}</dd></div>
                      <div><dt className="text-slate-500">Case</dt><dd className="mt-1 font-semibold tabular-nums">{truck.case}</dd></div>
                    </dl>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bw-panel p-5 sm:p-7">
            <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-900"><Icon name="file" size={20} className="text-emerald-700" /> Recent Reports</h2>
            <div className="divide-y divide-slate-100">
              {sessions.slice(0, 10).map((session) => (
                <div key={session.id} className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{getTruckName(session)}</p>
                    <p className="mt-1 text-xs text-slate-500">{new Date(session.created_at).toLocaleString()}</p>
                    <p className="mt-1 text-xs text-slate-500">Manager: {session.manager_name}</p>
                  </div>
                  <dl className="grid grid-cols-3 gap-x-5 gap-y-3 text-xs sm:grid-cols-6">
                    <div><dt className="text-slate-500">Bags</dt><dd className="mt-1 font-semibold tabular-nums">{session.total_bags}</dd></div>
                    <div><dt className="text-slate-500">Bottles</dt><dd className="mt-1 font-semibold tabular-nums">{session.total_bottles}</dd></div>
                    <div><dt className="text-slate-500">Glass</dt><dd className="mt-1 font-semibold tabular-nums">{session.total_glass}</dd></div>
                    <div><dt className="text-slate-500">Garbage</dt><dd className="mt-1 font-semibold tabular-nums">{session.total_trash}</dd></div>
                    <div><dt className="text-slate-500">Straight</dt><dd className="mt-1 font-semibold tabular-nums">{session.total_straight}</dd></div>
                    <div><dt className="text-slate-500">Case</dt><dd className="mt-1 font-semibold tabular-nums">{session.total_case}</dd></div>
                  </dl>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
