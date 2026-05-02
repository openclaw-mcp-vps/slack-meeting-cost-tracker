const faqItems = [
  {
    question: "How does the tracker calculate live meeting cost?",
    answer:
      "Each participant gets an hourly rate from their annual salary. During an active meeting, the app multiplies the combined hourly rate by elapsed meeting time and updates cost in real time.",
  },
  {
    question: "How does this connect with Slack and Google Calendar?",
    answer:
      "Slack webhooks mark meeting start and end events. Google Calendar sync detects active meetings and attendee lists so costs are captured even when meetings begin outside Slack.",
  },
  {
    question: "Can managers use this with a 10 to 100 person team?",
    answer:
      "Yes. Teams in that range typically run frequent recurring meetings, and this tool surfaces where coordination spend is highest so managers can cut low-value meetings quickly.",
  },
  {
    question: "What happens after payment?",
    answer:
      "After checkout, Stripe sends a webhook to confirm purchase. Enter the same billing email in the unlock form and the dashboard opens with cookie-based access.",
  },
];

export default function LandingPage() {
  const paymentLink = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK as string;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <header className="rounded-2xl border border-white/10 bg-[#101a2b]/90 p-6 shadow-[0_0_0_1px_rgba(34,211,238,0.06),0_30px_90px_-45px_rgba(34,211,238,0.55)] sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center rounded-full border border-cyan-300/30 bg-cyan-400/10 px-3 py-1 text-xs font-medium tracking-[0.18em] text-cyan-200">
            team-coordination product
          </div>
          <div className="text-xs text-slate-400">Built for team leads and managers (10+ employees)</div>
        </div>

        <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-tight text-white sm:text-5xl">
          Calculate real-time cost of Slack meetings before they consume your team budget.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
          Slack Meeting Cost Tracker combines Slack activity, calendar context, and participant salary data to expose the
          true cost of every minute in a meeting. Teams lose billions on unnecessary meetings; this makes waste visible
          instantly.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href={paymentLink}
            className="rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
            target="_blank"
            rel="noreferrer"
          >
            Buy for $9/mo
          </a>
          <a
            href="/dashboard"
            className="rounded-lg border border-white/20 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/5"
          >
            Open Dashboard
          </a>
        </div>
      </header>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        <article className="rounded-xl border border-white/10 bg-[#0f1623] p-5">
          <p className="text-sm uppercase tracking-[0.15em] text-slate-400">Problem</p>
          <p className="mt-2 text-xl font-semibold text-white">Hidden meeting spend</p>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Most teams see payroll as a monthly number, not as live cost while meetings are running. That delay hides
            expensive habits and blocks accountability.
          </p>
        </article>
        <article className="rounded-xl border border-white/10 bg-[#0f1623] p-5">
          <p className="text-sm uppercase tracking-[0.15em] text-slate-400">Solution</p>
          <p className="mt-2 text-xl font-semibold text-white">Live cost telemetry</p>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Every active meeting gets a running burn rate, total spend, and participant footprint so managers can cut,
            shorten, or redesign recurring meetings based on actual dollars.
          </p>
        </article>
        <article className="rounded-xl border border-white/10 bg-[#0f1623] p-5">
          <p className="text-sm uppercase tracking-[0.15em] text-slate-400">Outcome</p>
          <p className="mt-2 text-xl font-semibold text-white">Less waste, faster decisions</p>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Teams recover focus time and keep high-value collaboration while removing low-impact syncs that drain
            productivity and budget.
          </p>
        </article>
      </section>

      <section className="mt-10 rounded-2xl border border-white/10 bg-[#0f1623] p-6 sm:p-8">
        <h2 className="text-2xl font-semibold text-white">Why managers pay for this</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#101d2f] p-4">
            <p className="text-sm font-semibold text-cyan-200">Identify expensive recurring meetings</p>
            <p className="mt-2 text-sm text-slate-300">
              Spot weekly syncs that consume thousands per month and prioritize redesigning the most expensive workflows.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#101d2f] p-4">
            <p className="text-sm font-semibold text-cyan-200">Coach teams with objective data</p>
            <p className="mt-2 text-sm text-slate-300">
              Use cost-per-decision and burn-rate trends to train teams toward shorter, focused meetings with clear
              owners and outcomes.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#101d2f] p-4">
            <p className="text-sm font-semibold text-cyan-200">Protect execution time</p>
            <p className="mt-2 text-sm text-slate-300">
              Balance collaboration with deep work by proving where meeting load harms shipping velocity.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#101d2f] p-4">
            <p className="text-sm font-semibold text-cyan-200">Report coordination efficiency</p>
            <p className="mt-2 text-sm text-slate-300">
              Show leadership exactly how meeting cost trends improve after process changes.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-white/10 bg-[#0f1623] p-6">
          <h2 className="text-2xl font-semibold text-white">Pricing</h2>
          <p className="mt-2 text-sm text-slate-300">Simple subscription for managers who need cost visibility now.</p>
          <div className="mt-4 rounded-xl border border-cyan-300/25 bg-cyan-500/10 p-5">
            <p className="text-sm uppercase tracking-[0.15em] text-cyan-200">Slack Meeting Cost Tracker</p>
            <p className="mt-2 text-4xl font-bold text-white">
              $9<span className="text-lg font-medium text-slate-300">/month</span>
            </p>
            <ul className="mt-4 space-y-2 text-sm text-slate-200">
              <li>Live cost dashboard for active meetings</li>
              <li>Participant salary and hourly rate management</li>
              <li>Google Calendar sync for active meeting detection</li>
              <li>Historical cost analytics by day and by meeting</li>
              <li>Webhook-ready purchase unlocking via Stripe</li>
            </ul>
            <a
              href={paymentLink}
              className="mt-5 inline-flex rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
              target="_blank"
              rel="noreferrer"
            >
              Subscribe Now
            </a>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0f1623] p-6">
          <h2 className="text-2xl font-semibold text-white">FAQ</h2>
          <div className="mt-4 space-y-4">
            {faqItems.map((item) => (
              <article key={item.question} className="rounded-lg border border-white/10 bg-[#101d2f] p-4">
                <p className="text-sm font-semibold text-white">{item.question}</p>
                <p className="mt-2 text-sm text-slate-300">{item.answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
