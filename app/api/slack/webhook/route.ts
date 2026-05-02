import { NextRequest, NextResponse } from "next/server";
import { addParticipant, endActiveMeeting, getParticipants, startMeeting } from "@/lib/database";
import { parseSlackMeetingEvent, verifySlackSignature } from "@/lib/slack-client";

const DEFAULT_ANNUAL_SALARY = Number(process.env.DEFAULT_ANNUAL_SALARY ?? 120000);

function parsePayload(rawBody: string, contentType: string | null): Record<string, unknown> {
  if (contentType?.includes("application/x-www-form-urlencoded")) {
    const params = new URLSearchParams(rawBody);
    const payload = params.get("payload");
    if (payload) {
      return JSON.parse(payload) as Record<string, unknown>;
    }

    return Object.fromEntries(params.entries());
  }

  return JSON.parse(rawBody) as Record<string, unknown>;
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-slack-signature");
  const timestamp = request.headers.get("x-slack-request-timestamp");

  const valid = verifySlackSignature(rawBody, signature, timestamp);
  if (!valid) {
    return NextResponse.json({ message: "Invalid Slack signature." }, { status: 401 });
  }

  try {
    const payload = parsePayload(rawBody, request.headers.get("content-type"));

    if (payload.type === "url_verification" && typeof payload.challenge === "string") {
      return NextResponse.json({ challenge: payload.challenge });
    }

    const parsed = parseSlackMeetingEvent(payload);

    if (parsed.kind === "ignore") {
      return NextResponse.json({ status: "ignored" });
    }

    if (parsed.kind === "end") {
      const ended = await endActiveMeeting();
      return NextResponse.json({ status: ended ? "ended" : "no_active_meeting" });
    }

    const existingParticipants = await getParticipants();
    const participantIds: string[] = [];

    for (const email of parsed.participantEmails) {
      const existing = existingParticipants.find((participant) => participant.email === email.toLowerCase());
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

    const fallbackParticipantIds =
      participantIds.length > 0
        ? participantIds
        : existingParticipants.slice(0, Math.min(5, existingParticipants.length)).map((participant) => participant.id);

    const meeting = await startMeeting({
      title: parsed.title,
      source: "slack",
      participantIds: fallbackParticipantIds,
      slackChannelId: parsed.channelId,
    });

    return NextResponse.json({ status: "started", meeting });
  } catch (error) {
    return NextResponse.json(
      { message: "Unable to process Slack webhook.", error: error instanceof Error ? error.message : "Unknown error" },
      { status: 400 },
    );
  }
}
