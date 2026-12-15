"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Icon from "@/app/components/Icon";
import { reportTitle } from "@/lib/receivingLocations";
import jsPDF from "jspdf";
import { supabase } from "@/lib/supabase";

type CountType = "bottle" | "glass" | "garbich" | "straight" | "case";

const countIcons = { bottle: "bottle", glass: "bottle", garbich: "trash", straight: "check", case: "layers" } as const;

export default function ReportPage() {
  const params = useParams();
  const id = params.id as string;

  const [session, setSession] = useState<any>(null);
  const [bags, setBags] = useState<any[]>([]);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadReport();
  }, []);

  async function loadReport() {
    setLoading(true);

    const { data: sessionData, error: sessionError } = await supabase
      .from("truck_sessions")
      .select("*")
      .eq("id", id)
      .single();

    if (sessionError) {
      alert("Error loading report");
      setLoading(false);
      return;
    }

    const { data: bagData, error: bagError } = await supabase
      .from("bag_counts")
      .select("*")
      .eq("session_id", id)
      .order("bag_number", { ascending: true });

    if (bagError) {
      alert("Error loading bag counts");
      setLoading(false);
      return;
    }

    setSession(sessionData);
    setNotes(sessionData.notes || "");
    setBags(bagData || []);
    setLoading(false);
  }

  function printInvoice() {
    window.print();
  }

  function getItemTypeAndCount(bag: any) {
    if ((bag.bottle_count || 0) > 0) {
      return { type: "Bottle", count: bag.bottle_count };
    }

    if ((bag.glass_count || 0) > 0) {
      return { type: "Glass", count: bag.glass_count };
    }

    if ((bag.trash_count || 0) > 0) {
      return { type: "GARBAGE", count: bag.trash_count };
    }

    if ((bag.straight_count || 0) > 0) {
      return { type: "STRAIGHT", count: bag.straight_count };
    }

    if ((bag.case_count || 0) > 0) {
      return { type: "Case", count: bag.case_count };
    }

    return { type: "Empty", count: 0 };
  }

  function getBagType(bag: any): CountType {
    if ((bag.glass_count || 0) > 0) return "glass";
    if ((bag.trash_count || 0) > 0) return "garbich";
    if ((bag.straight_count || 0) > 0) return "straight";
    if ((bag.case_count || 0) > 0) return "case";
    return "bottle";
  }

  function getBagCount(bag: any) {
    return (
      bag.bottle_count ||
      bag.glass_count ||
      bag.trash_count ||
      bag.straight_count ||
      bag.case_count ||
      0
    );
  }

  function updateBagType(index: number, type: CountType) {
    setBags((prev) => {
      const next = [...prev];
      const count = getBagCount(next[index]);

      next[index] = {
        ...next[index],
        bottle_count: type === "bottle" ? count : 0,
        glass_count: type === "glass" ? count : 0,
        trash_count: type === "garbich" ? count : 0,
        straight_count: type === "straight" ? count : 0,
        case_count: type === "case" ? count : 0,
      };

      return next;
    });
  }

  function updateBagCount(index: number, value: string) {
    setBags((prev) => {
      const next = [...prev];
      const type = getBagType(next[index]);
      const count = Number(value || 0);

      next[index] = {
        ...next[index],
        bottle_count: type === "bottle" ? count : 0,
        glass_count: type === "glass" ? count : 0,
        trash_count: type === "garbich" ? count : 0,
        straight_count: type === "straight" ? count : 0,
        case_count: type === "case" ? count : 0,
      };

      return next;
    });
  }

  function startEdit() {
    const password = prompt("Enter admin password:");
    if (!password) return;

    localStorage.setItem("reportEditPassword", password);
    setEditMode(true);
  }

  async function saveChanges() {
    const password = localStorage.getItem("reportEditPassword");

    if (!password) {
      alert("Admin password missing");
      return;
    }

    setSaving(true);

    try {
      const res = await fetch("/api/admin/update-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          password,
          sessionId: id,
          bags,
          notes,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        alert(result.error || "Error updating report");
        setSaving(false);
        return;
      }

      alert("Report updated successfully!");
      setEditMode(false);
      localStorage.removeItem("reportEditPassword");
      loadReport();
    } catch (error) {
      console.error(error);
      alert("Something went wrong while updating.");
    } finally {
      setSaving(false);
    }
  }

  function downloadPDF() {
    if (!session) return;

    const pdf = new jsPDF();

    pdf.setFontSize(22);
    pdf.text("BOTTLE WORLD", 20, 20);

    pdf.setFontSize(14);
    pdf.text("Receiving Report", 20, 30);

    pdf.setFontSize(12);

    const titleLines = pdf.splitTextToSize(reportTitle(session),170);
    pdf.text(titleLines,20,45);
    let y = 45 + titleLines.length * 7 + 3;
    pdf.text(`Manager: ${session.manager_name}`,20,y); y+=10;
    pdf.text(`Arrival Time: ${session.arrival_time}`,20,y); y+=10;
    pdf.text(`Date: ${new Date(session.created_at).toLocaleString()}`,20,y); y+=10;
    if (session.location_address) {
      const lines = pdf.splitTextToSize("Address: "+session.location_address,170);
      pdf.text(lines,20,y); y+=lines.length*7+5;
    }

    if (notes) {
      pdf.setFontSize(12);
      const splitNotes = pdf.splitTextToSize(`Notes: ${notes}`, 170);
      pdf.text(splitNotes, 20, y);
      y += splitNotes.length * 7 + 8;
    }

    pdf.setFontSize(14);
    pdf.text("Item Details", 20, y);

    y += 13;

    bags.forEach((bag) => {
      const item = getItemTypeAndCount(bag);

      pdf.setFontSize(12);
      pdf.text(`#${bag.bag_number} - ${item.type}`, 20, y);
      pdf.text(String(item.count), 170, y);

      y += 9;

      if (y > 270) {
        pdf.addPage();
        y = 20;
      }
    });

    y += 10;

    if (y > 230) {
      pdf.addPage();
      y = 20;
    }

    pdf.setFontSize(14);
    pdf.text(`Total Rows: ${editMode ? totalRows : session.total_bags || 0}`, 20, y);
    pdf.text(`Total Bottles: ${editMode ? totalBottles : session.total_bottles || 0}`, 20, y + 10);
    pdf.text(`Total Glass: ${editMode ? totalGlass : session.total_glass || 0}`, 20, y + 20);
    pdf.text(`Total GARBAGE: ${editMode ? totalGarbich : session.total_trash || 0}`, 20, y + 30);
    pdf.text(`Total STRAIGHT: ${editMode ? totalStraight : session.total_straight || 0}`, 20, y + 40);
    pdf.text(`Total Case: ${editMode ? totalCase : session.total_case || 0}`, 20, y + 50);

    pdf.save(
      session.location_id ? `location-${session.location_id}-report.pdf` : session.is_custom_truck
        ? `customer-${session.customer_name}-report.pdf`
        : `truck-${session.truck_id}-report.pdf`
    );
  }

  const totalRows = bags.filter((bag) => getBagCount(bag) > 0).length;

  const totalBottles = bags.reduce(
    (sum, bag) => sum + Number(bag.bottle_count || 0),
    0
  );

  const totalGlass = bags.reduce(
    (sum, bag) => sum + Number(bag.glass_count || 0),
    0
  );

  const totalGarbich = bags.reduce(
    (sum, bag) => sum + Number(bag.trash_count || 0),
    0
  );

  const totalStraight = bags.reduce(
    (sum, bag) => sum + Number(bag.straight_count || 0),
    0
  );

  const totalCase = bags.reduce(
    (sum, bag) => sum + Number(bag.case_count || 0),
    0
  );

  if (loading) {
    return <div className="bw-page"><div className="bw-panel flex items-center gap-2 p-6 text-slate-500" role="status"><Icon name="refresh" size={18} /> Loading...</div></div>;
  }

  if (!session) {
    return <div className="bw-page"><div className="bw-panel p-6 text-slate-500">Report not found</div></div>;
  }

  return (
    <div className="bw-page">
      <div className="no-print mb-6 flex flex-wrap items-center gap-2">
        <Link href="/history" className="bw-btn bw-btn-ghost mr-auto">
          <Icon name="arrow-left" size={17} /> Back to History
        </Link>
        <button onClick={downloadPDF} className="bw-btn bw-btn-primary"><Icon name="download" size={18} /> Download PDF</button>
        <button onClick={printInvoice} className="bw-btn bw-btn-secondary"><Icon name="print" size={18} /> Print</button>
        {!editMode ? (
          <button onClick={startEdit} className="bw-btn bw-btn-secondary"><Icon name="edit" size={18} /> Admin Edit</button>
        ) : (
          <button onClick={saveChanges} disabled={saving} className="bw-btn bw-btn-primary"><Icon name="save" size={18} /> {saving ? "Saving..." : "Save Changes"}</button>
        )}
      </div>

      <div className="bw-panel p-4 sm:p-7">
        <div className="mb-6 flex items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="bw-eyebrow mb-2">Receiving Report</p>
            <h1 className="bw-heading">BOTTLE WORLD</h1>
          </div>
          <span className="bw-icon-tile"><Icon name="file" size={24} /></span>
        </div>
        <div className="mb-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-slate-500">{session.location_id ? "Location" : session.is_custom_truck ? "Customer" : "Truck"}</p>
            <p className="break-words text-lg font-semibold text-emerald-950">{session.location_id ? session.location_name : session.is_custom_truck ? session.customer_name || "N/A" : `Truck #${session.truck_id}`}</p>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-slate-500">Date</p>
            <p className="text-lg font-semibold tabular-nums text-emerald-950">{new Date(session.created_at).toLocaleDateString()}</p>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-slate-500">Arrival Time</p>
            <p className="text-lg font-semibold tabular-nums text-emerald-950">{session.arrival_time}</p>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-slate-500">Manager</p>
            <p className="break-words text-lg font-semibold text-emerald-950">{session.manager_name}</p>
          </div>
          {session.location_address && <div className="sm:col-span-2 lg:col-span-4">
            <p className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600"><Icon name="map-pin" size={16}/> Address</p>
            <p className="text-base font-bold text-blue-900">{session.location_address}</p>
          </div>}
          <div className="sm:col-span-2 lg:col-span-4">
            <label htmlFor={editMode ? "report-notes" : undefined} className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-500"><Icon name="clipboard" size={15} /> Notes</label>
            {editMode ? (
              <textarea id="report-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} className="bw-input" />
            ) : (
              <div className="whitespace-pre-wrap break-words rounded-xl border border-emerald-100 bg-emerald-50/60 p-4 text-sm leading-relaxed text-slate-600">{notes || "No notes"}</div>
            )}
          </div>
        </div>

        <h2 className="mb-4 text-lg font-semibold text-emerald-950">Item Details</h2>
        <div className="mb-7 overflow-x-auto rounded-xl border border-slate-200">
          <table className="bw-table w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">#</th>
                <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Type</th>
                <th className="p-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Count</th>
              </tr>
            </thead>
            <tbody>
              {bags.map((bag, index) => {
                const item = getItemTypeAndCount(bag);
                return (
                  <tr key={bag.id} className="border-t border-slate-100">
                    <td className="p-4 text-sm font-medium tabular-nums text-slate-500">#{bag.bag_number}</td>
                    <td className="p-4">
                      {editMode ? (
                        <select value={getBagType(bag)} aria-label={`Material type for row ${bag.bag_number}`} onChange={(e) => updateBagType(index, e.target.value as CountType)} className="bw-input min-w-32 font-medium">
                          <option value="bottle">Bottle</option>
                          <option value="glass">Glass</option>
                          <option value="garbich">GARBAGE</option>
                          <option value="straight">STRAIGHT</option>
                          <option value="case">Case</option>
                        </select>
                      ) : (
                        <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-700"><Icon name={countIcons[getBagType(bag)]} size={17} className="text-emerald-600" />{item.type}</span>
                      )}
                    </td>
                    <td className="p-4 text-right font-semibold tabular-nums text-emerald-950">
                      {editMode ? (
                        <input type="number" value={getBagCount(bag)} aria-label={`Count for row ${bag.bag_number}`} onChange={(e) => updateBagCount(index, e.target.value)} className="bw-input max-w-28 text-right font-semibold" />
                      ) : item.count}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-6 sm:grid-cols-3 xl:grid-cols-6">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Total Rows</p>
            <p className="mt-2 break-words text-2xl font-semibold tabular-nums text-emerald-950">{editMode ? totalRows : session.total_bags || 0}</p>
          </div>
          <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-xs font-medium text-emerald-800">Total Bottles</p>
            <p className="mt-2 break-words text-2xl font-semibold tabular-nums text-emerald-950">{editMode ? totalBottles : session.total_bottles || 0}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Total Glass</p>
            <p className="mt-2 break-words text-2xl font-semibold tabular-nums text-emerald-950">{editMode ? totalGlass : session.total_glass || 0}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Total GARBAGE</p>
            <p className="mt-2 break-words text-2xl font-semibold tabular-nums text-emerald-950">{editMode ? totalGarbich : session.total_trash || 0}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Total STRAIGHT</p>
            <p className="mt-2 break-words text-2xl font-semibold tabular-nums text-emerald-950">{editMode ? totalStraight : session.total_straight || 0}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Total Case</p>
            <p className="mt-2 break-words text-2xl font-semibold tabular-nums text-emerald-950">{editMode ? totalCase : session.total_case || 0}</p>
          </div>
        </div>
        <div className="mt-8 border-t border-slate-100 pt-6">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Manager Signature</p>
          <div className="mt-3 flex h-14 items-end border-b border-slate-300 pb-2 text-xl font-semibold text-emerald-950">{session.manager_name}</div>
        </div>
      </div>
    </div>
  );
}
