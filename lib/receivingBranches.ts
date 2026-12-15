export const BRANCHES = [
  { id: "moffat", address: "350 Moffat St, Brooklyn, NY 11207" },
  { id: "liberty", address: "576 Liberty Ave, Brooklyn, NY 11207" },
  { id: "decatur", address: "16-60 Decatur St, Ridgewood, NY 11385" },
] as const;
export type BranchId = typeof BRANCHES[number]["id"];
export type BranchSource = "automatic" | "manual";
export type ReceivingLocation = { branch: BranchId; source: BranchSource };
export type BranchPoint = { id: BranchId; lat: number; lon: number };
// Public branch coordinates resolved successfully in the Vercel preview using NYC GeoSearch / public geocoders.
export const BRANCH_POINTS: BranchPoint[] = [
  {id:"moffat",lat:40.6912651,lon:-73.9024799},
  {id:"liberty",lat:40.6753602,lon:-73.8885477},
  {id:"decatur",lat:40.695420601878,lon:-73.900589531176},
];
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
