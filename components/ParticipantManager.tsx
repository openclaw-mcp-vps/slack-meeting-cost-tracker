"use client";

import { FormEvent, useState } from "react";
import type { Participant } from "@/lib/types";

interface ParticipantManagerProps {
  initialParticipants: Participant[];
  onParticipantsChange?: (participants: Participant[]) => void;
}

export function ParticipantManager({ initialParticipants, onParticipantsChange }: ParticipantManagerProps) {
  const [participants, setParticipants] = useState<Participant[]>(initialParticipants);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [annualSalary, setAnnualSalary] = useState("120000");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reloadParticipants() {
    const response = await fetch("/api/participants", { cache: "no-store" });
    const payload = (await response.json()) as { participants: Participant[] };
    setParticipants(payload.participants);
    onParticipantsChange?.(payload.participants);
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/participants", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          annualSalary: Number(annualSalary),
        }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { message?: string };
        setError(payload.message ?? "Unable to add participant.");
        return;
      }

      setName("");
      setEmail("");
      setAnnualSalary("120000");
      await reloadParticipants();
    } catch {
      setError("Network error while adding participant.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    setError(null);

    try {
      const response = await fetch(`/api/participants?id=${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const payload = (await response.json()) as { message?: string };
        setError(payload.message ?? "Unable to remove participant.");
        return;
      }

      await reloadParticipants();
    } catch {
      setError("Network error while removing participant.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-white/15 bg-[#0f1623] p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Participant Salary Setup</h3>
        <p className="text-xs text-slate-400">Hourly rate auto-calculated from annual salary.</p>
      </div>

      <form onSubmit={handleAdd} className="grid gap-3 md:grid-cols-4">
        <input
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Full name"
          className="rounded-lg border border-white/20 bg-[#0b1320] px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-400/40 focus:ring"
        />
        <input
          required
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="name@company.com"
          className="rounded-lg border border-white/20 bg-[#0b1320] px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-400/40 focus:ring"
        />
        <input
          required
          type="number"
          min={20000}
          step={1000}
          value={annualSalary}
          onChange={(event) => setAnnualSalary(event.target.value)}
          placeholder="Annual salary"
          className="rounded-lg border border-white/20 bg-[#0b1320] px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-400/40 focus:ring"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Saving..." : "Add Participant"}
        </button>
      </form>

      {error ? <p className="mt-3 text-sm text-rose-300">{error}</p> : null}

      <div className="mt-4 overflow-hidden rounded-lg border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#111d2f] text-slate-300">
            <tr>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Email</th>
              <th className="px-3 py-2 font-medium">Annual Salary</th>
              <th className="px-3 py-2 font-medium">Hourly Rate</th>
              <th className="px-3 py-2 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {participants.map((participant) => (
              <tr key={participant.id} className="border-t border-white/10 text-slate-200">
                <td className="px-3 py-2">{participant.name}</td>
                <td className="px-3 py-2">{participant.email}</td>
                <td className="px-3 py-2">${participant.annualSalary.toLocaleString()}</td>
                <td className="px-3 py-2">${participant.hourlyRate.toFixed(2)}/hr</td>
                <td className="px-3 py-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(participant.id)}
                    className="rounded-md border border-rose-400/50 px-2 py-1 text-xs text-rose-300 transition hover:bg-rose-400/10 disabled:opacity-50"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            {participants.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-5 text-center text-slate-400">
                  No participants yet. Add your team to calculate accurate meeting burn rates.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
