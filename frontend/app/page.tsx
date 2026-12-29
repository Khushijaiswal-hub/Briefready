"use client";

import { useState } from "react";
import { analyze, usingFakeData } from "@/lib/api";
import type { Brief, Item, Status } from "@/lib/types";

const MAX = 5000;
const SAMPLE = "I need a modern bakery website with a menu page. Need it ASAP.";
const ORDER = { blocker: 0, important: 1, minor: 2 };
const GROUPS: { status: Status; label: string; color: string }[] = [
  { status: "unverified", label: "Check quote", color: "border-orange-500" },
  { status: "missing", label: "Missing", color: "border-red-600" },
  { status: "unclear", label: "Unclear", color: "border-amber-500" },
  { status: "confirmed", label: "Confirmed", color: "border-green-600" },
];

export default function Home() {
  const [message, setMessage] = useState("");
  const [brief, setBrief] = useState<Brief | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function run() {
    if (!message.trim()) return setError("Paste the client message first.");
    setError("");
    setCopied(false);
    setLoading(true);
    try {
      setBrief(await analyze(message));
    } catch {
      setError("Analysis failed, try again. Your message is still here.");
      setBrief(null);
    } finally {
      setLoading(false);
    }
  }

  const items: Item[] = [...(brief?.items ?? [])].sort(
    (a, b) => ORDER[a.priority] - ORDER[b.priority]
  );
  const blockers = items.filter((i) => i.priority === "blocker" && i.status !== "confirmed");

  async function copyQuestions() {
    const text = items
      .filter((i) => i.status !== "confirmed" && i.question)
      .map((i, n) => `${n + 1}. ${i.question}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setError("Could not copy. Select the text and copy it manually.");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <h1 className="text-3xl font-bold">BriefReady</h1>
          <p>Turn a rough client message into a clear project brief.</p>
        </header>

        <section className="space-y-2">
          <label htmlFor="msg" className="font-medium">Client message</label>
          <textarea
            id="msg" rows={6} maxLength={MAX} value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={SAMPLE}
            className="w-full rounded border border-slate-400 bg-white p-3"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={run} disabled={loading}
              className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50">
              {loading ? "Analyzing..." : "Analyze"}
            </button>
            <button onClick={() => setMessage(SAMPLE)} className="underline">Use sample</button>
            <span className="ml-auto text-sm">{message.length} / {MAX}</span>
          </div>
          <p className="text-sm text-slate-600">
            {usingFakeData
              ? "Demo mode: results are fixed bakery sample data."
              : "Your message is sent to Gemini for processing."}
          </p>
          {error && <p role="alert" className="text-red-700">{error}</p>}
        </section>

        {brief && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">Open blockers: {blockers.length}</h2>
              <button onClick={copyQuestions} className="rounded border border-slate-900 px-3 py-1">
                {copied ? "Copied" : "Copy questions"}
              </button>
            </div>
            <ul className="list-disc pl-5">
              {blockers.map((i) => <li key={i.id}>{i.question || i.text}</li>)}
            </ul>
            {!brief.review_ran && <p className="text-sm">Second opinion review did not run.</p>}

            {GROUPS.map((g) => {
              const list = items.filter((i) => i.status === g.status);
              if (!list.length) return null;
              return (
                <div key={g.status} className="space-y-2">
                  <h3 className="font-bold">{g.label} ({list.length})</h3>
                  {list.map((i) => (
                    <article key={i.id} className={`border-l-4 bg-white p-3 ${g.color}`}>
                      <p className="font-medium">{i.text}</p>
                      {i.quote && <p className="text-sm">Client said: “{i.quote}”</p>}
                      {i.question && <p className="text-sm">Ask: {i.question}</p>}
                      {i.review_note && <p className="text-sm text-orange-700">{i.review_note}</p>}
                    </article>
                  ))}
                </div>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}