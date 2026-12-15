"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/app/components/Icon";
import { supabase } from "@/lib/supabase";

type Truck = {
  id: string;
  truck_number: number;
  truck_name: string;
  plate_number: string;
  vin: string;
};

export default function AdminTrucksPage() {
  const [trucks, setTrucks] = useState<Truck[]>([]);

  useEffect(() => {
    loadTrucks();
  }, []);

  async function loadTrucks() {
    const { data, error } = await supabase
      .from("trucks")
      .select("*")
      .order("truck_number", { ascending: true });

    if (error) {
      alert("Error loading trucks");
      return;
    }

    setTrucks(data || []);
  }

  async function deleteTruck(id: string, name: string) {
    const confirmDelete = confirm(`Delete ${name}?`);
    if (!confirmDelete) return;

    const password = prompt("Enter admin password:");
    if (!password) return;

    const res = await fetch("/api/admin/delete-truck", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password, id }),
    });

    const result = await res.json();

    if (!res.ok) {
      alert(result.error || "Error deleting truck");
      return;
    }

    alert("Truck deleted successfully!");
    loadTrucks();
  }

  return (
    <div className="bw-page">
      <div className="bw-section-header mb-6">
        <Link href="/admin/dashboard" className="bw-btn bw-btn-ghost">
          <Icon name="arrow-left" size={18} /> Back to Admin
        </Link>
        <Link href="/" className="bw-btn bw-btn-ghost">
          <Icon name="dashboard" size={18} /> View Main Dashboard
        </Link>
      </div>

      <div className="bw-section-header mb-7">
        <div>
          <p className="bw-eyebrow mb-2">Fleet management</p>
          <h1 className="bw-heading">Manage Trucks</h1>
          <p className="bw-subtitle mt-2">Keep your truck information and documents up to date.</p>
        </div>
        <Link href="/admin/trucks/new" className="bw-btn bw-btn-primary">
          <Icon name="plus" size={18} /> Add New Truck
        </Link>
      </div>

      {trucks.length === 0 ? (
        <div className="bw-panel p-10 text-center">
          <div className="bw-icon-tile mx-auto mb-4"><Icon name="truck" size={24} /></div>
          <p className="font-semibold text-slate-700">No trucks found.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {trucks.map((truck) => (
            <div key={truck.id} className="bw-panel flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex min-w-0 items-start gap-4">
                <div className="bw-icon-tile shrink-0"><Icon name="truck" size={23} /></div>
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold tracking-tight text-slate-900">{truck.truck_name}</h2>
                  <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                    <div><dt className="inline text-slate-500">Plate: </dt><dd className="inline font-medium text-slate-700">{truck.plate_number}</dd></div>
                    <div className="min-w-0 break-all"><dt className="inline text-slate-500">VIN: </dt><dd className="inline font-mono text-xs text-slate-700">{truck.vin}</dd></div>
                  </dl>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Link href={"/admin/trucks/" + truck.id + "/edit"} className="bw-btn bw-btn-secondary flex-1 sm:flex-none">
                  <Icon name="edit" size={17} /> Edit
                </Link>
                <button onClick={() => deleteTruck(truck.id, truck.truck_name)} className="bw-btn bw-btn-danger flex-1 sm:flex-none">
                  <Icon name="trash" size={17} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
