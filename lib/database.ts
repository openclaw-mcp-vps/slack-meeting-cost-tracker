import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";
import type { DatabaseShape, Meeting, MeetingSource, Participant, PurchaseRecord } from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

const participantInputSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  annualSalary: z.number().positive().max(2_000_000),
});

const meetingInputSchema = z.object({
  title: z.string().min(2).max(180),
  source: z.enum(["slack", "calendar", "manual"]),
  participantIds: z.array(z.string()).default([]),
  startedAt: z.string().datetime().optional(),
  calendarEventId: z.string().nullable().optional(),
  slackChannelId: z.string().nullable().optional(),
});

const purchaseInputSchema = z.object({
  email: z.string().email(),
  customerName: z.string().min(1).max(120).nullable().optional(),
  sessionId: z.string().min(1).nullable().optional(),
  amountTotal: z.number().nonnegative().nullable().optional(),
  currency: z.string().min(3).max(8).nullable().optional(),
  purchasedAt: z.string().datetime().optional(),
});

let writeQueue: Promise<unknown> = Promise.resolve();

const defaultStore = (): DatabaseShape => ({
  participants: [],
  meetings: [],
  purchases: [],
  lastUpdated: new Date().toISOString(),
});

async function ensureStore(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify(defaultStore(), null, 2), "utf8");
  }
}

async function readStore(): Promise<DatabaseShape> {
  await ensureStore();

  const raw = await fs.readFile(DATA_FILE, "utf8");

  try {
    const parsed = JSON.parse(raw) as DatabaseShape;

    return {
      participants: parsed.participants ?? [],
      meetings: parsed.meetings ?? [],
      purchases: parsed.purchases ?? [],
      lastUpdated: parsed.lastUpdated ?? new Date().toISOString(),
    };
  } catch {
    return defaultStore();
  }
}

async function writeStore(store: DatabaseShape): Promise<void> {
  const nextStore = {
    ...store,
    lastUpdated: new Date().toISOString(),
  };

  const tmpFile = `${DATA_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(nextStore, null, 2), "utf8");
  await fs.rename(tmpFile, DATA_FILE);
}

async function queueWrite<T>(handler: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(handler);
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  );

  return run;
}

export async function getStore(): Promise<DatabaseShape> {
  return readStore();
}

export async function getParticipants(): Promise<Participant[]> {
  const store = await readStore();
  return store.participants.sort((a, b) => a.name.localeCompare(b.name));
}

export async function addParticipant(input: z.input<typeof participantInputSchema>): Promise<Participant> {
  const data = participantInputSchema.parse(input);

  return queueWrite(async () => {
    const store = await readStore();

    const existing = store.participants.find((item) => item.email.toLowerCase() === data.email.toLowerCase());
    if (existing) {
      return existing;
    }

    const now = new Date().toISOString();
    const participant: Participant = {
      id: randomUUID(),
      name: data.name,
      email: data.email.toLowerCase(),
      annualSalary: data.annualSalary,
      hourlyRate: Number((data.annualSalary / (52 * 40)).toFixed(2)),
      createdAt: now,
      updatedAt: now,
    };

    store.participants.push(participant);
    await writeStore(store);

    return participant;
  });
}

export async function updateParticipant(
  id: string,
  updates: Partial<Pick<Participant, "name" | "email" | "annualSalary">>,
): Promise<Participant | null> {
  return queueWrite(async () => {
    const store = await readStore();
    const participant = store.participants.find((item) => item.id === id);

    if (!participant) {
      return null;
    }

    if (typeof updates.name === "string") {
      participant.name = updates.name;
    }

    if (typeof updates.email === "string") {
      participant.email = updates.email.toLowerCase();
    }

    if (typeof updates.annualSalary === "number") {
      participant.annualSalary = updates.annualSalary;
      participant.hourlyRate = Number((updates.annualSalary / (52 * 40)).toFixed(2));
    }

    participant.updatedAt = new Date().toISOString();
    await writeStore(store);

    return participant;
  });
}

export async function removeParticipant(id: string): Promise<boolean> {
  return queueWrite(async () => {
    const store = await readStore();
    const before = store.participants.length;

    store.participants = store.participants.filter((item) => item.id !== id);
    store.meetings = store.meetings.map((meeting) => ({
      ...meeting,
      participantIds: meeting.participantIds.filter((participantId) => participantId !== id),
    }));

    if (store.participants.length === before) {
      return false;
    }

    await writeStore(store);
    return true;
  });
}

export async function listMeetings(limit = 50): Promise<Meeting[]> {
  const store = await readStore();

  return store.meetings
    .slice()
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, limit);
}

export async function getMeetingById(id: string): Promise<Meeting | null> {
  const store = await readStore();
  return store.meetings.find((meeting) => meeting.id === id) ?? null;
}

export async function getActiveMeeting(): Promise<Meeting | null> {
  const store = await readStore();

  return (
    store.meetings
      .slice()
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .find((meeting) => meeting.endedAt === null) ?? null
  );
}

export async function startMeeting(input: z.input<typeof meetingInputSchema>): Promise<Meeting> {
  const data = meetingInputSchema.parse(input);

  return queueWrite(async () => {
    const store = await readStore();
    const activeMeeting = store.meetings.find((meeting) => meeting.endedAt === null);

    if (activeMeeting) {
      activeMeeting.title = data.title;
      activeMeeting.source = data.source;
      activeMeeting.participantIds = data.participantIds;
      activeMeeting.calendarEventId = data.calendarEventId ?? null;
      activeMeeting.slackChannelId = data.slackChannelId ?? null;
      activeMeeting.updatedAt = new Date().toISOString();
      await writeStore(store);
      return activeMeeting;
    }

    const now = new Date().toISOString();
    const meeting: Meeting = {
      id: randomUUID(),
      title: data.title,
      source: data.source as MeetingSource,
      participantIds: data.participantIds,
      startedAt: data.startedAt ?? now,
      endedAt: null,
      calendarEventId: data.calendarEventId ?? null,
      slackChannelId: data.slackChannelId ?? null,
      createdAt: now,
      updatedAt: now,
    };

    store.meetings.push(meeting);
    await writeStore(store);

    return meeting;
  });
}

export async function endMeeting(id: string, endedAt?: string): Promise<Meeting | null> {
  return queueWrite(async () => {
    const store = await readStore();
    const meeting = store.meetings.find((item) => item.id === id);

    if (!meeting) {
      return null;
    }

    meeting.endedAt = endedAt ?? new Date().toISOString();
    meeting.updatedAt = new Date().toISOString();

    await writeStore(store);
    return meeting;
  });
}

export async function endActiveMeeting(): Promise<Meeting | null> {
  return queueWrite(async () => {
    const store = await readStore();
    const meeting = store.meetings
      .slice()
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .find((item) => item.endedAt === null);

    if (!meeting) {
      return null;
    }

    meeting.endedAt = new Date().toISOString();
    meeting.updatedAt = new Date().toISOString();

    await writeStore(store);
    return meeting;
  });
}

export async function attachParticipantsToMeeting(meetingId: string, participantIds: string[]): Promise<Meeting | null> {
  return queueWrite(async () => {
    const store = await readStore();
    const meeting = store.meetings.find((item) => item.id === meetingId);

    if (!meeting) {
      return null;
    }

    meeting.participantIds = [...new Set(participantIds)];
    meeting.updatedAt = new Date().toISOString();

    await writeStore(store);
    return meeting;
  });
}

export async function recordPurchase(input: z.input<typeof purchaseInputSchema>): Promise<PurchaseRecord> {
  const data = purchaseInputSchema.parse(input);

  return queueWrite(async () => {
    const store = await readStore();

    const normalizedEmail = data.email.toLowerCase();
    const existing = store.purchases.find((purchase) => {
      if (data.sessionId && purchase.sessionId) {
        return purchase.sessionId === data.sessionId;
      }

      return purchase.email === normalizedEmail;
    });

    if (existing) {
      existing.customerName = data.customerName ?? existing.customerName;
      existing.amountTotal = data.amountTotal ?? existing.amountTotal;
      existing.currency = data.currency ?? existing.currency;
      existing.purchasedAt = data.purchasedAt ?? existing.purchasedAt;
      await writeStore(store);
      return existing;
    }

    const now = new Date().toISOString();
    const purchase: PurchaseRecord = {
      id: randomUUID(),
      email: normalizedEmail,
      customerName: data.customerName ?? null,
      sessionId: data.sessionId ?? null,
      amountTotal: data.amountTotal ?? null,
      currency: data.currency ?? null,
      purchasedAt: data.purchasedAt ?? now,
      createdAt: now,
    };

    store.purchases.push(purchase);
    await writeStore(store);

    return purchase;
  });
}

export async function hasPurchase(email: string): Promise<boolean> {
  const store = await readStore();
  const target = email.toLowerCase();
  return store.purchases.some((purchase) => purchase.email === target);
}
