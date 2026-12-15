"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import Icon from "@/app/components/Icon";

export default function TruckInfoPage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);

  const [truck, setTruck] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loggedIn = localStorage.getItem("managerLoggedIn");
    const name = localStorage.getItem("managerName");

    if (!loggedIn || !name) {
      router.push("/");
      return;
    }

    loadTruck();
  }, [router]);

  async function loadTruck() {
    const { data, error } = await supabase
      .from("trucks")
      .select("*")
      .eq("truck_number", id)
      .maybeSingle();

    if (error) {
      console.error(error);
      setLoading(false);
      return;
    }

    setTruck(data);
    setLoading(false);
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

  function getStatus(dateString?: string) {
    const days = getDaysLeft(dateString);

    if (days === null) {
      return {
        text: "Not added",
        className: "bg-gray-100 text-gray-600 border-gray-300",
      };
    }

    if (days < 0) {
      return {
        text: "Expired",
        className: "bg-red-100 text-red-700 border-red-300",
      };
    }

    if (days === 0) {
      return {
        text: "Expires today",
        className: "bg-red-100 text-red-700 border-red-300",
      };
    }

    if (days <= 7) {
      return {
        text: `Expiring soon (${days} days left)`,
        className: "bg-red-100 text-red-700 border-red-300",
      };
    }

    if (days <= 30) {
      return {
        text: `Expiring soon (${days} days left)`,
        className: "bg-yellow-100 text-yellow-700 border-yellow-300",
      };
    }

    return {
      text: "OK",
      className: "bg-green-100 text-green-700 border-green-300",
    };
  }

  function InfoRow({
    label,
    value,
    date,
  }: {
    label: string;
    value: string;
    date?: boolean;
  }) {
    const status = date ? getStatus(value) : null;

    return (
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:p-5">
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
          <p className="break-words text-lg font-semibold text-emerald-950">{value || "Not added"}</p>
        </div>

        {date && (
          <span
            className={`inline-flex w-fit shrink-0 items-center rounded-lg border px-3 py-1.5 text-xs font-semibold ${status?.className}`}
          >
            {status?.text}
          </span>
        )}
      </div>
    );
  }

  if (loading) return <div className="bw-page"><div className="bw-panel flex items-center gap-2 p-6 text-slate-500" role="status"><Icon name="refresh" size={18} /> Loading...</div></div>;

  if (!truck) {
    return (
      <div className="bw-page">
        <Link href="/dashboard" className="bw-btn bw-btn-ghost">
          <Icon name="arrow-left" size={17} /> Back to Dashboard
        </Link>

        <h1 className="bw-heading mt-6">Truck info not found</h1>
        <p className="text-gray-600 mt-2">
          Admin paneldan Truck #{id} information qo‘shing.
        </p>
      </div>
    );
  }

  return (
    <div className="bw-page">
      <Link href="/dashboard" className="bw-btn bw-btn-ghost mb-5">
        <Icon name="arrow-left" size={17} /> Back to Dashboard
      </Link>
      <div className="bw-section-header mb-7">
        <div className="flex items-start gap-3">
          <span className="bw-icon-tile shrink-0"><Icon name="truck" size={24} /></span>
          <div>
            <p className="bw-eyebrow mb-2">Truck information</p>
            <h1 className="bw-heading break-words">{truck.truck_name}</h1>
            <p className="bw-subtitle mt-2">Vehicle details and document expiration dates.</p>
          </div>
        </div>
        <span className="bw-badge">Truck #{truck.truck_number}</span>
      </div>
      <div className="bw-panel p-4 sm:p-6">
        <div className="mb-5 flex items-center gap-2">
          <Icon name="file" size={19} className="text-emerald-700" />
          <h2 className="text-lg font-semibold text-emerald-950">Document details</h2>
        </div>
        <div className="space-y-3">
          <InfoRow label="Truck Number" value={String(truck.truck_number)} />
          <InfoRow label="Plate" value={truck.plate_number} />
          <InfoRow label="VIN" value={truck.vin} />
          <InfoRow label="Insurance Number" value={truck.insurance_number} />
          <InfoRow label="Insurance Expiration" value={truck.insurance_expiration} date />
          <InfoRow label="Registration Expiration" value={truck.registration_expiration} date />
          <InfoRow label="Inspection Expiration" value={truck.inspection_expiration} date />
          <InfoRow label="NVT Tax Expiration" value={truck.nvt_tax_expiration} date />
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4 sm:p-5">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-800"><Icon name="clipboard" size={15} /> Notes</p>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600">{truck.notes || "No notes"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
