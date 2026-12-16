export const MIN_PICKUP_CONTAINERS = 2_000;
export const ORDER_FIELDS = "id,customer_name,phone,address,estimated_count,actual_count,status,truck_id,truck_number,created_at,completed_at,telegram_sent";
export type PickupOrder = {id:string;customer_name:string;phone:string;address:string;estimated_count:number;actual_count:number|null;status:"pending"|"assigned"|"completed";truck_id:string|null;truck_number:number|null;created_at:string;completed_at:string|null;telegram_sent:boolean};
export type PickupTruck = {id:string;truck_number:number;truck_name:string};
export const money=(count:number)=>"$"+(count*5/100).toFixed(2);
export const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
