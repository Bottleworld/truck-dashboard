"use client";
import { useEffect,useState,type FormEvent } from "react";
import Link from "next/link";
import Icon from "@/app/components/Icon";
import { supabase } from "@/lib/supabase";
import type { ReceivingLocation } from "@/lib/receivingLocations";
export default function ManageLocations() {
  const [locations,setLocations]=useState<ReceivingLocation[]>([]);
  const [editing,setEditing]=useState<string|null>(null);
  const [name,setName]=useState("");
  const [address,setAddress]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  async function load() {
    const {data,error}=await supabase.from("receiving_locations").select("id,business_name,address,active").order("created_at",{ascending:true});
    if(error){setError("Unable to load locations");return;}
    setLocations(data || []);
  }
  useEffect(()=>{void load();},[]);
  function reset(){setEditing(null);setName("");setAddress("");}
  async function write(body:object) {
    setBusy(true);setError("");setMessage("");
    try{
      const res=await fetch("/api/admin/locations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const result=await res.json();
      if(!res.ok)throw new Error(result.error || "Unable to save location");
      reset();setMessage("Location updated successfully.");await load();
    }catch(e){setError(e instanceof Error?e.message:"Unable to save location");}
    finally{setBusy(false);}
  }
  function save(e:FormEvent){e.preventDefault();if(!busy)void write({id:editing,business_name:name,address});}
  return <div className="bw-page">
    <Link href="/admin/dashboard" className="bw-btn bw-btn-ghost mb-6"><Icon name="arrow-left" size={18}/> Back to Admin</Link>
    <h1 className="bw-heading mb-2">Manage Locations</h1><p className="bw-subtitle mb-6">Create business locations for receiving reports. No GPS permission is needed.</p>
    <form onSubmit={save} className="bw-panel mb-6 p-5 sm:p-7">
      <h2 className="mb-5 flex items-center gap-2 text-xl font-bold text-slate-900"><Icon name="map-pin" size={22}/>{editing?"Edit Location":"Add Location"}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="font-semibold text-slate-900">Business Name<input className="bw-input mt-2" value={name} onChange={e=>setName(e.target.value)} required maxLength={120} placeholder="NYC Redemption"/></label>
        <label className="font-semibold text-slate-900">Address<input className="bw-input mt-2" value={address} onChange={e=>setAddress(e.target.value)} required maxLength={240} placeholder="576 Liberty Ave, Brooklyn, NY 11207"/></label>
      </div>
      <div className="mt-5 flex flex-wrap gap-2"><button className="bw-btn bw-btn-primary" disabled={busy}><Icon name="save" size={18}/>{busy?"Saving...":editing?"Save Changes":"Add Location"}</button>{editing&&<button type="button" className="bw-btn bw-btn-secondary" onClick={reset}>Cancel</button>}</div>
      {error&&<p role="alert" className="mt-3 font-bold text-red-800">{error}</p>}{message&&<p role="status" className="mt-3 font-bold text-emerald-900">{message}</p>}
    </form>
    <div className="space-y-3">{locations.map(l=><article key={l.id} className="bw-panel flex flex-wrap items-center justify-between gap-4 p-5"><div className="min-w-0"><h2 className="break-words text-lg font-bold text-slate-900">{l.business_name} {!l.active&&<span className="text-sm text-slate-600">(Archived)</span>}</h2><p className="break-words text-slate-700">{l.address}</p></div><div className="flex flex-wrap gap-2"><button disabled={busy} className="bw-btn bw-btn-secondary" onClick={()=>{setEditing(l.id);setName(l.business_name);setAddress(l.address);window.scrollTo({top:0,behavior:"smooth"});}}><Icon name="edit" size={16}/> Edit</button><button disabled={busy} className="bw-btn bw-btn-secondary" onClick={()=>{if(confirm(l.active?"Archive this location? Existing reports will remain.":"Restore this location?"))void write({id:l.id,active:!l.active});}}>{l.active?"Archive":"Restore"}</button></div></article>)}</div>
    {!locations.length&&<p className="bw-panel p-5 text-slate-700">No locations added yet.</p>}
  </div>;
}
