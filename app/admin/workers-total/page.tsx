"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/app/components/Icon";

type DayDate = {
  name: string;
  short: string;
  date: string;
};

type WeeklyRow = {
  worker_id: string;
  name: string;
  active: boolean;
  totals: Record<string, number>;
  total: number;
};

export default function WorkersTotalPage() {
  const [weekStart, setWeekStart] = useState("");
  const [weekEnd, setWeekEnd] = useState("");
  const [dayDates, setDayDates] = useState<DayDate[]>([]);
  const [rows, setRows] = useState<WeeklyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadWeekly();
  }, []);

  async function loadWeekly() {
    setLoading(true);

    const res = await fetch("/api/admin/workers-weekly");
    const data = await res.json();

    if (!res.ok) {
      alert(data.error || "Error loading weekly total");
      setLoading(false);
      return;
    }

    setWeekStart(data.weekStart);
    setWeekEnd(data.weekEnd);
    setDayDates(data.dayDates || []);
    setRows(data.rows || []);
    setLoading(false);
  }

  async function startEdit() {
    const password = prompt("Enter 4 digit passcode:");
    if (!password) return;
    try {
      const response = await fetch("/api/staff-pin", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: password }),
      });
      if (!response.ok) {
        const result = await response.json();
        alert(result.error || "Wrong PIN");
        return;
      }
      setAdminPassword(password);
      setEditMode(true);
    } catch {
      alert("Could not verify PIN. Try again.");
    }
  }

  function lockEdit() {
    setAdminPassword("");
    setEditMode(false);
    loadWeekly();
  }

  function updateCell(workerId: string, dayName: string, value: string) {
    setRows((prev) =>
      prev.map((row) => {
        if (row.worker_id !== workerId) return row;

        const newTotals = {
          ...row.totals,
          [dayName]: Number(value || 0),
        };

        const newTotal = dayDates.reduce(
          (sum, day) => sum + Number(newTotals[day.name] || 0),
          0
        );

        return {
          ...row,
          totals: newTotals,
          total: newTotal,
        };
      })
    );
  }

  async function saveCell(row: WeeklyRow, day: DayDate) {
    const res = await fetch("/api/admin/workers-weekly", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        password: adminPassword,
        workerId: row.worker_id,
        workDate: day.date,
        dayName: day.name,
        bagCount: row.totals?.[day.name] || 0,
        managerName: "Admin",
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Error saving");
    }
  }

  async function saveAllChanges() {
    if (!adminPassword) {
      alert("Wrong password. Press Admin Edit again.");
      setEditMode(false);
      setAdminPassword("");
      return;
    }

    setSaving(true);

    try {
      for (const row of rows) {
        for (const day of dayDates) {
          await saveCell(row, day);
        }
      }

      alert("Weekly schedule updated!");
      setEditMode(false);
      setAdminPassword("");
      await loadWeekly();
    } catch (error: any) {
      alert(error.message || "Something went wrong while saving.");
    } finally {
      setSaving(false);
    }
  }

  const grandTotal = rows.reduce((sum, row) => sum + Number(row.total || 0), 0);

  return (
    <div className="bw-page">
      <div className="bw-section-header mb-6">
        <Link href="/admin/dashboard" className="bw-btn bw-btn-ghost">
          <Icon name="arrow-left" size={18} /> Back to Admin
        </Link>
        <div className="flex flex-wrap gap-2">
          {!editMode ? (
            <button onClick={startEdit} className="bw-btn bw-btn-primary">
              <Icon name="edit" size={18} /> Admin Edit
            </button>
          ) : (
            <>
              <button onClick={saveAllChanges} disabled={saving} className="bw-btn bw-btn-primary">
                <Icon name="save" size={18} /> {saving ? "Saving..." : "Save Changes"}
              </button>
              <button onClick={lockEdit} disabled={saving} className="bw-btn bw-btn-secondary">
                <Icon name="lock" size={18} /> Lock
              </button>
            </>
          )}
        </div>
      </div>

      <div className="bw-section-header mb-7">
        <div>
          <p className="bw-eyebrow mb-2">Team activity</p>
          <h1 className="bw-heading">Workers Total Schedule</h1>
          <p className="bw-subtitle mt-2">Weekly bag totals by worker</p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-white px-4 py-3">
          <Icon name="calendar" size={20} className="text-emerald-700" />
          <div>
            <p className="text-xs font-medium text-slate-500">From / To</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">{weekStart} to {weekEnd}</p>
          </div>
        </div>
      </div>

      <div className="bw-panel overflow-hidden">
        {loading ? (
          <p className="p-8 text-slate-500">Loading...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="bw-table w-full min-w-[820px] text-left">
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 z-10 bg-emerald-50 px-5 py-4">Name</th>
                  {dayDates.map((day) => (
                    <th key={day.name} scope="col" className="px-3 py-4 text-center">{day.short}</th>
                  ))}
                  <th scope="col" className="bg-emerald-100 px-4 py-4 text-center text-emerald-900">Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.worker_id} className="border-t border-slate-100">
                    <td className="sticky left-0 z-10 bg-white px-5 py-5 font-semibold text-slate-900">
                      {row.name}
                      {!row.active && <span className="mt-1 block text-[10px] font-semibold tracking-wide text-red-700">INACTIVE</span>}
                    </td>
                    {dayDates.map((day) => (
                      <td key={day.name} className="px-3 py-4 text-center">
                        <div className="rounded-lg bg-slate-50 px-2 py-3">
                          {editMode ? (
                            <input
                              type="number"
                              value={row.totals?.[day.name] || 0}
                              onChange={(e) => updateCell(row.worker_id, day.name, e.target.value)}
                              aria-label={row.name + ", " + day.short + " bag count"}
                              className="bw-input w-full min-w-16 text-center font-semibold tabular-nums"
                            />
                          ) : (
                            <p className="text-lg font-semibold tabular-nums text-slate-700">{row.totals?.[day.name] || 0}</p>
                          )}
                        </div>
                      </td>
                    ))}
                    <td className="bg-emerald-50 px-4 py-4 text-center">
                      <p className="text-xl font-bold tabular-nums text-emerald-900">{row.total || 0}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-emerald-100 bg-emerald-50/50">
                  <td className="sticky left-0 z-10 bg-emerald-50 px-5 py-5 text-sm font-bold text-emerald-950">Grand Total</td>
                  {dayDates.map((day) => {
                    const dayTotal = rows.reduce(
                      (sum, row) => sum + Number(row.totals?.[day.name] || 0),
                      0
                    );
                    return (
                      <td key={day.name} className="px-3 py-5 text-center">
                        <p className="text-lg font-bold tabular-nums text-slate-800">{dayTotal}</p>
                      </td>
                    );
                  })}
                  <td className="bg-emerald-100 px-4 py-5 text-center">
                    <p className="text-2xl font-bold tabular-nums text-emerald-950">{grandTotal}</p>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
