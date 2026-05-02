import { cookies } from "next/headers";
import { AnalyticsDashboard } from "@/components/AnalyticsDashboard";
import { MeetingCostTracker } from "@/components/MeetingCostTracker";
import { ParticipantManager } from "@/components/ParticipantManager";
import { UnlockAccessForm } from "@/components/UnlockAccessForm";
import { ACCESS_COOKIE_NAME, hasPaidAccess } from "@/lib/auth";
import { buildAnalytics, calculateMeetingCost, mapParticipantsForMeeting } from "@/lib/cost-calculator";
import { getActiveMeeting, getParticipants, listMeetings } from "@/lib/database";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  const accessGranted = hasPaidAccess(cookieValue);
  const paymentLink = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK as string;

  if (!accessGranted) {
    return (
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <section className="rounded-2xl border border-white/10 bg-[#101a2b] p-6 sm:p-8">
          <h1 className="text-3xl font-semibold text-white">Dashboard Access Required</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            This dashboard is available to paid subscribers. Complete checkout, then unlock with your billing email.
            Access is stored in a secure cookie for future visits.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <a
              href={paymentLink}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg bg-cyan-500 px-4 py-2.5 text-center text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
            >
              Buy Access for $9/mo
            </a>
            <a
              href="/"
              className="rounded-lg border border-white/20 px-4 py-2.5 text-center text-sm font-semibold text-slate-200 transition hover:bg-white/5"
            >
              Back to Product Page
            </a>
          </div>

          <div className="mt-6">
            <UnlockAccessForm />
          </div>
        </section>
      </main>
    );
  }

  const [participants, meetings, activeMeeting] = await Promise.all([getParticipants(), listMeetings(120), getActiveMeeting()]);

  const activeSnapshot =
    activeMeeting !== null ? calculateMeetingCost(activeMeeting, mapParticipantsForMeeting(activeMeeting, participants)) : null;

  const analytics = buildAnalytics(meetings.filter((meeting) => meeting.endedAt !== null), participants);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <header className="rounded-2xl border border-white/10 bg-[#101a2b] p-6">
        <h1 className="text-3xl font-semibold text-white">Slack Meeting Cost Dashboard</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">
          Monitor live meeting spend, manage participant salary inputs, and review historical cost trends to reduce
          unnecessary coordination overhead.
        </p>
      </header>

      <MeetingCostTracker
        initialData={{
          activeMeeting,
          activeSnapshot,
          meetings,
          participants,
          analytics,
        }}
      />
      <ParticipantManager initialParticipants={participants} />
      <AnalyticsDashboard initialAnalytics={analytics} />
    </main>
  );
}
