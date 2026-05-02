"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { differenceInMinutes, parseISO } from "date-fns";
import type { Meeting, MeetingCostSnapshot, Participant } from "@/lib/types";

interface MeetingsPayload {
  activeMeeting: Meeting | null;
  activeSnapshot: MeetingCostSnapshot | null;
  meetings: Meeting[];
  participants: Participant[];
  analytics: {
    totalSpend: number;
    totalHours: number;
    avgCostPerMeeting: number;
    byDay: Array<{ day: string; cost: number; hours: number }>;
    byMeeting: Array<{ name: string; cost: number; date: string }>;
  };
}

interface MeetingCostTrackerProps {
  initialData: MeetingsPayload;
}

export function MeetingCostTracker({ initialData }: MeetingCostTrackerProps) {
  const [data, setData] = useState<MeetingsPayload>(initialData);
  const [meetingTitle, setMeetingTitle] = useState("Product Sync");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState(Date.now());
  const [nowMs, setNowMs] = useState(Date.now());

  async function refresh() {
    const response = await fetch("/api/meetings", { cache: "no-store" });
    const payload = (await response.json()) as MeetingsPayload;
    setData(payload);
    setLastFetchedAt(Date.now());
  }

  useEffect(() => {
    const interval = setInterval(() => {
      void refresh();
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const ticker = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(ticker);
  }, []);

  const liveCost = useMemo(() => {
    const snapshot = data.activeSnapshot;
    if (!snapshot) {
      return 0;
    }

    const secondsSinceFetch = Math.max(0, Math.round((nowMs - lastFetchedAt) / 1000));
    const additionalCost = (snapshot.burnRatePerMinute / 60) * secondsSinceFetch;
    return Number((snapshot.totalCost + additionalCost).toFixed(2));
  }, [data.activeSnapshot, nowMs, lastFetchedAt]);

  const activeDurationMinutes = useMemo(() => {
    if (!data.activeMeeting) {
      return 0;
    }

    return Math.max(0, differenceInMinutes(new Date(), parseISO(data.activeMeeting.startedAt)));
  }, [data.activeMeeting, nowMs]);

  async function handleStartMeeting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/meetings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title: meetingTitle }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { message?: string };
        setError(payload.message ?? "Unable to start meeting.");
        return;
      }

      await refresh();
    } catch {
      setError("Network error while starting meeting.");
    } finally {
      setLoading(false);
    }
  }

  async function handleEndMeeting() {
    if (!data.activeMeeting) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/meetings/${data.activeMeeting.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "end" }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { message?: string };
        setError(payload.message ?? "Unable to end meeting.");
        return;
      }

      await refresh();
    } catch {
      setError("Network error while ending meeting.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCalendarSync() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/calendar/sync", {
        method: "POST",
      });

      if (!response.ok) {
        const payload = (await response.json()) as { message?: string };
        setError(payload.message ?? "Calendar sync failed.");
        return;
      }

      await refresh();
    } catch {
      setError("Network error during calendar sync.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-white/15 bg-[#0f1623] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-white">Live Meeting Cost Tracker</h3>
        <button
          type="button"
          disabled={loading}
          onClick={handleCalendarSync}
          className="rounded-lg border border-cyan-400/40 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/10 disabled:opacity-50"
        >
          Sync Active Calendar Meeting
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-white/10 bg-[#101d2f] p-4">
          <p className="text-xs uppercase tracking-[0.15em] text-slate-400">Current Cost</p>
          <p className="mt-2 text-3xl font-bold text-cyan-300">${liveCost.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#101d2f] p-4">
          <p className="text-xs uppercase tracking-[0.15em] text-slate-400">Burn Rate</p>
          <p className="mt-2 text-3xl font-bold text-white">
            ${data.activeSnapshot?.burnRatePerMinute.toFixed(2) ?? "0.00"}
            <span className="text-base text-slate-400"> / min</span>
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#101d2f] p-4">
          <p className="text-xs uppercase tracking-[0.15em] text-slate-400">Duration</p>
          <p className="mt-2 text-3xl font-bold text-white">{activeDurationMinutes} min</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <form onSubmit={handleStartMeeting} className="flex flex-1 flex-wrap items-center gap-2">
          <input
            value={meetingTitle}
            onChange={(event) => setMeetingTitle(event.target.value)}
            placeholder="Meeting title"
            className="min-w-[220px] flex-1 rounded-lg border border-white/20 bg-[#0b1320] px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-400/40 focus:ring"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Start Manual Meeting
          </button>
        </form>

        {data.activeMeeting ? (
          <button
            type="button"
            disabled={loading}
            onClick={handleEndMeeting}
            className="rounded-lg border border-rose-400/40 px-4 py-2 text-sm font-semibold text-rose-300 transition hover:bg-rose-400/10 disabled:cursor-not-allowed disabled:opacity-60"
          >
            End Active Meeting
          </button>
        ) : null}
      </div>

      {data.activeMeeting ? (
        <div className="mt-3 rounded-lg border border-cyan-300/25 bg-cyan-500/10 px-3 py-2 text-sm text-cyan-100">
          Tracking <span className="font-semibold">{data.activeMeeting.title}</span> with {data.activeSnapshot?.participantCount ?? 0} participants.
        </div>
      ) : (
        <div className="mt-3 rounded-lg border border-amber-300/25 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
          No live meeting detected. Start one manually or sync from Google Calendar.
        </div>
      )}

      {error ? <p className="mt-3 text-sm text-rose-300">{error}</p> : null}

      <div className="mt-5 overflow-hidden rounded-lg border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#111d2f] text-slate-300">
            <tr>
              <th className="px-3 py-2 font-medium">Meeting</th>
              <th className="px-3 py-2 font-medium">Source</th>
              <th className="px-3 py-2 font-medium">Participants</th>
              <th className="px-3 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {data.meetings.slice(0, 8).map((meeting) => (
              <tr key={meeting.id} className="border-t border-white/10 text-slate-200">
                <td className="px-3 py-2">{meeting.title}</td>
                <td className="px-3 py-2 capitalize">{meeting.source}</td>
                <td className="px-3 py-2">{meeting.participantIds.length}</td>
                <td className="px-3 py-2">{meeting.endedAt ? "Ended" : "Live"}</td>
              </tr>
            ))}
            {data.meetings.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-5 text-center text-slate-400">
                  No meeting history yet. Start a meeting to generate your first cost timeline.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
