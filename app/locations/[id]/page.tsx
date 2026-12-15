import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isLocationId } from "@/lib/receivingLocations";
import ReceivingReportForm from "@/app/components/ReceivingReportForm";
export const dynamic = "force-dynamic";
export default async function LocationPage({params}:{params:Promise<{id:string}>}) {
  const {id} = await params;
  if (!isLocationId(id)) notFound();
  const {data,error} = await supabaseAdmin.from("receiving_locations").select("id,business_name,address,active").eq("id",id).eq("active",true).maybeSingle();
  if (error) throw new Error("Unable to load receiving location");
  if (!data) notFound();
  return <ReceivingReportForm key={id} id={id} location={data} />;
}
