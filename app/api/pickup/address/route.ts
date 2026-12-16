import { NextRequest,NextResponse } from "next/server";
export async function GET(r:NextRequest){
 const q=(r.nextUrl.searchParams.get("q")||"").trim();
 if(q.length<4||q.length>120)return NextResponse.json({addresses:[]});
 for(const endpoint of ["autocomplete","search"]){
 try{
 const res=await fetch("https://geosearch.planninglabs.nyc/v2/"+endpoint+"?text="+encodeURIComponent(q)+(endpoint==="search"?"&size=6":""),{signal:AbortSignal.timeout(4500),cache:"no-store"});
 if(!res.ok)continue;
 const data=await res.json();
 const addresses=Array.from(new Set<string>((data.features||[]).filter((f:any)=>f.properties?.layer==="address"||f.properties?.housenumber).map((f:any)=>String(f.properties.label||"")).filter(Boolean))).slice(0,6);
 if(addresses.length)return NextResponse.json({addresses});
 }catch{}
 }
 return NextResponse.json({addresses:[]});
}
