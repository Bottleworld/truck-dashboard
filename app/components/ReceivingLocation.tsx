"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
import { BRANCHES, branchAddress, isBranchId, matchBranch, type BranchPoint, type ReceivingLocation } from "@/lib/receivingBranches";

type Detection = { location: ReceivingLocation | null; message: string };
let pending: Promise<Detection> | null = null;
function detect(): Promise<Detection> {
  if (pending) return pending;
  const work = new Promise<Detection>((resolve) => {
    if (!navigator.geolocation) { resolve({location:null,message:"Location is not supported on this device."}); return; }
    navigator.geolocation.getCurrentPosition(async ({coords}) => {
      try {
        const response = await fetch("/api/branch-locations", {signal:AbortSignal.timeout(10000)});
        if (!response.ok) throw new Error("Unavailable");
        const {points} = await response.json() as {points:BranchPoint[]};
        const branch = matchBranch(coords.latitude,coords.longitude,coords.accuracy,points);
        resolve(branch ? {location:{branch,source:"automatic"},message:"Location detected automatically."} :
          {location:null,message:"No nearby branch could be identified reliably. Select the receiving location."});
      } catch { resolve({location:null,message:"Automatic branch detection unavailable. Select the receiving location."}); }
    }, error => resolve({location:null,message:error.code === 1 ? "Location permission denied. Select the receiving location manually." : "Location unavailable. Select the receiving location manually."}),
    {enableHighAccuracy:true,maximumAge:0,timeout:12000});
  });
  pending = work.finally(() => {pending=null;});
  return pending;
}
export function useReceivingLocation() {
  const [location,setLocation] = useState<ReceivingLocation|null>(null);
  const [message,setMessage] = useState("Detecting receiving location...");
  const [loading,setLoading] = useState(true);
  const generation = useRef(0);
  async function refresh() {
    const request = ++generation.current;
    setLoading(true);
    setLocation(null);
    setMessage("Detecting receiving location...");
    const result = await detect();
    if (generation.current !== request) return;
    setLocation(result.location);
    setMessage(result.message);
    setLoading(false);
  }
  useEffect(() => { void refresh(); return () => {generation.current++;}; }, []);
  function choose(value:string) {
    generation.current++;
    setLoading(false);
    setLocation(isBranchId(value) ? {branch:value,source:"manual"} : null);
    setMessage(isBranchId(value) ? "Location selected manually." : "Select a receiving location.");
  }
  return {location,message,loading,refresh,choose};
}
export function ReceivingLocationField({state,disabled}:{state:ReturnType<typeof useReceivingLocation>;disabled:boolean}) {
  return <div className="min-w-0 md:col-span-2 rounded-xl border-2 border-emerald-700 bg-emerald-50 p-4">
    <label htmlFor="receiving-location" className="mb-2 flex items-center gap-2 text-sm font-bold text-emerald-950"><Icon name="map-pin" size={19}/> Receiving Location</label>
    <div className="flex flex-wrap gap-2">
      <select id="receiving-location" className="bw-input min-w-0 flex-1" value={state.location?.branch ?? ""} disabled={disabled} onChange={e=>state.choose(e.target.value)}>
        <option value="">Select location</option>
        {BRANCHES.map(b=><option key={b.id} value={b.id}>{b.address}</option>)}
      </select>
      <button type="button" className="bw-btn bw-btn-secondary no-print" disabled={disabled||state.loading} onClick={()=>void state.refresh()}><Icon name="map-pin" size={17}/> Detect Location</button>
    </div>
    <p role="status" className="mt-2 text-sm font-semibold text-emerald-950">{state.message}</p>
    <p className="mt-1 text-xs text-slate-700">Only the receiving branch and detection method are saved with your report, not your GPS coordinates.</p>
  </div>;
}
export default function LocationPermission() {
  const path = usePathname();
  const [result,setResult] = useState<Detection|null>(null);
  const [busy,setBusy] = useState(false);
  const attempted = useRef(false);
  const eligible = path === "/" || path === "/dashboard";
  async function request() {
    setBusy(true);
    setResult(await detect());
    setBusy(false);
  }
  useEffect(() => {
    if (!eligible || attempted.current) return;
    attempted.current=true;
    void request();
  }, [eligible]);
  if (!eligible) return null;
  return <div className="no-print mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm text-emerald-950">
    <span className="flex items-center gap-2 font-semibold"><Icon name="map-pin" size={18}/>{result?.location ? "Current location: "+branchAddress(result.location.branch) : "Allow location access to identify your receiving branch. Only the branch is saved with reports."}</span>
    <button type="button" className="bw-btn bw-btn-secondary" disabled={busy} onClick={()=>void request()}>{busy ? "Detecting..." : result?.location ? "Refresh location" : "Enable location"}</button>
  </div>;
}
