import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildAnalytics, calculateMeetingCost, mapParticipantsForMeeting } from "@/lib/cost-calculator";
import { getActiveMeeting, getParticipants, listMeetings, startMeeting } from "@/lib/database";

const startMeetingSchema = z.object({
  title: z.string().min(2),
  participantIds: z.array(z.string()).optional(),
});

export async function GET() {
  const [meetings, participants, activeMeeting] = await Promise.all([
    listMeetings(100),
    getParticipants(),
    getActiveMeeting(),
  ]);

  const activeSnapshot =
    activeMeeting !== null ? calculateMeetingCost(activeMeeting, mapParticipantsForMeeting(activeMeeting, participants)) : null;

  const analytics = buildAnalytics(meetings.filter((meeting) => meeting.endedAt !== null), participants);

  return NextResponse.json({
    activeMeeting,
    activeSnapshot,
    meetings,
    participants,
    analytics,
  });
}

export async function POST(request: NextRequest) {
  try {
    const payload = startMeetingSchema.parse(await request.json());
    const participants = await getParticipants();

    const participantIds = payload.participantIds?.length
      ? payload.participantIds
      : participants.slice(0, Math.min(5, participants.length)).map((participant) => participant.id);

    const meeting = await startMeeting({
      title: payload.title,
      source: "manual",
      participantIds,
    });

    return NextResponse.json({ meeting }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: "Unable to start meeting.", error: error instanceof Error ? error.message : "Unknown error" },
      { status: 400 },
    );
  }
}
