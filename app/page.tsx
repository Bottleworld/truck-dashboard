import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {MANAGER_COOKIE,verifyManagerSession} from "@/lib/managerAuth";
import {OWNER_COOKIE_NAME,isOwnerCookieValid} from "@/lib/siteOwner";
import PickupPage from "./pickup/page";
export const dynamic="force-dynamic";
export default async function HomePage(){
 const jar=await cookies();
 if(verifyManagerSession(jar.get(MANAGER_COOKIE)?.value)||isOwnerCookieValid(jar.get(OWNER_COOKIE_NAME)?.value))redirect("/staff");
 return <PickupPage/>;
}
