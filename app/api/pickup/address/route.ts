import { NextRequest,NextResponse } from "next/server";
export async function GET(r:NextRequest){
 const q=(r.nextUrl.searchParams.get("q")||"").trim();
 if(q.length<4||q.length>120)return NextResponse.json({addresses:[]});
 try{
 const res=await fetch("https://geosearch.planninglabs.nyc/v2/search?text="+encodeURIComponent(q)+"&size=6",{signal:AbortSignal.timeout(4500),cache:"no-store"});
 if(!res.ok)throw new Error();
 const data=await res.json();
 const addresses=Array.from(new Set<string>((data.features||[]).filter((f:any)=>f.properties?.layer==="address").map((f:any)=>String(f.properties.label||"")).filter(Boolean))).slice(0,6);
 return NextResponse.json({addresses});
 }catch{return NextResponse.json({addresses:[]});}
}
