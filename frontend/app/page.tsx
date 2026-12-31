"use client";

import { useEffect, useRef, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
const EXAMPLE =
  "I need a modern website for my bakery with a menu page and a contact form. I'll send the photos. Need it ASAP.";

const EXAMPLES = [
  { name: "Bakery site", shows: "Shows: vague words", text: EXAMPLE },
  { name: "Gym with a conflict", shows: "Shows: conflicting needs", text: "I want a one-page site for my gym with separate About and Contact pages. No login. Make it simple, within 2 weeks." },
  { name: "Very vague", shows: "Shows: missing details", text: "Make me something cool for my business, soon." },
];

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

  const [dark, setDark] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [result]);

  const lines = drafts.checklist ? drafts.checklist.split("\n") : [];
  function setLines(next: string[]) {
    setDrafts({ ...drafts, checklist: next.join("\n") });
  }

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

  function download() {
    const all = [drafts.brief, "Checklist\n" + drafts.checklist, "Questions\n" + drafts.questions].join("\n\n");
    const url = URL.createObjectURL(new Blob([all], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "project-brief.txt";
    link.click();
    URL.revokeObjectURL(url);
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
    <div className={dark ? "br dark" : "br"}>
      <style>{css}</style>

      <nav className="bar">
        <div className="links">
          <a href="#tool">Try it</a>
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
        </div>
        <a className="brand" href="#top">Brief<em>Ready</em></a>
        <div className="side">
          <button className="theme" aria-pressed={dark} onClick={() => setDark(!dark)}>
            {dark ? "☀ Light" : "☾ Dark"}
          </button>
          <a className="start" href="#tool">Start a brief</a>
        </div>
      </nav>

      <header id="top">
        <div className="hero">
          <div>
            <h1>Clarify it before you build it.</h1>
            <p>Paste a client&apos;s request. See what is confirmed, what is unclear and what is missing.</p>
            <a className="cta" href="#tool">Try it now</a>
          </div>
          <div className="demo" aria-label="Example review">
            <blockquote>&quot;Need a modern site with a menu page. ASAP.&quot;</blockquote>
            <span className="confirmed">✓ Menu page</span>
            <span className="unclear">? &quot;modern&quot;</span>
            <span className="unclear">? &quot;ASAP&quot;</span>
            <span className="missing">– Budget</span>
          </div>
        </div>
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
        <small className="count">{text.length} / 5000</small>
        <div className="inbox">
          <p>No client message yet? Open a sample to see how a review works.</p>
          <div>
            {EXAMPLES.map((e) => (
              <button key={e.name} className={text === e.text ? "msg on" : "msg"} onClick={() => setText(e.text)}>
                <b>{e.name}</b>
                <span>&quot;{e.text}&quot;</span>
                <em>{e.shows}</em>
              </button>
            ))}
          </div>
        </div>
        <div className="actions">
          <button onClick={() => { setText(""); setResult(null); setError(""); }}>Clear</button>
          <button className="primary" onClick={analyze} disabled={loading}>
            {loading ? "Analyzing..." : "Analyze"}
          </button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}

        {loading && (
          <div className="loading" role="status"><i /><i /><i /> Reading the request and checking quotes</div>
        )}

        {result && (
          <div ref={resultRef} className="results">
            {result.points.length > 0 && (() => {
              const done = result.points.filter((p) => p.label === "confirmed").length;
              const percent = Math.round((done / result.points.length) * 100);
              return (
                <div className="card ready">
                  <strong>{percent}% confirmed</strong>
                  <small>{done} of {result.points.length} points found</small>
                  <progress value={percent} max={100} aria-label="Confirmed points" />
                </div>
              );
            })()}
            <div className="summary">
              {GROUPS.map((g) => (
                <div key={g.label} className={g.label}>
                  <b>{result.points.filter((p) => p.label === g.label).length}</b>
                  {g.name}
                </div>
              ))}
            </div>
            {result.mode === "fallback" && (
              <p className="notice">The AI is unavailable, so this used basic keyword rules. Check it carefully.</p>
            )}
            {result.conflicts?.map((c) => (
              <p key={c.quote_a + c.quote_b} className="notice conflict" role="alert">
                <strong>⚠ Conflict:</strong> &quot;{c.quote_a}&quot; and &quot;{c.quote_b}&quot;. {c.explanation}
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
              {tab === "checklist" ? (
                <div>
                  {lines.map((line, i) => {
                    const done = line.startsWith("[x]");
                    const label = line.replace(/^\[[ x]\] ?/, "");
                    const update = (d: boolean, t: string) =>
                      setLines(lines.map((l, j) => (j === i ? `[${d ? "x" : " "}] ${t}` : l)));
                    return (
                      <div className="task" key={i}>
                        <input type="checkbox" aria-label={`Done: ${label}`} checked={done} onChange={() => update(!done, label)} />
                        <input className={done ? "done" : ""} aria-label="Deliverable" value={label} onChange={(e) => update(done, e.target.value)} />
                      </div>
                    );
                  })}
                  <button onClick={() => setLines([...lines, "[ ] "])}>Add item</button>
                </div>
              ) : (
              <textarea
                aria-label="Editable result"
                rows={12}
                value={drafts[tab]}
                onChange={(e) => setDrafts({ ...drafts, [tab]: e.target.value })}
              />
              )}
              <div className="actions">
                <button onClick={download}>Download all</button>
                <button className="primary" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
              </div>
            </section>
          </div>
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

      <section id="features" className="how">
        <h2>Built to avoid guessing</h2>
        <div>
          <article className="card"><span className="icon" aria-hidden="true">❝</span><h3>Proof for every point</h3><p>Quotes are checked against your client&apos;s message.</p></article>
          <article className="card"><span className="icon" aria-hidden="true">⚠</span><h3>Conflicts flagged</h3><p>Statements that clash are shown before work starts.</p></article>
          <article className="card"><span className="icon" aria-hidden="true">?</span><h3>Questions that unblock</h3><p>Ask your client about the open decisions first.</p></article>
        </div>
      </section>

      <article className="story">
        <h2>Why vague requests cause rework</h2>
        <p>A client writes &quot;build me a website quickly&quot;. The builder pictures three pages in two weeks. The client pictures ten pages in three days.</p>
        <p>Neither is wrong, because neither was said. Asking first is cheaper than building twice.</p>
      </article>

      <footer className="site">
        <div className="cols">
          <div>
            <span className="brand">Brief<em>Ready</em></span>
            <p>Turns a messy client message into a clear, editable brief. It shows what is confirmed and what still needs an answer.</p>
          </div>
          <div>
            <h4>Explore</h4>
            <a href="#tool">Try it</a>
            <a href="#how">How it works</a>
            <a href="#features">Features</a>
          </div>
          <div>
            <h4>Team VELTRIX</h4>
            <p><i>AY</i>Abhinav Yadav<br /><small>Backend and AI</small></p>
            <p><i>KJ</i>Khushi Jaiswal<br /><small>Frontend and Deployment </small></p>
            <p><i>VC</i>Vicky Chidar<br /><small>Testing and documents</small></p>
          </div>
          <div>
            <h4>Project</h4>
            <a href="https://github.com/Khushijaiswal-hub/Briefready">Source code</a>
            <p>Next.js, FastAPI and Gemini</p>
            <p>Built for HackTheFuture</p>
          </div>
        </div>
        <div className="base">
          <span className="motto">✦ Ask first. <b>Build once.</b></span>
          <a className="totop" href="#top">Back to top <span aria-hidden="true">↑</span></a>
        </div>
      </footer>
    </div>
  );
}

const css = `
@import url("https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&family=Fraunces:ital,wght@0,500;1,400&family=Manrope:wght@400;600;700&display=swap");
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
html { scroll-behavior: smooth; }
.br nav { position: sticky; top: 0; z-index: 5; }
.br header { text-align: left; }
.br .hero { max-width: 1000px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 40px; align-items: center; }
.br .hero h1 { font-size: clamp(40px, 5.5vw, 62px); margin-left: 0; }
.br .cta { display: inline-block; margin: 24px 0 0; padding: 14px 28px; border-radius: 999px; background: #E6CF9C; color: #2E2233; font-weight: 700; }
.br a.cta:hover { color: #2E2233; background: #F1DFB6; }
.br .demo { background: #FFFCFA; color: #2E2233; border-radius: 28px 28px 28px 6px; padding: 24px; transform: rotate(1.5deg); }
.br blockquote { margin: 0 0 16px; font: italic 22px/1.5 Fraunces, Georgia, serif; }
.br .demo span { display: inline-block; margin: 4px; padding: 8px 14px; border-radius: 999px; font-weight: 600; font-size: 14px; }
.br .demo .confirmed, .br .summary .confirmed { background: #D5E1CD; }
.br .demo .unclear, .br .summary .unclear { background: #EFDFB8; }
.br .demo .missing, .br .summary .missing { background: #EBCBCD; }
.br main, .br section { scroll-margin-top: 90px; }
.br .results { scroll-margin-top: 80px; }
.br .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 24px; }
.br .summary div { border-radius: 20px; padding: 16px; text-align: center; font-weight: 600; }
.br .summary b { display: block; font: 500 40px Fraunces, Georgia, serif; }
.br .loading { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 32px; font-weight: 600; }
.br .loading i { width: 10px; height: 10px; border-radius: 50%; background: #5B3E55; animation: hop .9s infinite alternate; }
.br .loading i:nth-child(2) { animation-delay: .2s; }
.br .loading i:nth-child(3) { animation-delay: .4s; }
@keyframes hop { to { transform: translateY(-9px); opacity: .4; } }
@media (prefers-reduced-motion: reduce) { .br .loading i { animation: none; } html { scroll-behavior: auto; } }
.br .task { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
.br .task input[type="checkbox"] { width: 22px; height: 22px; accent-color: #2E2233; }
.br .task input:not([type]) { flex: 1; min-width: 0; font: inherit; padding: 10px 14px; border: 1px solid #E4D8DF; border-radius: 12px; }
.br .task input.done { text-decoration: line-through; opacity: .6; }
.br .story { max-width: 680px; margin: 0 auto; padding: 0 24px 72px; font-size: 18px; line-height: 1.8; }
.br .story h2 { font-size: 36px; line-height: 1.25; }
.br .samples { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 14px; }
.br .samples span { font-size: 14px; font-weight: 700; }
.br .samples button { min-height: 36px; padding: 0 16px; background: #EFE4F0; border-color: #EFE4F0; }
.br .samples small { margin-left: auto; }
.br { overflow-x: clip; }
.br header { position: relative; overflow: hidden; }
.br header::before, .br header::after { content: ""; position: absolute; border-radius: 50%; border: 1px solid rgba(230,207,156,.25); pointer-events: none; }
.br header::before { width: 340px; height: 340px; top: -140px; right: -80px; }
.br header::after { width: 220px; height: 220px; bottom: -110px; left: -60px; background: rgba(230,207,156,.07); }
.br .hero { position: relative; }
.br .icon { display: grid; place-items: center; width: 44px; height: 44px; margin-bottom: 14px; border-radius: 14px; background: #2E2233; color: #E6CF9C; font-size: 22px; }
.br .how article { color: #2E2233; }
.br .ready { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin: 24px 0 0; }
.br .ready strong { font: 500 28px Fraunces, Georgia, serif; }
.br progress { width: 100%; height: 12px; accent-color: #7D9270; }
.br .notice.conflict { background: #EBCBCD; color: #5A1620; border-left: 6px solid #9C2F3B; font-size: 17px; }
.br button.theme { margin-left: 20px; min-height: 36px; padding: 0 14px; }
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .br .how article, .br .story, .br .team div { animation: rise linear both; animation-timeline: view(); animation-range: entry 0% entry 60%; }
  }
}
@keyframes rise { from { opacity: 0; transform: translateY(32px); } }
.br.dark { background: #19131D; color: #F1E9EF; }
.br.dark textarea, .br.dark .card, .br.dark .task input:not([type]) { background: #2A2130; color: #F1E9EF; border-color: #4A3B52; }
.br.dark main > label { color: #F6F0EC; }
.br.dark small { color: #C5B4C4; }
.br.dark .summary { color: #2E2233; }
.br.dark button.primary { background: #E6CF9C; border-color: #E6CF9C; color: #2E2233; }
.br.dark .samples button { color: #2E2233; }
@media (max-width: 640px) {
  .br nav { position: static; padding: 14px 16px; }
  .br nav a { margin: 0 12px 0 0; font-size: 14px; }
  .br button.theme { margin-left: 0; }
  .br header { padding: 32px 16px 110px; }
  .br .hero, .br .split { grid-template-columns: 1fr; gap: 20px; }
  .br .demo { transform: none; }
  .br main, .br .how, .br .story { padding-left: 14px; padding-right: 14px; }
  .br .card { padding: 16px; border-radius: 18px; }
  .br .summary { gap: 8px; }
  .br .summary div { padding: 10px 4px; font-size: 13px; }
  .br .summary b { font-size: 30px; }
  .br .actions button, .br .tabs button { flex: 1; padding: 0 10px; }
  .br button.point { flex-wrap: wrap; }
  .br .samples small { width: 100%; }
}
.br main { position: relative; z-index: 1; }
.br.dark { background: radial-gradient(circle at 10% 30%, rgba(125,86,140,.22), transparent 35%), radial-gradient(circle at 90% 70%, rgba(110,130,96,.16), transparent 35%), #120E17; }
.br.dark .card, .br.dark .how article:nth-child(n), .br.dark .summary div { --accent: #B6A3D6; background: linear-gradient(160deg, color-mix(in srgb, var(--accent) 16%, #1D1724), #1D1724 70%); color: #F4EEF3; border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent); }
.br.dark .card.confirmed, .br.dark .how article:nth-child(2), .br.dark .summary .confirmed { --accent: #A9C796; }
.br.dark .card.unclear, .br.dark .how article:nth-child(3), .br.dark .summary .unclear { --accent: #E3C47E; }
.br.dark .card.missing, .br.dark .summary .missing { --accent: #E09AA4; }
.br.dark .card h2, .br.dark .summary b, .br.dark .how article h3 { color: var(--accent, #F4EEF3); }
.br.dark .card small { color: #BFB0C0; }
.br.dark button.point { background: rgba(255,255,255,.07); color: #F4EEF3; }
.br.dark .icon { background: var(--accent); color: #1D1724; }
.br.dark button:not(.primary):not(.point), .br.dark .samples button { background: #241D2C; border-color: #514260; color: #F4EEF3; }
.br.dark .notice { background: #2A2133; color: #F4EEF3; }
.br.dark .notice.conflict { background: #3A1C24; color: #FFD9DD; border-color: #E09AA4; }
.br nav.bar { position: sticky; top: 10px; z-index: 5; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 12px; margin: 0 16px; padding: 10px 14px; border: 1px solid rgba(230,207,156,.35); border-radius: 999px; background: rgba(46,34,51,.92); backdrop-filter: blur(12px); box-shadow: 0 14px 30px -18px rgba(0,0,0,.6); }
.br header { margin-top: -74px; padding-top: 120px; }
.br nav.bar a { margin: 0; }
.br .links, .br .side { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.br .side { justify-content: flex-end; }
.br .links a { padding: 8px 14px; border-radius: 999px; font-size: 14px; }
.br .links a:hover { background: rgba(255,255,255,.1); }
.br .brand { font: 700 32px/1.2 "Dancing Script", cursive; color: #F6F0EC; }
.br .brand em { font-style: normal; color: #E6CF9C; }
.br nav.bar .start { padding: 9px 18px; border-radius: 999px; background: #E6CF9C; color: #2E2233; font-weight: 700; font-size: 14px; }
.br footer.site { display: block; padding: 44px 6vw 18px; border-top: 3px solid #E6CF9C; border-radius: 0; background: #1F1726; color: #D9CAD8; }
.br .cols { max-width: 1040px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 32px; }
.br .cols h4 { margin: 0 0 14px; color: #E6CF9C; font: 500 19px Fraunces, Georgia, serif; }
.br .cols a { display: block; margin: 0 0 10px; }
.br .cols p { margin: 0 0 12px; line-height: 1.6; }
.br .cols small { color: #AA98AC; }
.br .cols i { float: left; display: grid; place-items: center; width: 36px; height: 36px; margin: 3px 10px 0 0; border-radius: 12px 12px 4px 12px; background: #D5E1CD; color: #2E2233; font: 700 12px Manrope, sans-serif; }
.br .cols p:nth-of-type(2) i { background: #EBCBCD; border-radius: 50%; }
.br .cols p:nth-of-type(3) i { background: #EFDFB8; border-radius: 4px 14px; }
.br .base { max-width: 1040px; margin: 28px auto 0; padding-top: 14px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; border-top: 1px solid #443650; font-size: 13px; }
.br .base a { margin: 0; }
@media (max-width: 760px) {
  .br nav.bar { position: static; grid-template-columns: 1fr; justify-items: center; margin: 0; border-radius: 0 0 24px 24px; }
  .br .links, .br .side { justify-content: center; }
  .br header { margin-top: 0; padding-top: 32px; }
}
  .br footer.site { border-top: 0; border-radius: 40px 40px 0 0; }
.br .side { gap: 20px; }
.br .base a.totop { display: inline-flex; align-items: center; gap: 10px; padding: 6px 6px 6px 18px; border-radius: 999px; border: 1px solid #E6CF9C; color: #F6F0EC; font-weight: 700; transition: background .25s, color .25s, transform .25s; }
.br .totop span { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: #E6CF9C; color: #2E2233; }
.br .base a.totop:hover { background: #E6CF9C; color: #2E2233; transform: translateY(-3px); }
.br .totop:hover span { background: #2E2233; color: #E6CF9C; }
.br .card:has(.tabs) { border-top: 6px solid #5B3E55; padding: 24px; }
.br .tabs { display: flex; gap: 4px; margin: 0 0 16px; padding: 6px; border-radius: 999px; background: #EFE4F0; }
.br .tabs button { flex: 1; min-width: 0; padding: 0 8px; border: 0; background: transparent; color: #2E2233; }
.br .tabs button.primary { background: #2E2233; color: #F6F0EC; box-shadow: 0 8px 18px -8px rgba(46,34,51,.6); }
.br .card:has(.tabs) textarea { min-height: 340px; line-height: 32px; border-left: 4px solid #E6CF9C; box-shadow: none; background: repeating-linear-gradient(transparent 0 31px, rgba(91,62,85,.09) 31px 32px) local, #FFFCFA; }
.br .task { padding: 8px 12px; border-radius: 16px; background: #D5E1CD; color: #2E2233; }
.br.dark .tabs { background: #2A2133; }
.br.dark .tabs button:not(.primary) { background: transparent; color: #F4EEF3; }
.br.dark .tabs button.primary { background: #E6CF9C; color: #2E2233; }
.br.dark .card:has(.tabs) textarea { background: #1D1724; color: #F4EEF3; }
.br .count { display: block; text-align: right; margin-top: 6px; }
.br .inbox { margin-top: 8px; }
.br .inbox > p { margin: 0 0 10px; font-weight: 700; font-size: 14px; }
.br .inbox > div { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; }
.br button.msg { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; height: auto; padding: 14px 16px; text-align: left; border-radius: 18px 18px 18px 4px; }
.br .msg span { font-weight: 400; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.br .msg em { font-style: normal; font-size: 12px; opacity: .7; }
.br button.msg.on { border: 2px solid #A9824C; }
@media (hover: hover) and (min-width: 761px) {
  .br nav.bar { display: flex; justify-content: center; width: max-content; margin: 0 auto; padding: 8px 26px; gap: 0; }
  .br nav.bar .links, .br nav.bar .side { flex-wrap: nowrap; white-space: nowrap; max-width: 0; opacity: 0; overflow: hidden; visibility: hidden; transition: max-width .45s, opacity .3s, visibility .45s, margin .45s; }
  .br nav.bar:hover .links, .br nav.bar:focus-within .links { max-width: 420px; opacity: 1; visibility: visible; margin-right: 28px; }
  .br nav.bar:hover .side, .br nav.bar:focus-within .side { max-width: 320px; opacity: 1; visibility: visible; margin-left: 28px; }
}
.br .how > div { counter-reset: step; }
.br .how article { position: relative; border-radius: 4px 40px 4px 40px; }
.br #features article { border-radius: 999px 999px 24px 24px; text-align: center; padding-top: 32px; }
.br #features .icon { margin: 0 auto 14px; border-radius: 50%; }
.br footer.site { padding: 24px 6vw 12px; }
.br .cols { gap: 20px; font-size: 13px; }
.br .cols h4 { margin-bottom: 8px; font-size: 16px; }
.br .cols p, .br .cols a { margin-bottom: 5px; line-height: 1.45; }
.br .cols .brand { font-size: 26px; }
.br .cols i { width: 28px; height: 28px; margin-top: 2px; }
.br .base { margin-top: 14px; padding-top: 10px; align-items: center; }
.br .motto { font: 700 22px "Dancing Script", cursive; color: #F6F0EC; }
.br .motto b { color: #E6CF9C; }
`;
