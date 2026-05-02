import { isAfter, isBefore, parseISO } from "date-fns";
import { NextResponse } from "next/server";
import { fetchUpcomingCalendarMeetings, isCalendarConfigured } from "@/lib/calendar-client";
import { addParticipant, getParticipants, startMeeting } from "@/lib/database";

const DEFAULT_ANNUAL_SALARY = Number(process.env.DEFAULT_ANNUAL_SALARY ?? 120000);

export async function POST() {
  if (!isCalendarConfigured()) {
    return NextResponse.json(
      {
        synced: false,
        message:
          "Google Calendar is not configured. Set GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY, and GOOGLE_CALENDAR_ID.",
      },
      { status: 400 },
    );
  }

  try {
    const [events, participants] = await Promise.all([fetchUpcomingCalendarMeetings(24), getParticipants()]);

    const now = new Date();
    const activeEvent = events.find((event) => {
      const starts = parseISO(event.startAt);
      const ends = parseISO(event.endAt);
      return (isBefore(starts, now) || starts.getTime() === now.getTime()) && isAfter(ends, now);
    });

    if (!activeEvent) {
      return NextResponse.json({ synced: true, activeMeetingFound: false, scannedEvents: events.length });
    }

    const participantIds: string[] = [];

    for (const email of activeEvent.attendeeEmails) {
      const existing = participants.find((participant) => participant.email === email.toLowerCase());
      if (existing) {
        participantIds.push(existing.id);
        continue;
      }

      const participant = await addParticipant({
        name: email.split("@")[0]?.replace(/[._-]/g, " ") || email,
        email,
        annualSalary: DEFAULT_ANNUAL_SALARY,
      });

      participantIds.push(participant.id);
    }

    const meeting = await startMeeting({
      title: activeEvent.title,
      source: "calendar",
      participantIds,
      startedAt: activeEvent.startAt,
      calendarEventId: activeEvent.id,
    });

    return NextResponse.json({
      synced: true,
      activeMeetingFound: true,
      meeting,
      scannedEvents: events.length,
    });
  } catch (error) {
    return NextResponse.json(
      {
        synced: false,
        message: "Calendar sync failed.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
