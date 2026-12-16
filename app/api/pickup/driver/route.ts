import {NextRequest,NextResponse} from "next/server";
import {supabaseAdmin as db} from "@/lib/supabaseAdmin";
import {pickupAccessMode,driver,DRIVER_COOKIE,digest,sameOrigin} from "@/lib/pickupServer";
import {ORDER_FIELDS,uuid} from "@/lib/pickups";
import {isSubscriptionActive} from "@/lib/subscriptionAccess";
export const dynamic="force-dynamic";
export async function GET(r:NextRequest){
 const truckId=await driver(r);if(!truckId)return NextResponse.json({error:"Pair this tablet with a truck"},{status:401});
 const [orders,truck]=await Promise.all([db.from("pickup_orders").select(ORDER_FIELDS).eq("truck_id",truckId).eq("status","assigned").order("created_at"),db.from("trucks").select("truck_number,truck_name").eq("id",truckId).maybeSingle()]);
 if(orders.error||truck.error||!truck.data)return NextResponse.json({error:"Unable to load pickups"},{status:503});
 return NextResponse.json({orders:orders.data,truck:truck.data},{headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(r:NextRequest){
 if(pickupAccessMode() === "closed")return NextResponse.json({error:"Pickup preview: writes disabled"},{status:503});
 if(!sameOrigin(r))return NextResponse.json({error:"Forbidden"},{status:403});
 try{
 const b=await r.json();
 if(b.action==="pair"){
 if(!(await isSubscriptionActive()))return NextResponse.json({error:"Service unavailable"},{status:503});
 if(typeof b.code!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(b.code))return NextResponse.json({error:"Invalid pairing code"},{status:401});
 const {data}=await db.from("pickup_driver_devices").select("truck_id").eq("token_hash",digest(b.code)).gt("expires_at",new Date().toISOString()).maybeSingle();
 if(!data)return NextResponse.json({error:"Invalid or expired pairing code"},{status:401});
 const res=NextResponse.json({success:true});res.cookies.set(DRIVER_COOKIE,b.code,{httpOnly:true,secure:true,sameSite:"strict",path:"/",maxAge:90*86400});return res;
 }
 const truckId=await driver(r);if(!truckId)return NextResponse.json({error:"Pair this tablet first"},{status:401});
 if(b.action!=="complete"||!uuid(b.id)||!Number.isInteger(b.actualCount)||b.actualCount<0||b.actualCount>1000000||typeof b.photo!=="string"||b.photo.length>1400000||!/^[A-Za-z0-9+/]+={0,2}$/.test(b.photo))return NextResponse.json({error:"Actual count and JPEG photo are required"},{status:400});
 const bytes=Buffer.from(b.photo,"base64");if(bytes.length<4||bytes.length>1048576||bytes[0]!==255||bytes[1]!==216||bytes[bytes.length-2]!==255||bytes[bytes.length-1]!==217)return NextResponse.json({error:"Invalid JPEG photo"},{status:400});
 const {data,error}=await db.from("pickup_orders").update({actual_count:b.actualCount,photo_jpeg:b.photo,status:"completed",completed_at:new Date().toISOString()}).eq("id",b.id).eq("truck_id",truckId).eq("status","assigned").select("id").maybeSingle();
 if(error||!data)return NextResponse.json({error:"Pickup is no longer assigned or could not be saved"},{status:409});
 return NextResponse.json({success:true});
 }catch{return NextResponse.json({error:"Unable to process request"},{status:400});}
}
