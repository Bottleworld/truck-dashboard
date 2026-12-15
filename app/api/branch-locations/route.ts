import { NextResponse } from "next/server";
import { BRANCHES, type BranchPoint } from "@/lib/receivingBranches";

export const runtime = "nodejs";
type Branch = typeof BRANCHES[number];
function point(b: Branch, lat: unknown, lon: unknown): BranchPoint | null {
  const y = Number(lat), x = Number(lon);
  return y > 40.5 && y < 40.9 && x > -74.1 && x < -73.7 ? {id:b.id,lat:y,lon:x} : null;
}
function exact(b: Branch, number: unknown, street: unknown) {
  return String(number ?? "").replace(/-/g,"") === b.number.replace(/-/g,"") &&
    String(street ?? "").toLowerCase().includes(b.street);
}
async function getJson(url: string) {
  const res = await fetch(url, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(6500) });
  if (!res.ok) throw new Error("Geocoder unavailable");
  return res.json();
}
async function locate(b: Branch): Promise<BranchPoint | null> {
  // Only these three public business addresses are sent to the geocoders.
  // No employee coordinates or identifiers ever leave the browser.
  const candidates = await Promise.allSettled([
    (async () => {
      const data = await getJson("https://geosearch.planninglabs.nyc/v2/search?text="+encodeURIComponent(b.search)+"&size=10");
      for (const f of data.features ?? []) {
        if (exact(b,f.properties?.housenumber,f.properties?.street) && f.properties?.layer === "address") {
          const p = point(b,f.geometry?.coordinates?.[1],f.geometry?.coordinates?.[0]);
          if (p) return p;
        }
      }
      return null;
    })(),
    (async () => {
      if (!b.bbl) return null;
      const data = await getJson("https://data.cityofnewyork.us/resource/64uk-42ks.json?bbl="+b.bbl);
      for (const row of data) {
        const p = point(b,row.latitude,row.longitude);
        if (p) return p;
      }
      return null;
    })(),
    (async () => {
      const data = await getJson("https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?address="+encodeURIComponent(b.search)+"&benchmark=Public_AR_Current&format=json");
      for (const m of data.result?.addressMatches ?? []) {
        const normalized = String(m.matchedAddress ?? "").toLowerCase().replace(/-/g,"");
        if (normalized.startsWith(b.number.replace(/-/g,"")+" "+b.street)) {
          const p = point(b,m.coordinates?.y,m.coordinates?.x);
          if (p) return p;
        }
      }
      return null;
    })()
  ]);
  for (const result of candidates) if (result.status === "fulfilled" && result.value) return result.value;
  return null;
}
export async function GET() {
  const points = await Promise.all(BRANCHES.map(locate));
  if (points.some(p => !p)) return NextResponse.json({error:"Branch coordinates temporarily unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});
  return NextResponse.json({points},{headers:{"Cache-Control":"public, max-age=3600, s-maxage=86400"}});
}
