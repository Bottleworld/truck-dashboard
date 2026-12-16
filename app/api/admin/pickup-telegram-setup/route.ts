import {NextRequest,NextResponse} from "next/server";
import {createHmac,randomBytes,timingSafeEqual} from "node:crypto";
import {supabaseAdmin as db} from "@/lib/supabaseAdmin";
import {admin,sameOrigin,telegram,telegramConfig,telegramWebhookSecret} from "@/lib/pickupServer";
export const dynamic="force-dynamic";
const BOT="bottleworlddispatchbot";
const WEBHOOK="https://www.bottleworld.lol/api/pickup/telegram";
function sign(payload:string){const secret=process.env.MANAGER_SESSION_SECRET;if(!secret||secret.length<32)throw new Error("Not configured");return createHmac("sha256",secret).update("pickup-pair:"+payload).digest("hex").slice(0,24);}
function challenge(){const payload=Date.now().toString(36)+"_"+randomBytes(8).toString("hex");return payload+"_"+sign(payload);}
function valid(code:unknown){if(typeof code!=="string"||!(/^[a-z0-9]+_[a-f0-9]{16}_[a-f0-9]{24}$/.test(code)))return false;const [time,nonce,mac]=code.split("_");const age=Date.now()-parseInt(time,36);return age>=0&&age<600000&&timingSafeEqual(Buffer.from(mac),Buffer.from(sign(time+"_"+nonce)));}
async function bot(){const b=await telegram("getMe",{});if(String(b.username).toLowerCase()!==BOT)throw new Error("Wrong bot");return b.username;}
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(r:NextRequest){
 if(!admin(r))return reply({error:"Admin access required"},403);
 try{const username=await bot();const config=await telegramConfig();const info=await telegram("getWebhookInfo",{});return reply({username,paired:!!config,webhookActive:info.url===WEBHOOK,tested:!!config?.webhook_tested_at,challenge:challenge(),production:process.env.VERCEL_ENV==="production"});}catch{return reply({error:"Bot connection failed. Check the saved token and redeploy."},503);}
}
export async function POST(r:NextRequest){
 if(!admin(r)||!sameOrigin(r))return reply({error:"Admin access required"},403);
 try{
 await bot();
 const b=await r.json();
 if(b.action==="pair"){
 if(!valid(b.code))return reply({error:"Pairing code expired. Refresh this page."},400);
 const info=await telegram("getWebhookInfo",{});
 if(info.url)return reply({error:"This bot already has a webhook. Existing connection was not changed."},409);
 const updates=await telegram("getUpdates",{limit:100,timeout:0,allowed_updates:["message","callback_query"]});
 const match=updates.find((u:any)=>u.message?.chat?.type==="private"&&u.message?.from?.id===u.message?.chat?.id&&u.message?.text==="/start "+b.code&&Math.abs(Date.now()-Number(u.message?.date)*1000)<600000);
 if(!match)return reply({error:"Send the exact pairing command to the bot, then try again."},404);
 const chat=String(match.message.chat.id);
 await telegram("sendMessage",{chat_id:chat,text:"Bottle World Dispatch: private dispatcher chat connected. No customer data has been sent. The live webhook test is the next step."});
 const {error}=await db.from("pickup_telegram_config").upsert({id:1,chat_id:chat,dispatcher_id:chat,paired_at:new Date().toISOString(),webhook_tested_at:null});
 if(error)throw new Error("Save failed");
 return reply({success:true,message:"Dispatcher chat paired. Check your Telegram for the test message."});
 }
 if(b.action==="webhook"){
 if(process.env.VERCEL_ENV!=="production")return reply({error:"Webhook registration is available only on the live site."},409);
 const config=await telegramConfig();if(!config)return reply({error:"Pair your dispatcher chat first."},400);
 const info=await telegram("getWebhookInfo",{});
 if(info.url&&info.url!==WEBHOOK)return reply({error:"Another webhook is configured; it was not overwritten."},409);
 const secret=telegramWebhookSecret();if(!secret)throw new Error("Missing signing secret");
 await telegram("setWebhook",{url:WEBHOOK,secret_token:secret,allowed_updates:["callback_query"],drop_pending_updates:false});
 await telegram("sendMessage",{chat_id:config.chat_id,text:"Bottle World Dispatch — press the button to verify live connection.",reply_markup:{inline_keyboard:[[{text:"Verify Connection",callback_data:"bw_connection_test"}]]}});
 return reply({success:true,message:"Webhook registered. Press Verify Connection in Telegram."});
 }
 return reply({error:"Invalid action"},400);
 }catch{return reply({error:"Telegram setup failed. No credentials were exposed."},503);}
}
