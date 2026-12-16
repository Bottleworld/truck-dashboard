import { NextRequest,NextResponse } from "next/server";
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { MIN_PICKUP_CONTAINERS, uuid } from "@/lib/pickups";
import {admin,pickupAccessMode,sameOrigin,requestHash,notifyPickup} from "@/lib/pickupServer";
import { isSubscriptionActive } from "@/lib/subscriptionAccess";
export const runtime="nodejs";
export async function POST(r:NextRequest){
 if(!sameOrigin(r))return NextResponse.json({error:"Forbidden"},{status:403});
 const mode = pickupAccessMode();
 if(mode === "closed" || (mode === "admin-test" && !admin(r)))return NextResponse.json({error:"Pickup requests are not open yet. This is a preview."},{status:503});
 if(!(await isSubscriptionActive()))return NextResponse.json({error:"Pickup requests are temporarily unavailable."},{status:503});
 try{
 const b=await r.json();const name=typeof b.name==="string"?b.name.trim():"";const address=typeof b.address==="string"?b.address.trim():"";const digits=typeof b.phone==="string"?b.phone.replace(/\D/g,""):"";const phone=digits.length===10?"+1"+digits:digits.length===11&&digits.startsWith("1")?"+"+digits:"";
 if (Number.isInteger(b.count) && b.count < MIN_PICKUP_CONTAINERS) {
   return NextResponse.json(
     { error: `A pickup requires at least ${MIN_PICKUP_CONTAINERS.toLocaleString("en-US")} eligible containers.` },
     { status: 400 }
   );
 }
 if(!uuid(b.requestId)||name.length<2||name.length>100||!phone||address.length<8||address.length>250||!Number.isInteger(b.count)||b.count>1000000||b.consent!==true)return NextResponse.json({error:"Check your name, US phone, pickup address, container count and consent."},{status:400});
 const {data:id,error}=await db.rpc("submit_pickup",{p_request:b.requestId,p_name:name,p_phone:phone,p_address:address,p_count:b.count,p_hash:requestHash(r)});
 if(error)return NextResponse.json({error:error.code==="P0001"?"Too many requests. Try again later.":"Unable to submit request."},{status:error.code==="P0001"?429:500});
 await notifyPickup(id);
 return NextResponse.json({success:true,reference:id.slice(0,8)});
 }catch{return NextResponse.json({error:"Unable to submit request."},{status:400});}
}
