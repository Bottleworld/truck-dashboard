import {NextRequest,NextResponse} from "next/server";
import {supabaseAdmin as db} from "@/lib/supabaseAdmin";
import {telegram,webhookAuthorized,assignPickup} from "@/lib/pickupServer";
import {uuid} from "@/lib/pickups";
import {isSubscriptionActive} from "@/lib/subscriptionAccess";
export async function POST(r:NextRequest){
 if(process.env.PICKUP_REQUESTS_ENABLED!=="true")return NextResponse.json({error:"Pickup service disabled"},{status:503});
 if(!webhookAuthorized(r))return NextResponse.json({error:"Forbidden"},{status:403});
 try{
 const u=await r.json();const q=u.callback_query;
 if(!q||String(q.message?.chat?.id)!==process.env.PICKUP_TELEGRAM_CHAT_ID)return NextResponse.json({ok:true});
 const allowed=(process.env.PICKUP_TELEGRAM_DISPATCHER_IDS||"").split(",").map(s=>s.trim()).filter(Boolean);
 if(!allowed.includes(String(q.from?.id))||!(await isSubscriptionActive())){await telegram("answerCallbackQuery",{callback_query_id:q.id,text:"Dispatcher access required",show_alert:true});return NextResponse.json({ok:true});}
 const [action,id,num]=String(q.data||"").split(":");
 if(!uuid(id))return NextResponse.json({ok:true});
 const chat=q.message.chat.id;const {data:o}=await db.from("pickup_orders").select("id,phone,status").eq("id",id).maybeSingle();
 if(!o||o.status==="completed"){await telegram("answerCallbackQuery",{callback_query_id:q.id,text:"Pickup is no longer active"});return NextResponse.json({ok:true});}
 if(action==="call"){await telegram("sendMessage",{chat_id:chat,text:"Call customer: "+o.phone});}
 if(action==="send"&&o.status==="pending"){
 const {data:trucks}=await db.from("trucks").select("truck_number").order("truck_number");
 await telegram("sendMessage",{chat_id:chat,text:"Select a truck for pickup "+id.slice(0,8),reply_markup:{inline_keyboard:(trucks||[]).map(t=>[{text:"TRUCK #"+t.truck_number,callback_data:"assign:"+id+":"+t.truck_number}])}});
 }
 if(action==="assign"&&/^\d+$/.test(num||"")){
 const {data:t}=await db.from("trucks").select("id").eq("truck_number",Number(num)).maybeSingle();
 const ok=t&&await assignPickup(id,t.id);await telegram("sendMessage",{chat_id:chat,text:ok?"Pickup assigned to TRUCK #"+num:"Pickup already assigned or truck unavailable."});
 }
 await telegram("answerCallbackQuery",{callback_query_id:q.id});return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Temporary failure"},{status:500});}
}
