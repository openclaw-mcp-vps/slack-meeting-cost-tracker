import { addHours } from "date-fns";
import { google } from "googleapis";

export interface CalendarMeeting {
  id: string;
  title: string;
  startAt: string;
  endAt: string;
  attendeeEmails: string[];
}

export function isCalendarConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY &&
      process.env.GOOGLE_CALENDAR_ID,
  );
}

function getCalendarClient() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;

  if (!email || !privateKey) {
    throw new Error("Google Calendar credentials are missing.");
  }

  const auth = new google.auth.JWT({
    email,
    key: privateKey.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/calendar.readonly"],
  });

  return google.calendar({ version: "v3", auth });
}

export async function fetchUpcomingCalendarMeetings(hoursAhead = 12): Promise<CalendarMeeting[]> {
  const calendarId = process.env.GOOGLE_CALENDAR_ID ?? "primary";

  if (!isCalendarConfigured()) {
    return [];
  }

  const calendar = getCalendarClient();
  const now = new Date();

  const response = await calendar.events.list({
    calendarId,
    timeMin: now.toISOString(),
    timeMax: addHours(now, hoursAhead).toISOString(),
    singleEvents: true,
    orderBy: "startTime",
    maxResults: 50,
  });

  const items = response.data.items ?? [];

  return items
    .map((item) => {
      const startAt = item.start?.dateTime;
      const endAt = item.end?.dateTime;

      if (!startAt || !endAt) {
        return null;
      }

      return {
        id: item.id ?? `${startAt}-${endAt}`,
        title: item.summary || "Untitled calendar meeting",
        startAt,
        endAt,
        attendeeEmails:
          item.attendees
            ?.map((attendee) => attendee.email)
            .filter((email): email is string => Boolean(email))
            .map((email) => email.toLowerCase()) ?? [],
      };
    })
    .filter((meeting): meeting is CalendarMeeting => Boolean(meeting));
}
