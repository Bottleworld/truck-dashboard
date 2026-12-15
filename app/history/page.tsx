"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/app/components/Icon";
import { reportTitle, type ReceivingLocation } from "@/lib/receivingLocations";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function HistoryPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<any[]>([]);
  const [locations,setLocations] = useState<ReceivingLocation[]>([]);
  const [filter,setFilter] = useState('all');
  const [showFilters,setShowFilters] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const loggedIn = localStorage.getItem("managerLoggedIn");

    if (!loggedIn) {
      router.push("/");
      return;
    }

    loadHistory();
    void supabase.from('receiving_locations').select('id,business_name,address,active').order('business_name').then(({data})=>setLocations(data || []));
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

  const options = new Map<string,{name:string,address:string}>();
  locations.forEach(l=>options.set(l.id,{name:l.business_name,address:l.address}));
  sessions.forEach(s=>{if(s.location_id&&!options.has(s.location_id))options.set(s.location_id,{name:s.location_name,address:s.location_address});});
  const visibleSessions = sessions.filter(s=>filter==="all" || (filter==="trucks" ? !s.location_id : s.location_id===filter));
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

      <div className="bw-panel mb-5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" className="bw-btn bw-btn-secondary" aria-expanded={showFilters} onClick={()=>setShowFilters(!showFilters)}><Icon name="map-pin" size={18}/> Filter by Location</button>
          <span className="font-semibold text-slate-800">{filter==="all"?"All reports":filter==="trucks"?"Trucks / Custom":options.get(filter)?.name} · {visibleSessions.length} reports</span>
        </div>
        {showFilters&&<div className="mt-4 flex flex-wrap gap-2">
          {[{id:"all",name:"All Reports",address:""},{id:"trucks",name:"Trucks / Custom",address:""},...Array.from(options,([id,v])=>({id,...v}))].map(o=><button key={o.id} type="button" aria-pressed={filter===o.id} onClick={()=>setFilter(o.id)} className={filter===o.id?"rounded-lg border-2 border-blue-900 bg-blue-900 px-4 py-3 text-left font-bold text-white":"rounded-lg border-2 border-slate-400 bg-white px-4 py-3 text-left font-semibold text-slate-900"}>{o.name}{o.address&&<span className="block text-xs font-medium">{o.address}</span>}</button>)}
        </div>}
      </div>
      {visibleSessions.length === 0 ? (
        <div className="bw-panel py-14 text-center">
          <Icon name="file" size={32} className="mx-auto mb-4 text-emerald-600" />
          <p className="font-semibold text-emerald-950">{filter === 'all' ? 'No history yet.' : 'No reports for this filter.'}</p>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleSessions.map((session) => (
            <article key={session.id} className="bw-panel p-4 sm:p-6">
              <div className="flex flex-col justify-between gap-4 md:flex-row">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="bw-icon-tile shrink-0"><Icon name={session.location_id ? "map-pin" : session.is_custom_truck ? "users" : "truck"} size={22} /></span>
                  <div className="min-w-0">
                    <h2 className="break-words text-lg font-semibold text-emerald-950">
                      {reportTitle(session)}
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1.5"><Icon name="users" size={15} /> Manager: <span className="font-medium text-slate-700">{session.manager_name}</span></span>
                      {session.location_address && <span className="inline-flex items-center gap-1.5"><Icon name="map-pin" size={15}/> <span className="font-semibold text-blue-900">{session.location_address}</span></span>}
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
