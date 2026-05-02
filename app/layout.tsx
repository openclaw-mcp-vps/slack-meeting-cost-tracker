import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  metadataBase: new URL("https://slack-meeting-cost-tracker.example.com"),
  title: "Slack Meeting Cost Tracker | Live Meeting Spend Visibility",
  description:
    "Calculate real-time meeting cost from Slack and Google Calendar participation data. Help managers cut waste, reclaim focus time, and improve team coordination.",
  openGraph: {
    title: "Slack Meeting Cost Tracker",
    description:
      "Track live meeting cost by participant salary, sync calendar events, and reduce coordination waste across your team.",
    url: "https://slack-meeting-cost-tracker.example.com",
    siteName: "Slack Meeting Cost Tracker",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Slack Meeting Cost Tracker",
    description:
      "See every minute of meeting burn in dollars and stop unnecessary recurring meetings before they drain your team budget.",
  },
  alternates: {
    canonical: "/",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={cn("dark", "font-sans", geist.variable)}>
      <body className="min-h-screen bg-[#0d1117] text-slate-100 antialiased">{children}</body>
    </html>
  );
}
