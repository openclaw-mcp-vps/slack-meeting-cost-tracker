import { createHmac, timingSafeEqual } from "crypto";
import { WebClient } from "@slack/web-api";

const slackClient = new WebClient(process.env.SLACK_BOT_TOKEN);
const FIVE_MINUTES = 60 * 5;

export type ParsedSlackMeetingEvent =
  | {
      kind: "start";
      title: string;
      participantEmails: string[];
      channelId: string | null;
    }
  | {
      kind: "end";
      channelId: string | null;
    }
  | {
      kind: "ignore";
    };

export function verifySlackSignature(rawBody: string, signature: string | null, timestamp: string | null): boolean {
  const signingSecret = process.env.SLACK_SIGNING_SECRET;

  if (!signingSecret) {
    return true;
  }

  if (!signature || !timestamp) {
    return false;
  }

  const unixTs = Number(timestamp);
  if (!Number.isFinite(unixTs)) {
    return false;
  }

  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - unixTs) > FIVE_MINUTES) {
    return false;
  }

  const base = `v0:${timestamp}:${rawBody}`;
  const expected = `v0=${createHmac("sha256", signingSecret).update(base).digest("hex")}`;

  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(signature);

  if (expectedBuffer.length !== providedBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, providedBuffer);
}

function pickString(record: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value;
    }
  }

  return null;
}

function extractEmails(payload: Record<string, unknown>): string[] {
  const fromParticipants = payload.participants;

  if (Array.isArray(fromParticipants)) {
    const participants = fromParticipants
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (typeof item === "object" && item !== null && "email" in item) {
          const email = (item as { email?: unknown }).email;
          return typeof email === "string" ? email : null;
        }

        return null;
      })
      .filter((item): item is string => Boolean(item));

    return [...new Set(participants.map((item) => item.toLowerCase()))];
  }

  return [];
}

export function parseSlackMeetingEvent(payload: Record<string, unknown>): ParsedSlackMeetingEvent {
  const event = (payload.event as Record<string, unknown> | undefined) ?? payload;
  const eventType = pickString(event, ["type", "event_type", "action", "status"]);

  if (!eventType) {
    return { kind: "ignore" };
  }

  const normalized = eventType.toLowerCase();
  const channelId = pickString(event, ["channel", "channel_id", "conversation", "conversation_id"]);

  if (normalized.includes("end") || normalized.includes("stopped")) {
    return {
      kind: "end",
      channelId,
    };
  }

  if (normalized.includes("start") || normalized.includes("started") || normalized.includes("huddle")) {
    return {
      kind: "start",
      title: pickString(event, ["title", "meeting_title", "name"]) ?? "Slack Huddle",
      participantEmails: extractEmails(event),
      channelId,
    };
  }

  return { kind: "ignore" };
}

export async function fetchSlackUsersByEmail(emails: string[]): Promise<Array<{ email: string; displayName: string }>> {
  if (!process.env.SLACK_BOT_TOKEN || emails.length === 0) {
    return [];
  }

  const users = await Promise.all(
    emails.map(async (email) => {
      try {
        const response = await slackClient.users.lookupByEmail({ email });
        const profile = response.user?.profile;

        return {
          email,
          displayName:
            profile?.display_name_normalized || profile?.real_name_normalized || response.user?.name || email,
        };
      } catch {
        return {
          email,
          displayName: email,
        };
      }
    }),
  );

  return users;
}
