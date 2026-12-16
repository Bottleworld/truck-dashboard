import {NextRequest,NextResponse} from "next/server";
import {supabaseAdmin as db} from "@/lib/supabaseAdmin";
import {pickupAccessMode,admin,sameOrigin,assignPickup,newDriverToken,digest,notifyPickup,telegramConfig} from "@/lib/pickupServer";
import {ORDER_FIELDS,uuid} from "@/lib/pickups";
export const dynamic="force-dynamic";
export async function GET(r:NextRequest){
 if(!admin(r))return NextResponse.json({error:"Admin access required"},{status:403});
 const view=r.nextUrl.searchParams.get("view");
 if (view === "delivery-status") {
   const cutoff = new Date(Date.now() - 60_000).toISOString();
   const { count, error } = await db.from("pickup_orders").select("id", { count: "exact", head: true })
     .eq("status", "pending").eq("telegram_sent", false)
     .or(`created_at.lt.${cutoff},and(telegram_attempts.gt.0,telegram_lease_until.is.null)`);
   if (error) return NextResponse.json({ error: "Delivery status unavailable" }, { status: 503 });
   return NextResponse.json({ pending: count ?? 0 }, { headers: { "Cache-Control": "private, no-store" } });
 }
 if(view==="photo"){
 const id=r.nextUrl.searchParams.get("id");if(!uuid(id))return NextResponse.json({error:"Invalid ID"},{status:400});
 const {data}=await db.from("pickup_orders").select("photo_jpeg").eq("id",id).eq("status","completed").maybeSingle();
 if(!data?.photo_jpeg)return NextResponse.json({error:"Not found"},{status:404});
 return new NextResponse(Buffer.from(data.photo_jpeg,"base64"),{headers:{"Content-Type":"image/jpeg","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 }
 const [orders,trucks,customers]=await Promise.all([db.from("pickup_orders").select(ORDER_FIELDS).order("created_at",{ascending:false}).limit(500),db.from("trucks").select("id,truck_number,truck_name").order("truck_number"),db.from("pickup_customers").select("id,name,phone,last_address,updated_at").order("updated_at",{ascending:false}).limit(500)]);
 if(orders.error||trucks.error||customers.error)return NextResponse.json({error:"Unable to load pickups"},{status:503});
 return NextResponse.json({orders:orders.data,trucks:trucks.data,customers:customers.data,telegramConfigured:!!(process.env.PICKUP_TELEGRAM_BOT_TOKEN&&(await telegramConfig())?.webhook_tested_at)},{headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(r:NextRequest){
 if(pickupAccessMode() === "closed")return NextResponse.json({error:"Pickup preview: writes disabled"},{status:503});
 if(!admin(r)||!sameOrigin(r))return NextResponse.json({error:"Admin access required"},{status:403});
 try{const b=await r.json();
 if (b.action === "deleteArchived") {
   if (!uuid(b.id)) return NextResponse.json({ error: "Invalid pickup ID" }, { status: 400 });
   const { data, error } = await db.from("pickup_orders")
     .delete()
     .eq("id", b.id)
     .eq("status", "completed")
     .select("id")
     .maybeSingle();
   if (error) return NextResponse.json({ error: "Unable to delete pickup" }, { status: 500 });
   if (!data) return NextResponse.json({ error: "Archived pickup not found. Refresh the archive." }, { status: 404 });
   return NextResponse.json({ success: true });
 }
 if(b.action==="assign"){const ok=await assignPickup(b.id,b.truckId);return NextResponse.json({success:ok},{status:ok?200:409});}
 if(b.action==="retry"&&uuid(b.id)){const ok=await notifyPickup(b.id, true);return NextResponse.json(ok ? {success:true} : {error:"Delivery is in progress or will be retried automatically."},{status:ok?200:409});}
 if(b.action==="pair"&&uuid(b.truckId)){
 const {data:t}=await db.from("trucks").select("id").eq("id",b.truckId).maybeSingle();if(!t)return NextResponse.json({error:"Truck not found"},{status:404});
 const token=newDriverToken();const {error}=await db.from("pickup_driver_devices").upsert({truck_id:t.id,token_hash:digest(token),expires_at:new Date(Date.now()+90*86400000).toISOString()});
 if(error)throw new Error();return NextResponse.json({code:token});
 }
 return NextResponse.json({error:"Invalid action"},{status:400});
 }catch{return NextResponse.json({error:"Unable to perform action"},{status:400});}
}
