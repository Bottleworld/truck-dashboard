export type ReceivingLocation = { id: string; business_name: string; address: string; active: boolean };
export function isLocationId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
export function reportTitle(session: {location_name?:string|null;is_custom_truck?:boolean;customer_name?:string|null;truck_id?:string|null}) {
  return session.location_name || (session.is_custom_truck ? "Customer: "+(session.customer_name || "N/A") : "Truck #"+(session.truck_id ?? "N/A"));
}
