import { createHash,createHmac,randomBytes,timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { ADMIN_COOKIE,verifyAdminCookie } from "@/lib/adminSession";
import { isSubscriptionActive } from "@/lib/subscriptionAccess";
import { ORDER_FIELDS,uuid } from "./pickups";
export const DRIVER_COOKIE="bw_pickup_driver";
export const digest=(v:string)=>createHash("sha256").update(v).digest("hex");
export const sameOrigin=(r:NextRequest)=>r.headers.get("origin")===r.nextUrl.origin;
export const admin=(r:NextRequest)=>verifyAdminCookie(r.cookies.get(ADMIN_COOKIE)?.value);
export const newDriverToken=()=>randomBytes(32).toString("base64url");
export function pickupAccessMode(): "public" | "admin-test" | "closed" {
 const setting = process.env.PICKUP_REQUESTS_ENABLED;
 if (setting === "true") return "public";
 if (setting === "admin-test" && process.env.VERCEL_ENV === "production") return "admin-test";
 return "closed";
}
export async function driver(r:NextRequest) {
 const token=r.cookies.get(DRIVER_COOKIE)?.value;
 if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token)||!(await isSubscriptionActive()))return null;
 const {data,error}=await db.from("pickup_driver_devices").select("truck_id").eq("token_hash",digest(token)).gt("expires_at",new Date().toISOString()).maybeSingle();
 return error?null:data?.truck_id??null;
}
export function requestHash(r:NextRequest) {
 const secret=process.env.MANAGER_SESSION_SECRET;
 if(!secret)throw new Error("Unavailable");
 return createHmac("sha256",secret).update("pickup:"+ (r.headers.get("x-vercel-forwarded-for")||r.headers.get("x-forwarded-for")||"unknown").split(",")[0].trim()).digest("hex");
}
export async function assignPickup(id:string,truckId:string) {
 if(!uuid(id)||!uuid(truckId))return false;
 const {data:t}=await db.from("trucks").select("id,truck_number").eq("id",truckId).maybeSingle();
 if(!t)return false;
 const {data,error}=await db.from("pickup_orders").update({status:"assigned",truck_id:t.id,truck_number:t.truck_number}).eq("id",id).eq("status","pending").select("id").maybeSingle();
 return !error&&!!data;
}
class TelegramRateLimit extends Error {
 constructor(readonly seconds: number) { super("Telegram rate limit"); }
}
export async function telegram(method:string,body:object) {
 const token=process.env.PICKUP_TELEGRAM_BOT_TOKEN;
 if(!token)throw new Error("Telegram not configured");
 const res=await fetch("https://api.telegram.org/bot"+token+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(5000)});
 const result=await res.json();
 if (res.status === 429 && Number.isSafeInteger(result.parameters?.retry_after) && result.parameters.retry_after > 0) {
   throw new TelegramRateLimit(result.parameters.retry_after);
 }
 if(!res.ok||!result.ok)throw new Error("Telegram delivery failed");
 return result.result;
}
export async function telegramConfig() {
 const {data,error}=await db.from("pickup_telegram_config").select("chat_id,dispatcher_id,webhook_tested_at").eq("id",1).maybeSingle();
 if(error)return null;
 return data;
}
export function telegramWebhookSecret() {
 const secret=process.env.MANAGER_SESSION_SECRET;
 if(!secret||secret.length<32)return "";
 return createHmac("sha256",secret).update("bottleworld:pickup:telegram:webhook:v1").digest("hex");
}
export async function notifyPickup(id: string, manual = false): Promise<boolean> {
 if (process.env.VERCEL_ENV !== "production" || pickupAccessMode() === "closed") return false;
 const { data: attempt, error: claimError } = await db.rpc("claim_pickup_telegram", { p_id: id, p_manual: manual });
 if (claimError || !attempt) return false;

 let delivered = false;
 let retryAt: string | undefined;
 try {
   const config = await telegramConfig();
   const chat = config?.chat_id;
   if (chat && config.webhook_tested_at && telegramWebhookSecret()) {
     const { data: o, error } = await db.from("pickup_orders")
       .select(ORDER_FIELDS).eq("id", id).eq("status", "pending").eq("telegram_sent", false).maybeSingle();
     if (error) throw new Error("Pickup read failed");
     if (o) {
       await telegram("sendMessage",{chat_id:chat,text:"NEW PICKUP REQUEST\nOrder: "+o.id.slice(0,8)+"\nCustomer: "+o.customer_name+"\nPhone: "+o.phone+"\nAddress: "+o.address+"\nContainers: "+o.estimated_count+"\nEstimated payout: $"+(o.estimated_count*0.05).toFixed(2),reply_markup:{inline_keyboard:[[{text:"Call Customer",callback_data:"call:"+id},{text:"Send it to Driver",callback_data:"send:"+id}]]}});
       delivered = true;
     }
   }
 } catch (error) {
   if (error instanceof TelegramRateLimit) {
     retryAt = new Date(Date.now() + Math.max(60, error.seconds) * 1000).toISOString();
   }
 }
 const { data, error } = await db.from("pickup_orders").update({
   telegram_sent: delivered,
   telegram_lease_until: null,
   ...(retryAt ? { telegram_retry_at: retryAt } : {}),
 }).eq("id", id).eq("telegram_attempts", attempt).select("id").maybeSingle();
 return delivered && !error && !!data;
}
export function webhookAuthorized(r:NextRequest) {
 const expected=telegramWebhookSecret();
 const actual=r.headers.get("x-telegram-bot-api-secret-token")||"";
 return expected.length>=32&&/^[a-f0-9]{64}$/.test(actual)&&actual.length===expected.length&&timingSafeEqual(Buffer.from(actual),Buffer.from(expected));
}
