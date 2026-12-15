"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Icon from "@/app/components/Icon";

type Worker = {
  id: string;
  name: string;
};

type Entry = {
  id: string;
  worker_id: string;
  work_date: string;
  day_name: string;
  bag_count: number;
  edited_by?: string;
  created_at: string;
};

export default function StaffSchedulePage() {
  const [date, setDate] = useState("");
  const [dayName, setDayName] = useState("");
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [editMode, setEditMode] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [managerName, setManagerName] = useState("");
  const [savingWorkerId, setSavingWorkerId] = useState<string | null>(null);
  const [draftCounts, setDraftCounts] = useState<Record<string, string>>({});

  useEffect(() => {
    setManagerName(localStorage.getItem("managerName") || "");
    loadSchedule();
  }, []);

  async function loadSchedule() {
    const res = await fetch("/api/admin/workers-schedule");
    const data = await res.json();

    if (!res.ok) {
      alert(data.error || "Error loading schedule");
      return;
    }

    setDate(data.date);
    setDayName(data.dayName);
    setWorkers(data.workers || []);
    setEntries(data.entries || []);
  }

  async function startEdit() {
    const code = prompt("Enter 4 digit passcode:");
    if (!code) return;

    try {
      const response = await fetch("/api/staff-pin", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: code }),
      });
      if (!response.ok) {
        const result = await response.json();
        alert(result.error || "Wrong PIN");
        return;
      }
      setPasscode(code);
      setEditMode(true);
    } catch {
      alert("Could not verify PIN. Try again.");
    }
  }

  function lockSchedule() {
    setPasscode("");
    setEditMode(false);
    setDraftCounts({});
  }

  function getEntriesForWorker(workerId: string) {
    return entries.filter((entry) => entry.worker_id === workerId);
  }

  function getWorkerTotal(workerId: string) {
    return getEntriesForWorker(workerId).reduce(
      (sum, entry) => sum + Number(entry.bag_count || 0),
      0
    );
  }

  const totalBagsToday = useMemo(() => {
    return entries.reduce((sum, entry) => sum + Number(entry.bag_count || 0), 0);
  }, [entries]);

  async function addEntry(workerId: string) {
    const value = draftCounts[workerId];

    if (!value || Number(value) <= 0) {
      alert("Enter bag count first.");
      return;
    }

    if (!passcode) {
      alert("Wrong passcode. Press EDIT again.");
      setEditMode(false);
      setPasscode("");
      return;
    }

    setSavingWorkerId(workerId);

    try {
      const res = await fetch("/api/admin/workers-schedule", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          passcode,
          workerId,
          bagCount: value,
          managerName,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Error saving entry");
        setSavingWorkerId(null);
        return;
      }

      setDraftCounts((prev) => ({ ...prev, [workerId]: "" }));
      await loadSchedule();
    } catch (error) {
      console.error(error);
      alert("Something went wrong while saving.");
    } finally {
      setSavingWorkerId(null);
    }
  }

  function formatStamp(dateString: string) {
    const dateObj = new Date(dateString);

    return {
      date: dateObj.toLocaleDateString("en-US", {
        timeZone: "America/New_York",
        month: "2-digit",
        day: "2-digit",
      }),
      time: dateObj.toLocaleTimeString("en-US", {
        timeZone: "America/New_York",
        hour: "numeric",
        minute: "2-digit",
      }),
    };
  }

  return (
    <div className="bw-page">
      <div className="bw-section-header mb-7">
        <div>
          <Link href="/admin/dashboard" className="hidden text-emerald-700">
            <Icon name="arrow-left" size={18} /> Back to Admin
          </Link>
          <p className="bw-eyebrow mb-2">Daily team activity</p>
          <h1 className="bw-heading">Workers Bag Schedule</h1>
          <p className="bw-subtitle mt-2">Each cell is saved with automatic time stamp.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="border-r border-slate-200 pr-4 text-right">
            <Link href="/admin/dashboard" className="text-sm font-medium text-emerald-700 hover:underline">
              {dayName}
            </Link>
            <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{date}</p>
          </div>
          {!editMode ? (
            <button onClick={startEdit} className="bw-btn bw-btn-primary">
              <Icon name="edit" size={18} /> EDIT
            </button>
          ) : (
            <button onClick={lockSchedule} className="bw-btn bw-btn-secondary">
              <Icon name="lock" size={18} /> LOCK
            </button>
          )}
        </div>
      </div>

      <div className="bw-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="bw-table w-full min-w-[760px] text-left">
            <thead>
              <tr>
                <th scope="col" className="w-44 px-5 py-4">Name</th>
                <th scope="col" className="px-5 py-4">Bag Entries</th>
                <th scope="col" className="w-28 px-5 py-4 text-center">Total</th>
              </tr>
            </thead>
            <tbody>
              {workers.map((worker) => {
                const workerEntries = getEntriesForWorker(worker.id);
                const workerTotal = getWorkerTotal(worker.id);

                return (
                  <tr key={worker.id} className="border-t border-slate-100 bg-white">
                    <td className="px-5 py-6 align-top text-base font-semibold text-slate-900">{worker.name}</td>
                    <td className="px-5 py-5 align-top">
                      <div className="flex flex-wrap gap-2">
                        {workerEntries.map((entry) => {
                          const stamp = formatStamp(entry.created_at);
                          return (
                            <div key={entry.id} className="flex min-h-24 w-24 flex-col items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50/50 px-2 py-3">
                              <p className="text-2xl font-semibold tabular-nums text-emerald-950">{entry.bag_count}</p>
                              <p className="mt-1 text-[11px] text-slate-500">{stamp.date}</p>
                              <p className="text-[11px] text-slate-500">{stamp.time}</p>
                            </div>
                          );
                        })}
                        {editMode && (
                          <div className="flex min-h-24 w-32 flex-col gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-2">
                            <input
                              type="number"
                              inputMode="numeric"
                              value={draftCounts[worker.id] || ""}
                              onChange={(e) => setDraftCounts((prev) => ({ ...prev, [worker.id]: e.target.value }))}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  addEntry(worker.id);
                                }
                              }}
                              aria-label={worker.name + " bag count"}
                              className="bw-input w-full text-center text-xl font-semibold tabular-nums"
                              placeholder="0"
                              autoComplete="off"
                            />
                            <button onClick={() => addEntry(worker.id)} disabled={savingWorkerId === worker.id} className="bw-btn bw-btn-primary w-full">
                              <Icon name="plus" size={16} /> {savingWorkerId === worker.id ? "..." : "ADD"}
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="bg-emerald-50/40 px-5 py-6 text-center align-top">
                      <span className="text-2xl font-bold tabular-nums text-emerald-900">{workerTotal}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="bw-panel flex items-center gap-5 p-6">
          <div className="bw-icon-tile"><Icon name="bag" size={25} /></div>
          <div>
            <p className="text-sm font-medium text-slate-500">Total Bags Today</p>
            <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums text-slate-900">{totalBagsToday}</p>
          </div>
        </div>
        <div className="bw-panel flex items-center gap-5 p-6">
          <div className="bw-icon-tile"><Icon name={editMode ? "edit" : "lock"} size={25} /></div>
          <div>
            <p className="text-sm font-medium text-slate-500">Status</p>
            <p className="mt-1 text-lg font-semibold text-emerald-900">{editMode ? "EDIT MODE" : "LOCKED"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
