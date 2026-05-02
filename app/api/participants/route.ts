import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { addParticipant, getParticipants, removeParticipant, updateParticipant } from "@/lib/database";

const participantSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  annualSalary: z.coerce.number().positive(),
});

const updateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  annualSalary: z.coerce.number().positive().optional(),
});

export async function GET() {
  const participants = await getParticipants();
  return NextResponse.json({ participants });
}

export async function POST(request: NextRequest) {
  try {
    const payload = participantSchema.parse(await request.json());
    const participant = await addParticipant(payload);

    return NextResponse.json({ participant }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: "Unable to add participant.", error: error instanceof Error ? error.message : "Unknown error" },
      { status: 400 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const payload = updateSchema.parse(await request.json());
    const participant = await updateParticipant(payload.id, payload);

    if (!participant) {
      return NextResponse.json({ message: "Participant not found." }, { status: 404 });
    }

    return NextResponse.json({ participant });
  } catch (error) {
    return NextResponse.json(
      { message: "Unable to update participant.", error: error instanceof Error ? error.message : "Unknown error" },
      { status: 400 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");

  if (!id) {
    return NextResponse.json({ message: "Participant id is required." }, { status: 400 });
  }

  const removed = await removeParticipant(id);

  if (!removed) {
    return NextResponse.json({ message: "Participant not found." }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
