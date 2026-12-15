"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/app/components/Icon";

type Worker = {
  id: string;
  name: string;
  active: boolean;
  created_at: string;
};

export default function AdminWorkersPage() {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    loadWorkers();
  }, []);

  async function loadWorkers() {
    const res = await fetch("/api/admin/workers");
    const data = await res.json();

    if (!res.ok) {
      alert(data.error || "Error loading workers");
      return;
    }

    setWorkers(data.workers || []);
  }

  async function addWorker() {
    const password = prompt("Enter admin password:");
    if (!password) return;

    if (!newName.trim()) {
      alert("Enter worker name");
      return;
    }

    const res = await fetch("/api/admin/workers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        password,
        name: newName.trim(),
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.error || "Error adding worker");
      return;
    }

    setNewName("");
    loadWorkers();
  }

  async function toggleWorker(worker: Worker) {
    const password = prompt("Enter admin password:");
    if (!password) return;

    const res = await fetch("/api/admin/workers", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        password,
        id: worker.id,
        active: !worker.active,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.error || "Error updating worker");
      return;
    }

    loadWorkers();
  }

  return (
    <div className="bw-page">
      <Link href="/admin/dashboard" className="bw-btn bw-btn-ghost mb-6">
        <Icon name="arrow-left" size={18} /> Back to Admin
      </Link>
      <div className="mb-7">
        <p className="bw-eyebrow mb-2">Team management</p>
        <h1 className="bw-heading">Manage Workers</h1>
        <p className="bw-subtitle mt-2">Manage your team and who appears on the staff schedule.</p>
      </div>

      <div className="bw-panel mb-6 p-5 sm:p-6">
        <label htmlFor="worker-name" className="mb-3 block text-sm font-semibold text-slate-700">Add a team member</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="worker-name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Worker name"
            className="bw-input min-w-0 flex-1"
          />
          <button onClick={addWorker} className="bw-btn bw-btn-primary">
            <Icon name="plus" size={18} /> Add Worker
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {workers.map((worker) => (
          <div key={worker.id} className="bw-panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <div className="bw-icon-tile shrink-0"><Icon name="users" size={22} /></div>
              <div className="min-w-0">
                <p className="break-words text-lg font-semibold text-slate-900">{worker.name}</p>
                <p className={worker.active ? "mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700" : "mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-red-700"}>
                  <Icon name={worker.active ? "check" : "minus"} size={14} />
                  {worker.active ? "Active" : "Inactive"}
                </p>
              </div>
            </div>
            <button onClick={() => toggleWorker(worker)} className={worker.active ? "bw-btn bw-btn-danger shrink-0" : "bw-btn bw-btn-primary shrink-0"}>
              <Icon name={worker.active ? "minus" : "check"} size={17} />
              {worker.active ? "Remove from Schedule" : "Activate"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
