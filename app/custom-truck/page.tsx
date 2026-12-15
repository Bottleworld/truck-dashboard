"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Icon from "@/app/components/Icon";
import { ReceivingLocationField, useReceivingLocation } from "@/app/components/ReceivingLocation";
import { supabase } from "@/lib/supabase";

type BagItem = {
  type: "bottle" | "glass" | "garbich" | "straight" | "case";
  count: string;
};

type Customer = {
  id: string;
  name: string;
};

export default function CustomTruckPage() {
  const router = useRouter();
  const today = new Date().toLocaleDateString();

  const [managerName, setManagerName] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [notes, setNotes] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [lastSelectedType, setLastSelectedType] =
    useState<BagItem["type"]>("bottle");
  const [bags, setBags] = useState<BagItem[]>([
    { type: "bottle", count: "" },
  ]);
  const receiving = useReceivingLocation();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const bagRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    const loggedIn = localStorage.getItem("managerLoggedIn");
    const name = localStorage.getItem("managerName");

    if (!loggedIn || !name) {
      router.push("/");
      return;
    }

    setManagerName(name);
    loadCustomers();
  }, [router]);

  async function loadCustomers() {
    const { data, error } = await supabase
      .from("customers")
      .select("id, name")
      .order("name", { ascending: true });

    if (error) {
      console.error(error);
      return;
    }

    setCustomers(data || []);
  }

  function updateBagType(index: number, type: BagItem["type"]) {
    setLastSelectedType(type);

    setBags((prev) => {
      const next: BagItem[] = [...prev];
      next[index] = { ...next[index], type };
      return next;
    });

    setTimeout(() => {
      bagRefs.current[index]?.focus();
    }, 50);
  }

  function updateBagCount(index: number, value: string) {
    setBags((prev) => {
      const next: BagItem[] = [...prev];
      next[index] = { ...next[index], count: value };
      return next;
    });
  }

  function addBagAndFocus() {
    setBags((prev) => {
      const next: BagItem[] = [
        ...prev,
        { type: lastSelectedType, count: "" },
      ];

      setTimeout(() => {
        bagRefs.current[next.length - 1]?.focus();
      }, 80);

      return next;
    });
  }

  function nextBag(index: number) {
    if (navigator.vibrate) {
      navigator.vibrate(35);
    }

    if (!bags[index].count || Number(bags[index].count) <= 0) {
      alert("Please enter count first.");
      return;
    }

    if (index === bags.length - 1) {
      addBagAndFocus();
    } else {
      bagRefs.current[index + 1]?.focus();
    }
  }

  function removeBag(index: number) {
    if (bags.length === 1) return;

    setBags((prev) => prev.filter((_, i) => i !== index));

    setTimeout(() => {
      bagRefs.current[Math.max(0, index - 1)]?.focus();
    }, 80);
  }

  const validBags = bags.filter((bag) => Number(bag.count) > 0);

  const totalRows = validBags.length;

  const totalBottles = validBags
    .filter((bag) => bag.type === "bottle")
    .reduce((sum, bag) => sum + Number(bag.count || 0), 0);

  const totalGlass = validBags
    .filter((bag) => bag.type === "glass")
    .reduce((sum, bag) => sum + Number(bag.count || 0), 0);

  const totalGarbich = validBags
    .filter((bag) => bag.type === "garbich")
    .reduce((sum, bag) => sum + Number(bag.count || 0), 0);

  const totalStraight = validBags
    .filter((bag) => bag.type === "straight")
    .reduce((sum, bag) => sum + Number(bag.count || 0), 0);

  const totalCase = validBags
    .filter((bag) => bag.type === "case")
    .reduce((sum, bag) => sum + Number(bag.count || 0), 0);

  async function saveReport() {
    if (saving || saved) return;
    if (!receiving.location) { alert("Please select the receiving location before saving."); return; }

    if (!customerName.trim()) {
      alert("Please enter customer name.");
      return;
    }

    if (!arrivalTime || !managerName) {
      alert("Please fill Arrival Time.");
      return;
    }

    if (validBags.length === 0) {
      alert("Please enter at least one valid item!");
      return;
    }

    setSaving(true);

    try {
      const res = await fetch("/api/admin/save-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          truckId: "CUSTOM",
          arrivalTime,
          managerName,
          receivingLocation: receiving.location,
          customerName: customerName.trim().toUpperCase(),
          notes,
          isCustomTruck: true,
          bags,
        }),
      });

      const text = await res.text();

      let result: any = {};
      try {
        result = JSON.parse(text);
      } catch {
        console.error("API did not return JSON:", text);
        alert("API error. Check VS Code terminal.");
        setSaving(false);
        return;
      }

      if (!res.ok) {
        alert(result.error || "Error saving report");
        setSaving(false);
        return;
      }

      setSaved(true);
      alert("Custom truck report saved successfully!");
      loadCustomers();
    } catch (error) {
      console.error(error);
      alert("Something went wrong while saving.");
    } finally {
      setSaving(false);
    }
  }

  function printInvoice() {
    window.print();
  }

  return (
    <div className="bw-page">
      <Link href="/dashboard" className="bw-btn bw-btn-ghost no-print mb-5">
        <Icon name="arrow-left" size={17} /> Back to Dashboard
      </Link>
      <div className="bw-panel p-4 sm:p-7">
        <div className="mb-7 flex flex-col justify-between gap-5 border-b border-slate-100 pb-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-3">
            <span className="bw-icon-tile shrink-0"><Icon name="truck" size={24} /></span>
            <div>
              <p className="bw-eyebrow mb-1.5">Customer Receiving Report</p>
              <h1 className="bw-heading">Custom Truck</h1>
              <p className="mt-3 flex items-center gap-1.5 text-sm text-slate-500">
                <Icon name="users" size={15} /> Manager: <span className="font-semibold text-emerald-800">{managerName || "Loading..."}</span>
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:text-right">
            <p className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-500">Date</p>
            <p className="text-sm font-semibold tabular-nums text-emerald-950">{today}</p>
          </div>
        </div>

        {saved && (
          <div className="bw-callout mb-6 flex items-center gap-2" role="status">
            <Icon name="check" size={20} /> Custom truck report saved successfully
          </div>
        )}

        <div className="mb-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          <ReceivingLocationField state={receiving} disabled={saved || saving} />
          <div className="min-w-0">
            <label htmlFor="customer-name" className="mb-2 block text-sm font-semibold text-slate-700">Customer Name</label>
            <input
              id="customer-name"
              list="customer-list"
              value={customerName}
              disabled={saved}
              onChange={(e) => setCustomerName(e.target.value.toUpperCase())}
              placeholder="Start typing customer name..."
              className="bw-input uppercase"
            />
            <datalist id="customer-list">
              {customers.map((customer) => (
                <option key={customer.id} value={customer.name} />
              ))}
            </datalist>
          </div>
          <div className="min-w-0">
            <label htmlFor="arrival-time" className="mb-2 block text-sm font-semibold text-slate-700">Arrival Time</label>
            <input
              id="arrival-time"
              type="time"
              value={arrivalTime}
              disabled={saved}
              onChange={(e) => setArrivalTime(e.target.value)}
              className="bw-input"
            />
          </div>
          <div className="min-w-0 md:col-span-2">
            <label htmlFor="receiving-notes" className="mb-2 block text-sm font-semibold text-slate-700">Add Note</label>
            <textarea
              id="receiving-notes"
              value={notes}
              disabled={saved}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write note here..."
              rows={4}
              className="bw-input resize-none"
            />
          </div>
        </div>

        <div className="mb-4 flex items-center gap-2">
          <Icon name="layers" size={20} className="text-emerald-700" />
          <h2 className="text-xl font-semibold tracking-tight text-emerald-950">Counts</h2>
        </div>
        <div className="mb-6 space-y-3">
          {bags.map((bag, index) => (
            <div
              key={index}
              className="bw-count-row grid grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 lg:grid-cols-[2rem_minmax(8rem,1.2fr)_minmax(6rem,1fr)_auto_auto] lg:gap-3 lg:p-4"
            >
              <span className="text-xs font-semibold tabular-nums text-slate-400">#{index + 1}</span>
              <select
                value={bag.type}
                disabled={saved}
                aria-label={`Material type for row ${index + 1}`}
                onChange={(e) => updateBagType(index, e.target.value as BagItem["type"])}
                className="bw-input min-w-0 font-semibold"
              >
                <option value="bottle">Bottle</option>
                <option value="glass">Glass</option>
                <option value="garbich">GARBAGE</option>
                <option value="straight">STRAIGHT</option>
                <option value="case">Case</option>
              </select>
              <input
                ref={(el) => {
                  bagRefs.current[index] = el;
                }}
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                enterKeyHint="next"
                aria-label={`Count for row ${index + 1}`}
                value={bag.count}
                disabled={saved}
                onChange={(e) => updateBagCount(index, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    nextBag(index);
                  }
                }}
                placeholder="Count"
                className="bw-input min-w-0 font-semibold tabular-nums"
              />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onTouchStart={(e) => e.preventDefault()}
                onClick={() => nextBag(index)}
                disabled={saved}
                className="bw-btn bw-btn-primary no-print col-start-2 lg:col-start-auto"
              >
                Next <Icon name="arrow-right" size={16} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onTouchStart={(e) => e.preventDefault()}
                onClick={() => removeBag(index)}
                disabled={saved}
                className="bw-btn bw-btn-danger no-print col-start-3 lg:col-start-auto"
              >
                <Icon name="trash" size={16} /> Remove
              </button>
            </div>
          ))}
        </div>

        <div className="no-print mb-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onTouchStart={(e) => e.preventDefault()}
            onClick={addBagAndFocus}
            disabled={saved}
            className="bw-btn bw-btn-secondary"
          >
            <Icon name="plus" size={18} /> Add Row
          </button>
          <button
            type="button"
            onClick={saveReport}
            disabled={saved || saving}
            className="bw-btn bw-btn-primary"
          >
            <Icon name={saved ? "check" : "save"} size={18} /> {saving ? "Saving..." : saved ? "Saved" : "Save Report"}
          </button>
          <button type="button" onClick={printInvoice} className="bw-btn bw-btn-secondary sm:ml-auto">
            <Icon name="print" size={18} /> Print Invoice
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-6 sm:grid-cols-3 xl:grid-cols-6">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <Icon name="layers" size={18} className="mb-3 text-slate-400" />
            <p className="text-xs font-medium text-slate-500">Total Rows</p>
            <p className="mt-2 break-words text-2xl font-semibold tabular-nums text-emerald-950">{totalRows}</p>
          </div>
          <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
            <Icon name="bottle" size={22} className="mb-3 text-emerald-800" />
            <p className="text-xs font-medium text-emerald-800">Total Bottles</p>
            <p className="mt-2 break-words text-2xl font-semibold tabular-nums text-emerald-950">{totalBottles}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <Icon name="bottle" size={18} className="mb-3 text-slate-400" />
            <p className="text-xs font-medium text-slate-500">Total Glass</p>
            <p className="mt-2 break-words text-2xl font-semibold tabular-nums text-emerald-950">{totalGlass}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <Icon name="trash" size={18} className="mb-3 text-slate-400" />
            <p className="text-xs font-medium text-slate-500">Total GARBAGE</p>
            <p className="mt-2 break-words text-2xl font-semibold tabular-nums text-emerald-950">{totalGarbich}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <Icon name="check" size={18} className="mb-3 text-slate-400" />
            <p className="text-xs font-medium text-slate-500">Total STRAIGHT</p>
            <p className="mt-2 break-words text-2xl font-semibold tabular-nums text-emerald-950">{totalStraight}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <Icon name="layers" size={18} className="mb-3 text-slate-400" />
            <p className="text-xs font-medium text-slate-500">Total Case</p>
            <p className="mt-2 break-words text-2xl font-semibold tabular-nums text-emerald-950">{totalCase}</p>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Manager Signature</p>
          <div className="mt-3 flex h-14 items-end border-b border-slate-300 pb-2 text-xl font-semibold text-emerald-950">{managerName}</div>
        </div>
      </div>
    </div>
  );
}
