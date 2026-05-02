import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { calculateMeetingCost, mapParticipantsForMeeting } from "@/lib/cost-calculator";
import { attachParticipantsToMeeting, endMeeting, getMeetingById, getParticipants } from "@/lib/database";

const patchSchema = z.union([
  z.object({
    action: z.literal("end"),
  }),
  z.object({
    action: z.literal("assign"),
    participantIds: z.array(z.string()).min(1),
  }),
]);

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const [meeting, participants] = await Promise.all([getMeetingById(id), getParticipants()]);

  if (!meeting) {
    return NextResponse.json({ message: "Meeting not found." }, { status: 404 });
  }

  const scopedParticipants = mapParticipantsForMeeting(meeting, participants);
  const snapshot = calculateMeetingCost(meeting, scopedParticipants);

  return NextResponse.json({
    meeting,
    participants: scopedParticipants,
    snapshot,
  });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  try {
    const payload = patchSchema.parse(await request.json());

    if (payload.action === "end") {
      const meeting = await endMeeting(id);

      if (!meeting) {
        return NextResponse.json({ message: "Meeting not found." }, { status: 404 });
      }

      return NextResponse.json({ meeting });
    }

    const meeting = await attachParticipantsToMeeting(id, payload.participantIds);
    if (!meeting) {
      return NextResponse.json({ message: "Meeting not found." }, { status: 404 });
    }

    return NextResponse.json({ meeting });
  } catch (error) {
    return NextResponse.json(
      { message: "Unable to update meeting.", error: error instanceof Error ? error.message : "Unknown error" },
      { status: 400 },
    );
  }
}
