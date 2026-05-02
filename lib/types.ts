export type MeetingSource = "slack" | "calendar" | "manual";

export interface Participant {
  id: string;
  name: string;
  email: string;
  annualSalary: number;
  hourlyRate: number;
  createdAt: string;
  updatedAt: string;
}

export interface Meeting {
  id: string;
  title: string;
  source: MeetingSource;
  participantIds: string[];
  startedAt: string;
  endedAt: string | null;
  calendarEventId: string | null;
  slackChannelId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseRecord {
  id: string;
  email: string;
  customerName: string | null;
  sessionId: string | null;
  amountTotal: number | null;
  currency: string | null;
  purchasedAt: string;
  createdAt: string;
}

export interface DatabaseShape {
  participants: Participant[];
  meetings: Meeting[];
  purchases: PurchaseRecord[];
  lastUpdated: string;
}

export interface MeetingCostSnapshot {
  meetingId: string;
  title: string;
  minutesElapsed: number;
  burnRatePerMinute: number;
  totalCost: number;
  participantCount: number;
  startedAt: string;
  endedAt: string | null;
}
