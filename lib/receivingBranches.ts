export const BRANCHES = [
  { id: "moffat", address: "350 Moffat St, Brooklyn, NY 11207", search: "350 Moffat Street, Brooklyn, NY 11237", number: "350", street: "moffat", bbl: "3034480118" },
  { id: "liberty", address: "576 Liberty Ave, Brooklyn, NY 11207", search: "576 Liberty Avenue, Brooklyn, NY 11207", number: "576", street: "liberty", bbl: "3039800015" },
  { id: "decatur", address: "16-60 Decatur St, Ridgewood, NY 11385", search: "16-60 Decatur Street, Queens, NY 11385", number: "16-60", street: "decatur", bbl: null },
] as const;
export type BranchId = typeof BRANCHES[number]["id"];
export type BranchSource = "automatic" | "manual";
export type ReceivingLocation = { branch: BranchId; source: BranchSource };
export type BranchPoint = { id: BranchId; lat: number; lon: number };
export function isBranchId(value: unknown): value is BranchId {
  return BRANCHES.some(b => b.id === value);
}
export function branchAddress(value: unknown): string {
  return BRANCHES.find(b => b.id === value)?.address ?? "Not recorded";
}
export function locationLabel(branch: unknown, source: unknown): string {
  return branchAddress(branch) + (source === "manual" && isBranchId(branch) ? " (manual)" : "");
}
function distance(lat: number, lon: number, p: BranchPoint) {
  const rad = Math.PI / 180;
  const a = Math.sin((p.lat-lat)*rad/2)**2 + Math.cos(lat*rad)*Math.cos(p.lat*rad)*Math.sin((p.lon-lon)*rad/2)**2;
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1,a)));
}
// Do not guess a branch if the device is far away, accuracy is poor, or branches overlap.
export function matchBranch(lat: number, lon: number, accuracy: number, points: BranchPoint[]): BranchId | null {
  if (![lat,lon,accuracy].every(Number.isFinite) || accuracy < 0 || accuracy > 150 ||
      !BRANCHES.every(b => points.some(p => p.id === b.id))) return null;
  const ranked = points.map(p => ({id:p.id, meters:distance(lat,lon,p)})).sort((a,b)=>a.meters-b.meters);
  if (!ranked[0] || ranked[0].meters > 200 || ranked[1].meters-ranked[0].meters <= 2*accuracy) return null;
  return ranked[0].id;
}
