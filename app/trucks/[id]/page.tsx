"use client";
import { useParams } from "next/navigation";
import ReceivingReportForm from "@/app/components/ReceivingReportForm";
export default function TruckPage() {
  const id = useParams().id as string;
  return <ReceivingReportForm key={id} id={id} />;
}
