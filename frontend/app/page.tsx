"use client";

import { useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
const EXAMPLE =
  "I need a modern website for my bakery with a menu page and a contact form. I'll send the photos. Need it ASAP.";

type Label = "confirmed" | "unclear" | "missing";
type Point = { title: string; label: Label; quote: string | null };
type Conflict = { quote_a: string; quote_b: string; explanation: string };
type Result = { mode?: "ai" | "fallback"; original: string; points: Point[]; questions: string[]; conflicts?: Conflict[] };
type Tab = "brief" | "checklist" | "questions";

const GROUPS: { label: Label; name: string; mark: string }[] = [
  { label: "confirmed", name: "Confirmed", mark: "✓" },
  { label: "unclear", name: "Unclear", mark: "?" },
  { label: "missing", name: "Missing", mark: "–" },
];
const TABS: { id: Tab; name: string }[] = [
  { id: "brief", name: "Brief" },
  { id: "checklist", name: "Checklist" },
  { id: "questions", name: "Client questions" },
];

function makeDrafts(data: Result): Record<Tab, string> {
  const confirmed = data.points.filter((p) => p.label === "confirmed");
  const open = data.points.filter((p) => p.label !== "confirmed");
  return {
    brief: [
      "Project brief",
      "",
      "Confirmed",
      ...confirmed.map((p) => `- ${p.title}: "${p.quote}"`),
      "",
      "To be confirmed",
      ...open.map((p) => `- ${p.title}: To be confirmed${p.quote ? ` (client said "${p.quote}")` : ""}`),
      ...(data.conflicts?.length ? ["", "Conflicts to resolve", ...data.conflicts.map((c) => `- "${c.quote_a}" vs "${c.quote_b}": ${c.explanation}`)] : []),
    ].join("\n"),
    checklist: confirmed.filter((p) => !/^no /i.test(p.title)).map((p) => `[ ] ${p.title}`).join("\n"),
    questions: data.questions.map((q, i) => `${i + 1}. ${q}`).join("\n"),
  };
}

export default function Home() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [drafts, setDrafts] = useState<Record<Tab, string>>({ brief: "", checklist: "", questions: "" });
  const [tab, setTab] = useState<Tab>("brief");
  const [active, setActive] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function analyze() {
    if (!text.trim()) {
      setError("Paste a client request first.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    setActive(null);
    try {
      const res = await fetch(`${API_URL}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error();
      const data: Result = await res.json();
      setResult(data);
      setDrafts(makeDrafts(data));
      setTab("brief");
    } catch {
      setError("Couldn't analyze the request. Check that the backend is running, then try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(drafts[tab]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Copy failed. Select the text and copy it manually.");
    }
  }

  function original() {
    if (!result) return null;
    const source = result.original;
    const at = active ? source.indexOf(active) : -1;
    if (!active || at < 0) return source;
    return (
      <>
        {source.slice(0, at)}
        <mark>{active}</mark>
        {source.slice(at + active.length)}
      </>
    );
  }

  return (
    <div className="br">
      <style>{css}</style>

      <nav>
        <strong>▲ BriefReady</strong>
        <span>
          <a href="#tool">Try it</a>
          <a href="#how">How it works</a>
        </span>
      </nav>

      <header>
        <h1>Clarify it before you build it.</h1>
        <p>Paste a client&apos;s request. See what is confirmed, what is unclear and what is missing.</p>
      </header>

      <main id="tool">
        <label htmlFor="req">Client request</label>
        <textarea
          id="req"
          rows={5}
          maxLength={5000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the message here"
        />
        <div className="actions">
          <button onClick={() => setText(EXAMPLE)}>Try example</button>
          <button onClick={() => { setText(""); setResult(null); setError(""); }}>Clear</button>
          <button className="primary" onClick={analyze} disabled={loading}>
            {loading ? "Analyzing..." : "Analyze"}
          </button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}

        {result && (
          <>
            {result.mode === "fallback" && (
              <p className="notice">The AI is unavailable, so this used basic keyword rules. Check it carefully.</p>
            )}
            {result.conflicts?.map((c) => (
              <p key={c.quote_a + c.quote_b} className="notice">
                <strong>Conflict:</strong> &quot;{c.quote_a}&quot; and &quot;{c.quote_b}&quot;. {c.explanation}
              </p>
            ))}
            <div className="split">
              <section className="card">
                <h2>Original message</h2>
                <p>{original()}</p>
                <small>Select a point to highlight its words.</small>
              </section>
              <div>
                {GROUPS.map((g) => {
                  const items = result.points.filter((p) => p.label === g.label);
                  return (
                    <section key={g.label} className={`card ${g.label}`}>
                      <h2>{g.mark} {g.name} ({items.length})</h2>
                      {items.map((p) => (
                        <button key={p.title} className="point" onClick={() => setActive(p.quote)}>
                          <span>{p.title}</span>
                          <small>{p.quote ? `"${p.quote}"` : "Not mentioned"}</small>
                        </button>
                      ))}
                    </section>
                  );
                })}
              </div>
            </div>

            <section className="card">
              <div className="tabs">
                {TABS.map((t) => (
                  <button key={t.id} className={tab === t.id ? "primary" : ""} onClick={() => setTab(t.id)}>
                    {t.name}
                  </button>
                ))}
              </div>
              <textarea
                aria-label="Editable result"
                rows={12}
                value={drafts[tab]}
                onChange={(e) => setDrafts({ ...drafts, [tab]: e.target.value })}
              />
              <div className="actions">
                <button className="primary" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
              </div>
            </section>
          </>
        )}
      </main>

      <section id="how" className="how">
        <h2>How it works</h2>
        <div>
          <article className="card"><h3>1. Paste</h3><p>Add the request exactly as your client wrote it.</p></article>
          <article className="card"><h3>2. Review</h3><p>Check each point against the client&apos;s own words.</p></article>
          <article className="card"><h3>3. Copy</h3><p>Edit the brief and send your questions to the client.</p></article>
        </div>
      </section>

      <footer>
        <span>Team VELTRIX: Abhinav Yadav, Khushi Jaiswal, Vicky Chidar</span>
        <a href="https://github.com/Khushijaiswal-hub/Briefready">GitHub</a>
      </footer>
    </div>
  );
}

const css = `
@import url("https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,500;1,400&family=Manrope:wght@400;600;700&display=swap");
body { margin: 0; background: #F6F0EC; }
.br { font-family: Manrope, system-ui, sans-serif; color: #2E2233; background: #F6F0EC; min-height: 100vh; }
.br * { box-sizing: border-box; }
.br h1, .br h2, .br nav strong { font-family: Fraunces, Georgia, serif; font-weight: 500; }
.br nav, .br footer { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; padding: 20px 6vw; background: #2E2233; color: #F6F0EC; }
.br nav strong { font-size: 22px; }
.br a { color: inherit; text-decoration: none; margin-left: 24px; }
.br a:hover { color: #E6CF9C; }
.br header { text-align: center; padding: 56px 24px 130px; background: radial-gradient(circle at 15% 20%, #5B3E55 0, transparent 45%), radial-gradient(circle at 85% 70%, #45503F 0, transparent 45%), #2E2233; color: #F6F0EC; border-radius: 0 0 40px 40px; }
.br h1 { font-size: clamp(40px, 7vw, 72px); line-height: 1.08; max-width: 760px; margin: 0 auto 18px; }
.br header p { font-size: 18px; color: #D9CAD8; margin: 0; }
.br main, .br .how { max-width: 1040px; margin: 0 auto; padding: 0 24px 64px; }
.br main { margin-top: -82px; }
.br label { display: block; font-weight: 700; color: #F6F0EC; margin-bottom: 10px; }
.br textarea { width: 100%; font: inherit; line-height: 26px; padding: 18px; border: 1px solid #E4D8DF; border-radius: 18px; background: #FFFCFA; color: inherit; resize: vertical; box-shadow: 0 18px 40px -24px rgba(46,34,51,.45); }
.br .actions, .br .tabs { display: flex; flex-wrap: wrap; gap: 10px; margin: 14px 0; }
.br .actions { justify-content: flex-end; }
.br button { font: 600 14px Manrope, system-ui, sans-serif; min-height: 44px; padding: 0 22px; border-radius: 999px; border: 1px solid #CDBBC9; background: #FFFCFA; color: #2E2233; cursor: pointer; transition: transform .15s; }
.br button:hover { transform: translateY(-2px); }
.br button.primary { background: #2E2233; border-color: #2E2233; color: #F6F0EC; }
.br button:disabled { opacity: .6; cursor: wait; }
.br :focus-visible { outline: 3px solid #A9824C; outline-offset: 2px; }
.br .error { color: #9C2F3B; font-weight: 600; }
.br .notice { background: #EFE4F0; border-radius: 14px; padding: 12px 18px; font-size: 14px; }
.br .split { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; align-items: start; margin-top: 24px; }
.br .card { background: #FFFCFA; border-radius: 24px; padding: 24px; margin-bottom: 20px; box-shadow: 0 16px 36px -28px rgba(46,34,51,.5); }
.br .split > .card { font-size: 18px; line-height: 1.8; }
.br .card h2 { font-size: 22px; margin: 0 0 12px; }
.br .card.confirmed { background: #D5E1CD; }
.br .card.unclear { background: #EFDFB8; }
.br .card.missing { background: #EBCBCD; }
.br button.point { display: flex; justify-content: space-between; align-items: center; gap: 12px; width: 100%; text-align: left; border: 0; border-radius: 14px; padding: 10px 16px; margin-top: 10px; background: rgba(255,255,255,.75); }
.br small { color: #5F5063; font-size: 13px; }
.br mark { background: #E6CF9C; color: inherit; border-radius: 6px; padding: 2px 5px; }
.br .how h2 { font-size: 36px; text-align: center; }
.br .how > div { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 20px; }
.br .how article:nth-child(1) { background: #DDD3EA; }
.br .how article:nth-child(2) { background: #D5E1CD; }
.br .how article:nth-child(3) { background: #EFDFB8; }
.br h3 { font-size: 18px; margin: 0; }
.br footer { font-size: 14px; }
`;
