import PaymentReturn from "./PaymentReturn";
import Link from "next/link";
import Image from "next/image";
import Icon from "../components/Icon";

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ payment?: string }> }) {
  const { payment } = await searchParams;
  const sandbox = process.env.VERCEL_ENV !== "production" && process.env.STRIPE_SANDBOX_MODE === "true";
  const monthlyLink = sandbox
    ? "https://buy.stripe.com/test_eVqeVeah52c3gYfaO26oo00"
    : "https://buy.stripe.com/dRmcN79Wh8FY5Rf2u714402";
  const yearlyLink = sandbox
    ? "https://buy.stripe.com/test_6oUdRagFtg2T9vNe0e6oo01"
    : "https://buy.stripe.com/8x24gB7O94pI5Rf7Or14403";

  return (
    <main className="bw-public-page">
      <header className="bw-public-header">
        <Link href="/staff" className="bw-public-brand"><Image src="/icon.png" alt="" width={35} height={35} className="rounded-xl" />Bottle World</Link>
        <Link href="/staff" className="bw-btn bw-btn-secondary"><Icon name="arrow-left" size={16} />Back to sign in</Link>
      </header>
      <div className="mb-9 text-center sm:mb-12">
        <p className="bw-eyebrow mb-3">System subscription</p>
        <h1 className="bw-heading">Keep your operations moving.</h1>
        <p className="bw-subtitle mx-auto max-w-xl">Choose a plan to keep the truck dashboard, database storage, hosting, and system maintenance active.</p>
      </div>
      {sandbox && <p className="bw-callout mb-6">Stripe Sandbox — payments here are simulated. No real card will be charged.</p>}
      {payment === "success" && <PaymentReturn />}
      <div className="grid gap-5 sm:grid-cols-2">
        <section className="bw-plan">
          <div className="bw-section-header"><div className="bw-icon-tile"><Icon name="calendar" size={24} /></div><span className="bw-badge">Billed monthly</span></div>
          <h2 className="mt-6 text-lg font-semibold text-emerald-950">Monthly Plan</h2>
          <p className="bw-plan-price">$89.99<span> / month</span></p>
          <p className="text-sm leading-7 text-slate-500">Monthly database storage, hosting, maintenance, and dashboard access.</p>
          <ul className="bw-plan-features">
            <li><Icon name="check" size={16} />Truck receiving &amp; bottle counting</li>
            <li><Icon name="check" size={16} />Reports &amp; history</li>
            <li><Icon name="check" size={16} />Database storage &amp; hosting</li>
          </ul>
          <a href={monthlyLink} className="bw-btn bw-btn-secondary mt-auto w-full">Pay Monthly<Icon name="arrow-right" size={17} /></a>
          <p className="mt-4 text-center text-[11px] leading-5 text-slate-500">Automatically renews every month until canceled.</p>
        </section>
        <section className="bw-plan bw-plan-featured">
          <div className="bw-section-header"><div className="bw-icon-tile"><Icon name="shield" size={24} /></div><span className="bw-badge">Best Value</span></div>
          <h2 className="mt-6 text-lg font-semibold text-emerald-950">Yearly Plan</h2>
          <p className="bw-plan-price">$899<span> / year</span></p>
          <p className="text-sm leading-7 text-slate-500">Save $180.88 per year compared to the monthly plan.</p>
          <ul className="bw-plan-features">
            <li><Icon name="check" size={16} />Everything in the monthly plan</li>
            <li><Icon name="check" size={16} />A full year of dashboard access</li>
            <li><Icon name="check" size={16} />One annual payment</li>
          </ul>
          <a href={yearlyLink} className="bw-btn bw-btn-primary mt-auto w-full">Pay Yearly<Icon name="arrow-right" size={17} /></a>
          <p className="mt-4 text-center text-[11px] leading-5 text-slate-500">Automatically renews every year until canceled.</p>
        </section>
      </div>
      <p className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-500"><Icon name="lock" size={14} />Secure checkout by Stripe</p>
      <p className="mt-4 text-center text-xs"><Link href="/copyright" className="text-emerald-800 underline-offset-4 hover:underline">Copyright &amp; Intellectual Property Policy</Link></p>
    </main>
  );
}
