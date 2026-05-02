"use client";

import { FormEvent, useState } from "react";

export function UnlockAccessForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError(null);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const payload = (await response.json()) as { granted?: boolean; message?: string };

      if (!response.ok || !payload.granted) {
        setError(payload.message ?? "Unable to unlock access.");
        return;
      }

      setMessage("Access unlocked. Reloading dashboard...");
      window.location.reload();
    } catch {
      setError("Request failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-white/15 bg-[#0f1623] p-5">
      <p className="text-sm text-slate-300">
        Enter the same billing email used in Stripe checkout. Access unlocks immediately once the Stripe webhook arrives.
      </p>
      <input
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="manager@company.com"
        className="w-full rounded-lg border border-white/20 bg-[#0b1320] px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-400/40 transition focus:ring"
      />
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Verifying purchase..." : "Unlock Dashboard"}
      </button>
      {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
    </form>
  );
}
