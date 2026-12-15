import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, verifyAdminCookie } from "@/lib/adminSession";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isLocationId } from "@/lib/receivingLocations";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin || !verifyAdminCookie(request.cookies.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({error:"Admin access required"},{status:403});
  }
  try {
    const body = await request.json();
    const {id,active} = body;
    const name = typeof body.business_name === "string" ? body.business_name.trim() : "";
    const address = typeof body.address === "string" ? body.address.trim() : "";
    if (id != null && !isLocationId(id)) return NextResponse.json({error:"Invalid location"},{status:400});
    if (id && typeof active === "boolean") {
      const {data,error} = await supabaseAdmin.from("receiving_locations").update({active}).eq("id",id).select("id").maybeSingle();
      if (error || !data) return NextResponse.json({error:"Unable to update location"},{status:400});
      return NextResponse.json({success:true});
    }
    if (!name || name.length > 120 || !address || address.length > 240) return NextResponse.json({error:"Business name and address are required"},{status:400});
    const query = id ? supabaseAdmin.from("receiving_locations").update({business_name:name,address}).eq("id",id) : supabaseAdmin.from("receiving_locations").insert({business_name:name,address});
    const {data,error} = await query.select("id").maybeSingle();
    if (error || !data) return NextResponse.json({error:error?.code==="23505"?"This location already exists":"Unable to save location"},{status:400});
    return NextResponse.json({success:true,id:data.id});
  } catch {return NextResponse.json({error:"Unable to save location"},{status:400});}
}
