"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Icon from "@/app/components/Icon";

export default function NewTruckPage() {
  const router = useRouter();

  const [truck, setTruck] = useState({
    truck_number: "",
    truck_name: "",
    plate_number: "",
    vin: "",
    insurance_number: "",
    insurance_expiration: "",
    registration_expiration: "",
    inspection_expiration: "",
    notes: "",
  });

  function updateField(field: string, value: string) {
    setTruck({ ...truck, [field]: value });
  }

  async function saveTruck() {
    const password = prompt("Enter admin password:");
    if (!password) return;

    const res = await fetch("/api/admin/add-truck", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password, truck }),
    });

    const result = await res.json();

    if (!res.ok) {
      alert(result.error || "Error adding truck");
      return;
    }

    alert("Truck added successfully!");
    router.push("/admin/trucks");
  }

  return (
    <div className="bw-page">
      <Link href="/admin/trucks" className="bw-btn bw-btn-ghost mb-6">
        <Icon name="arrow-left" size={18} /> Back to Trucks
      </Link>
      <div className="mb-7">
        <p className="bw-eyebrow mb-2">Fleet management</p>
        <h1 className="bw-heading">Add New Truck</h1>
        <p className="bw-subtitle mt-2">Truck details, documentation and renewal dates.</p>
      </div>
      <div className="bw-panel max-w-4xl overflow-hidden">
        <div className="border-b border-slate-100 p-5 sm:p-7">
          <h2 className="mb-6 flex items-center gap-2 text-base font-semibold text-slate-900"><Icon name="truck" size={20} className="text-emerald-700" /> Truck information</h2>
          <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Truck number</span>
                <input type="number" value={truck.truck_number} onChange={(e) => updateField("truck_number", e.target.value)} placeholder="Truck Number" className="bw-input w-full" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Truck name</span>
                <input type="text" value={truck.truck_name} onChange={(e) => updateField("truck_name", e.target.value)} placeholder="Truck Name" className="bw-input w-full" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Plate number</span>
                <input type="text" value={truck.plate_number} onChange={(e) => updateField("plate_number", e.target.value)} placeholder="Plate Number" className="bw-input w-full" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">VIN</span>
                <input type="text" value={truck.vin} onChange={(e) => updateField("vin", e.target.value)} placeholder="VIN" className="bw-input w-full" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Insurance number</span>
                <input type="text" value={truck.insurance_number} onChange={(e) => updateField("insurance_number", e.target.value)} placeholder="Insurance Number" className="bw-input w-full" />
              </label>
          </div>
        </div>
        <div className="border-b border-slate-100 p-5 sm:p-7">
          <h2 className="mb-6 flex items-center gap-2 text-base font-semibold text-slate-900"><Icon name="calendar" size={20} className="text-emerald-700" /> Document expiration dates</h2>
          <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Insurance expiration</span>
                <input type="date" value={truck.insurance_expiration} onChange={(e) => updateField("insurance_expiration", e.target.value)} className="bw-input w-full" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Registration expiration</span>
                <input type="date" value={truck.registration_expiration} onChange={(e) => updateField("registration_expiration", e.target.value)} className="bw-input w-full" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Inspection expiration</span>
                <input type="date" value={truck.inspection_expiration} onChange={(e) => updateField("inspection_expiration", e.target.value)} className="bw-input w-full" />
              </label>
          </div>
        </div>
        <div className="p-5 sm:p-7">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">Notes</span>
            <textarea value={truck.notes} onChange={(e) => updateField("notes", e.target.value)} placeholder="Notes" className="bw-input min-h-32 w-full resize-y" />
          </label>
          <div className="mt-6 flex justify-end">
            <button onClick={saveTruck} className="bw-btn bw-btn-primary w-full sm:w-auto">
              <Icon name="save" size={18} /> Add Truck
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
