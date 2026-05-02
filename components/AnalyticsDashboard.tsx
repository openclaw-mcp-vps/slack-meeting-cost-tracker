"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface AnalyticsData {
  totalSpend: number;
  totalHours: number;
  avgCostPerMeeting: number;
  byDay: Array<{ day: string; cost: number; hours: number }>;
  byMeeting: Array<{ name: string; cost: number; date: string }>;
}

interface AnalyticsDashboardProps {
  initialAnalytics: AnalyticsData;
}

export function AnalyticsDashboard({ initialAnalytics }: AnalyticsDashboardProps) {
  const [analytics, setAnalytics] = useState<AnalyticsData>(initialAnalytics);

  useEffect(() => {
    const interval = setInterval(async () => {
      const response = await fetch("/api/meetings", { cache: "no-store" });
      const payload = (await response.json()) as { analytics: AnalyticsData };
      setAnalytics(payload.analytics);
    }, 20000);

    return () => clearInterval(interval);
  }, []);

  return (
    <section className="rounded-xl border border-white/15 bg-[#0f1623] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-white">Meeting Cost Analytics</h3>
        <p className="text-xs text-slate-400">Tracks completed meetings and updates automatically.</p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-white/10 bg-[#101d2f] p-4">
          <p className="text-xs uppercase tracking-[0.15em] text-slate-400">Total Spend</p>
          <p className="mt-2 text-2xl font-bold text-white">${analytics.totalSpend.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#101d2f] p-4">
          <p className="text-xs uppercase tracking-[0.15em] text-slate-400">Meeting Hours</p>
          <p className="mt-2 text-2xl font-bold text-white">{analytics.totalHours.toFixed(2)}h</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#101d2f] p-4">
          <p className="text-xs uppercase tracking-[0.15em] text-slate-400">Avg Cost / Meeting</p>
          <p className="mt-2 text-2xl font-bold text-white">${analytics.avgCostPerMeeting.toLocaleString()}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="h-64 rounded-lg border border-white/10 bg-[#0b1320] p-3">
          <p className="mb-2 text-sm font-medium text-slate-300">Daily Cost Trend</p>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={analytics.byDay}>
              <CartesianGrid stroke="#22324b" strokeDasharray="3 3" />
              <XAxis dataKey="day" stroke="#94a3b8" tick={{ fill: "#94a3b8", fontSize: 12 }} />
              <YAxis stroke="#94a3b8" tick={{ fill: "#94a3b8", fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0d1117",
                  border: "1px solid #1f2c43",
                  borderRadius: 8,
                  color: "#e2e8f0",
                }}
              />
              <Line type="monotone" dataKey="cost" stroke="#22d3ee" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="h-64 rounded-lg border border-white/10 bg-[#0b1320] p-3">
          <p className="mb-2 text-sm font-medium text-slate-300">Cost by Meeting</p>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.byMeeting.slice(0, 8)}>
              <CartesianGrid stroke="#22324b" strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke="#94a3b8" tick={{ fill: "#94a3b8", fontSize: 12 }} />
              <YAxis stroke="#94a3b8" tick={{ fill: "#94a3b8", fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0d1117",
                  border: "1px solid #1f2c43",
                  borderRadius: 8,
                  color: "#e2e8f0",
                }}
                formatter={(value: unknown) => {
                  const amount = typeof value === "number" ? value : Number(value ?? 0);
                  return [`$${amount.toFixed(2)}`, "Cost"];
                }}
                labelFormatter={(_, payload) => payload[0]?.payload?.name ?? "Meeting"}
              />
              <Bar dataKey="cost" fill="#34d399" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
