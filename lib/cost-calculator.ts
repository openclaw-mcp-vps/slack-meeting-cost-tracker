import { differenceInSeconds, format, parseISO } from "date-fns";
import type { Meeting, MeetingCostSnapshot, Participant } from "@/lib/types";

const SECONDS_PER_HOUR = 3600;

export function calculateMeetingCost(meeting: Meeting, participants: Participant[]): MeetingCostSnapshot {
  const startedAt = parseISO(meeting.startedAt);
  const endedAt = meeting.endedAt ? parseISO(meeting.endedAt) : new Date();
  const totalSeconds = Math.max(0, differenceInSeconds(endedAt, startedAt));
  const totalHours = totalSeconds / SECONDS_PER_HOUR;

  const burnRatePerHour = participants.reduce((total, participant) => total + participant.hourlyRate, 0);
  const totalCost = burnRatePerHour * totalHours;

  return {
    meetingId: meeting.id,
    title: meeting.title,
    minutesElapsed: Math.round(totalSeconds / 60),
    burnRatePerMinute: Number((burnRatePerHour / 60).toFixed(2)),
    totalCost: Number(totalCost.toFixed(2)),
    participantCount: participants.length,
    startedAt: meeting.startedAt,
    endedAt: meeting.endedAt,
  };
}

export function mapParticipantsForMeeting(meeting: Meeting, participants: Participant[]): Participant[] {
  const scoped = participants.filter((participant) => meeting.participantIds.includes(participant.id));

  if (scoped.length > 0) {
    return scoped;
  }

  return participants;
}

export function buildAnalytics(meetings: Meeting[], participants: Participant[]): {
  totalSpend: number;
  totalHours: number;
  avgCostPerMeeting: number;
  byDay: Array<{ day: string; cost: number; hours: number }>;
  byMeeting: Array<{ name: string; cost: number; date: string }>;
} {
  const byDayMap = new Map<string, { cost: number; hours: number }>();
  const byMeeting: Array<{ name: string; cost: number; date: string }> = [];

  let totalSpend = 0;
  let totalHours = 0;

  for (const meeting of meetings) {
    if (!meeting.endedAt) {
      continue;
    }

    const meetingParticipants = mapParticipantsForMeeting(meeting, participants);
    const snapshot = calculateMeetingCost(meeting, meetingParticipants);

    const hours = snapshot.minutesElapsed / 60;
    totalSpend += snapshot.totalCost;
    totalHours += hours;

    const day = format(parseISO(meeting.startedAt), "MMM d");
    const existing = byDayMap.get(day) ?? { cost: 0, hours: 0 };
    byDayMap.set(day, {
      cost: Number((existing.cost + snapshot.totalCost).toFixed(2)),
      hours: Number((existing.hours + hours).toFixed(2)),
    });

    byMeeting.push({
      name: meeting.title,
      cost: snapshot.totalCost,
      date: day,
    });
  }

  return {
    totalSpend: Number(totalSpend.toFixed(2)),
    totalHours: Number(totalHours.toFixed(2)),
    avgCostPerMeeting: meetings.length > 0 ? Number((totalSpend / meetings.length).toFixed(2)) : 0,
    byDay: Array.from(byDayMap.entries()).map(([day, values]) => ({ day, ...values })),
    byMeeting,
  };
}
