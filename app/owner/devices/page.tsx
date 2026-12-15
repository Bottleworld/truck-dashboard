import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import Icon from "../../components/Icon";
import { OWNER_COOKIE_NAME, isOwnerCookieValid } from "@/lib/siteOwner";
import OwnerDeviceDashboard from "./OwnerDeviceDashboard";

export const dynamic = "force-dynamic";

export default async function OwnerDevicesPage() {
  if (!isOwnerCookieValid((await cookies()).get(OWNER_COOKIE_NAME)?.value)) {
    redirect("/");
  }
  return (
    <main className="bw-page" style={{ colorScheme: "light" }}>
      <div className="mx-auto max-w-5xl">
        <Link href="/dashboard" className="bw-btn bw-btn-secondary mb-7">
          <Icon name="arrow-left" size={16} />Back to Dashboard
        </Link>
        <header className="mb-8">
          <p className="bw-eyebrow">Owner only</p>
          <h1 className="bw-heading mt-2">Website Device Activity</h1>
          <p className="mt-3 max-w-3xl text-slate-600">
            Approximate devices visiting Bottle World. Counts start when this feature was enabled.
            One browser with its cookie is counted once, even after repeat visits.
          </p>
        </header>
        <OwnerDeviceDashboard />
      </div>
    </main>
  );
}
