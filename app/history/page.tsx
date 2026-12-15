"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/app/components/Icon";
import { locationLabel } from "@/lib/receivingBranches";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function HistoryPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<any[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const loggedIn = localStorage.getItem("managerLoggedIn");

    if (!loggedIn) {
      router.push("/");
      return;
    }

    loadHistory();
  }, [router]);

  async function loadHistory() {
    const { data, error } = await supabase
      .from("truck_sessions")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      alert("Error loading history");
      return;
    }

    setSessions(data || []);
  }

  async function deleteReport(id: string) {
    const password = prompt("Enter admin password to delete:");
    if (!password) return;

    const confirmDelete = confirm("Are you sure you want to delete this report?");
    if (!confirmDelete) return;

    setDeletingId(id);

    try {
      const res = await fetch("/api/admin/delete-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          password,
          id,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        alert(result.error || "Error deleting report");
        setDeletingId(null);
        return;
      }

      alert("Report deleted successfully!");
      loadHistory();
    } catch (error) {
      console.error(error);
      alert("Something went wrong while deleting.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="bw-page">
      <Link href="/dashboard" className="bw-btn bw-btn-ghost mb-5">
        <Icon name="arrow-left" size={17} /> Back to Dashboard
      </Link>
      <div className="bw-section-header mb-7">
        <div>
          <p className="bw-eyebrow mb-2">Receiving records</p>
          <h1 className="bw-heading">History</h1>
          <p className="bw-subtitle mt-2">Review receiving reports and their item counts.</p>
        </div>
        <span className="bw-icon-tile"><Icon name="history" size={24} /></span>
      </div>

      {sessions.length === 0 ? (
        <div className="bw-panel py-14 text-center">
          <Icon name="file" size={32} className="mx-auto mb-4 text-emerald-600" />
          <p className="font-semibold text-emerald-950">No history yet.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {sessions.map((session) => (
            <article key={session.id} className="bw-panel p-4 sm:p-6">
              <div className="flex flex-col justify-between gap-4 md:flex-row">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="bw-icon-tile shrink-0"><Icon name={session.is_custom_truck ? "users" : "truck"} size={22} /></span>
                  <div className="min-w-0">
                    <h2 className="break-words text-lg font-semibold text-emerald-950">
                      {session.is_custom_truck
                        ? `Customer: ${session.customer_name || "N/A"}`
                        : `Truck #${session.truck_id}`}
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1.5"><Icon name="users" size={15} /> Manager: <span className="font-medium text-slate-700">{session.manager_name}</span></span>
                      <span className="inline-flex items-center gap-1.5"><Icon name="map-pin" size={15} /> Location: <span className="font-semibold text-emerald-950">{locationLabel(session.receiving_branch, session.receiving_branch_source)}</span></span>
                      <span className="inline-flex items-center gap-1.5"><Icon name="clock" size={15} /> Arrival: <span className="font-medium text-slate-700">{session.arrival_time}</span></span>
                    </div>
                  </div>
                </div>
                <p className="flex shrink-0 items-start gap-1.5 text-xs text-slate-500">
                  <Icon name="calendar" size={15} /> {new Date(session.created_at).toLocaleString()}
                </p>
              </div>
              {session.notes && (
                <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-800"><Icon name="clipboard" size={14} /> Notes</p>
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600">{session.notes}</p>
                </div>
              )}
              <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-5">
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-emerald-800"><Icon name="bottle" size={18} /> Bottles</p>
                  <p className="text-2xl font-semibold tabular-nums text-emerald-950">{session.total_bottles || 0}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-500"><Icon name="bottle" size={15} /> Glass</p>
                  <p className="text-2xl font-semibold tabular-nums text-slate-900">{session.total_glass || 0}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-500"><Icon name="trash" size={15} /> GARBAGE</p>
                  <p className="text-2xl font-semibold tabular-nums text-slate-900">{session.total_trash || 0}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-500"><Icon name="check" size={15} /> STRAIGHT</p>
                  <p className="text-2xl font-semibold tabular-nums text-slate-900">{session.total_straight || 0}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-500"><Icon name="layers" size={15} /> Case</p>
                  <p className="text-2xl font-semibold tabular-nums text-slate-900">{session.total_case || 0}</p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                <p className="text-sm text-slate-500">Total rows <span className="ml-1 font-semibold text-emerald-950">{session.total_bags || 0}</span></p>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/reports/${session.id}`} className="bw-btn bw-btn-primary"><Icon name="file" size={17} /> View Report</Link>
                  <Link href={`/reports/${session.id}`} className="bw-btn bw-btn-secondary"><Icon name="edit" size={17} /> Admin Edit</Link>
                  <button onClick={() => deleteReport(session.id)} disabled={deletingId === session.id} className="bw-btn bw-btn-danger">
                    <Icon name="trash" size={17} /> {deletingId === session.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
