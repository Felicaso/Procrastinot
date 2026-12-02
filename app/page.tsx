"use client";

import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent, DragEvent, FormEvent } from "react";

/* ---------- types ---------- */
type Att = { name: string; url?: string; data?: string };
type Task = {
  id: string;
  title: string;
  desc: string;
  due: string;
  done: boolean;
  earn?: number;
  att?: Att;
};
type Data = {
  tasks: Task[];
  pts: number;
  total: number;
  streak: number;
  best: number;
  last: string;
  name: string;
  days: Record<string, number>;
  own: string[];
  eq: { theme: string; acc: string };
  seen: string[];
};
type Screen =
  | "home"
  | "tasks"
  | "upload"
  | "sources"
  | "streak"
  | "shop"
  | "new"
  | "settings";
type Mood = "sleepy" | "happy" | "party";

/* ---------- content ---------- */
const KEY = "procastinot-v4";

const FRESH: Data = {
  tasks: [],
  pts: 0,
  total: 0,
  streak: 0,
  best: 0,
  last: "",
  name: "friend",
  days: {},
  own: [],
  eq: { theme: "", acc: "" },
  seen: [],
};

const LEVELS = [
  "Professional Dodger",
  "Reluctant Starter",
  "Mildly Productive",
  "Deadline Slayer",
  "Absolute Legend",
];

const EXCUSES = [
  { excuse: "I work better under pressure.", comeback: "Pressure is not a plan. Do 10 minutes now." },
  { excuse: "I’ll start after I tidy my desk.", comeback: "The desk is fine. Open the file." },
  { excuse: "I’m not in the mood.", comeback: "Mood follows action. Start tiny." },
  { excuse: "I need more information first.", comeback: "Write step one with what you know." },
  { excuse: "Tomorrow I’ll have more energy.", comeback: "Tomorrow-you is also tired. Go now." },
];

const TIPS = [
  "Start with the smallest task. Momentum is real.",
  "Put your phone in another room for 25 minutes.",
  "Write step one, not the whole plan.",
  "Ugly first drafts count. Do it badly, then fix it.",
  "Finish one thing before you open a new tab.",
  "Do the task you are avoiding first.",
  "Break big tasks into pieces you can do in 10 minutes.",
];

const BADGES: {
  id: string;
  icon: string;
  name: string;
  hint: string;
  test: (x: Data) => boolean;
}[] = [
  { id: "a1", icon: "🌱", name: "First stamp", hint: "Finish a task", test: (x) => x.tasks.some((t) => t.done) },
  { id: "a2", icon: "📚", name: "Ten down", hint: "Finish 10 tasks", test: (x) => x.tasks.filter((t) => t.done).length >= 10 },
  { id: "a3", icon: "🔥", name: "Three in a row", hint: "3-day streak", test: (x) => x.best >= 3 },
  { id: "a4", icon: "🚀", name: "Week warrior", hint: "7-day streak", test: (x) => x.best >= 7 },
  { id: "a5", icon: "📎", name: "Uploader", hint: "Upload to a task", test: (x) => x.tasks.some((t) => !!t.att) },
  { id: "a6", icon: "🛍", name: "Shopper", hint: "Own an item", test: (x) => x.own.length >= 1 },
  { id: "a7", icon: "🎒", name: "Collector", hint: "Own 4 items", test: (x) => x.own.length >= 4 },
  { id: "a8", icon: "💯", name: "100 club", hint: "Earn 100 points", test: (x) => x.total >= 100 },
];

const SHOP: {
  id: string;
  kind: "theme" | "acc" | "deco";
  name: string;
  cost: number;
  icon: string;
  value?: string;
}[] = [
  { id: "th1", kind: "theme", name: "Sage Garden", cost: 40, icon: "🌿", value: "sage" },
  { id: "th2", kind: "theme", name: "Sunny Day", cost: 40, icon: "🌞", value: "sun" },
  { id: "th3", kind: "theme", name: "Midnight Desk", cost: 80, icon: "🌙", value: "night" },
  { id: "ac1", kind: "acc", name: "Party hat", cost: 30, icon: "🎉", value: "hat" },
  { id: "ac2", kind: "acc", name: "Shades", cost: 50, icon: "😎", value: "shades" },
  { id: "ac3", kind: "acc", name: "Crown", cost: 120, icon: "👑", value: "crown" },
  { id: "dc1", kind: "deco", name: "Gold star stamp", cost: 20, icon: "⭐" },
  { id: "dc2", kind: "deco", name: "Coffee ring", cost: 15, icon: "☕" },
  { id: "dc3", kind: "deco", name: "Pixel cactus", cost: 25, icon: "🌵" },
  { id: "dc4", kind: "deco", name: "Mixtape", cost: 35, icon: "📼" },
  { id: "dc5", kind: "deco", name: "Lucky dice", cost: 45, icon: "🎲" },
];

/* ---------- helpers ---------- */
const ds = (offset: number): string =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000 + offset * 86400000)
    .toISOString()
    .slice(0, 10);

function dueLabel(due: string): string {
  if (!due) return "no deadline";
  const n = Math.round((new Date(due).getTime() - new Date(ds(0)).getTime()) / 86400000);
  if (n < 0) return `was due ${due}`;
  if (n === 0) return "due today";
  if (n === 1) return "due tomorrow";
  return `due in ${n} days`;
}

function readFile(f: File): Promise<Att> {
  return new Promise((resolve) => {
    const base: Att = { name: f.name };
    if (f.size > 400000) {
      resolve(base);
      return;
    }
    const r = new FileReader();
    r.onload = () => resolve({ ...base, data: typeof r.result === "string" ? r.result : undefined });
    r.onerror = () => resolve(base);
    r.readAsDataURL(f);
  });
}

function burst(x: number, y: number) {
  const colors = ["#e4452b", "#f2b632", "#1f6f6b", "#1d1a16"];
  for (let i = 0; i < 18; i++) {
    const p = document.createElement("i");
    p.className = "pn-p";
    p.style.cssText = `left:${x}px;top:${y}px;background:${colors[i % 4]};--x:${
      (Math.random() - 0.5) * 260
    }px;--y:${-Math.random() * 200 + 60}px`;
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 950);
  }
}

/* ---------- styles ---------- */
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..900;1,9..144,400..900&family=Caveat:wght@500;700&family=Space+Mono:wght@400;700&display=swap');
html,body{margin:0}
.pn{--paper:#f2e8d5;--card:#fffaf0;--ink:#1d1a16;--dark:#1d1a16;--cream:#f2e8d5;--tomato:#e4452b;--mustard:#f2b632;--teal:#1f6f6b;--sage:#b8ce9b;min-height:100vh;background-color:var(--paper);background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.09'/%3E%3C/svg%3E");color:var(--ink);font-family:'Space Mono',monospace;font-size:15px;line-height:1.5;transition:background-color .5s}
.pn[data-theme=sage]{--paper:#dfe8cf;--card:#f3f7ea}
.pn[data-theme=sun]{--paper:#f8e3a3;--card:#fdf3cf}
.pn[data-theme=night]{--paper:#2a2723;--card:#3a3631;--ink:#f2e8d5}
.pn *{box-sizing:border-box}
.pn button,.pn input,.pn textarea{font:inherit;color:inherit}
.pn-display{font-family:'Fraunces',serif}
.pn-hand{font-family:'Caveat',cursive;font-weight:700}
.pn-strip{display:flex;justify-content:space-between;border-bottom:2px solid var(--ink);font-size:11px;text-transform:uppercase;letter-spacing:.15em;padding:6px 24px}
.pn-top{display:flex;align-items:center;gap:12px;max-width:1100px;margin:0 auto;padding:14px 24px;flex-wrap:wrap}
.pn-logo{background:none;border:0;cursor:pointer;font-weight:900;font-size:28px;letter-spacing:-1px;color:var(--ink)}
.pn-logo b{color:var(--tomato)}
.pn-grow{flex:1}
.pn-pts{font-weight:700;border:2px solid var(--ink);background:var(--mustard);color:var(--dark);padding:2px 12px;cursor:pointer;box-shadow:3px 3px 0 var(--ink)}
.pn-main{max-width:1100px;margin:0 auto;padding:6px 24px 100px;animation:pn-in .35s}
@keyframes pn-in{from{opacity:0;transform:translateY(10px)}}
.pn-card{border:2px solid var(--ink);box-shadow:6px 6px 0 var(--ink);background:var(--card);padding:20px}
.pn-btn{border:2px solid var(--ink);box-shadow:3px 3px 0 var(--ink);background:var(--tomato);color:var(--cream);font-weight:700;text-transform:uppercase;padding:9px 18px;cursor:pointer;transition:transform .1s,box-shadow .1s}
.pn-btn:hover{transform:translate(-1px,-1px);box-shadow:5px 5px 0 var(--ink)}
.pn-btn:active{transform:translate(3px,3px);box-shadow:0 0 0 var(--ink)}
.pn-btn:disabled{opacity:.5;cursor:not-allowed;transform:none}
.pn-y{background:var(--mustard);color:var(--dark)}
.pn-t{background:var(--teal);color:var(--cream)}
.pn-w{background:var(--card);color:var(--ink)}
.pn-k{background:var(--ink);color:var(--paper)}
.pn-sm{padding:3px 10px;font-size:12px}
.pn-big{display:block;width:100%;font-size:18px;padding:16px}
.pn-bar{display:flex;gap:12px;flex-wrap:wrap;margin:16px 0}
.pn-acct{display:flex;align-items:center;gap:14px;margin-top:6px}
.pn-avatar{width:54px;height:54px;border-radius:50%;border:2px solid var(--ink);background:var(--sage);color:var(--dark);display:grid;place-items:center;font-weight:700;font-size:24px}
.pn-gear{margin-left:auto;width:46px;height:46px;border:2px solid var(--ink);border-radius:50%;background:var(--card);cursor:pointer;font-size:24px;transition:transform .3s}
.pn-gear:hover{transform:rotate(90deg)}
.pn-mast{display:grid;grid-template-columns:1fr auto;gap:24px;align-items:end;margin-top:22px}
.pn-h1{font-size:clamp(52px,12vw,110px);font-weight:900;line-height:.9;letter-spacing:-.03em;margin:0}
.pn-not{display:inline-block;transform:rotate(-2deg);background:var(--tomato);color:var(--cream);padding:0 .12em}
.pn-tag{font-size:clamp(20px,3.5vw,30px);font-style:italic;margin:14px 0 0}
.pn-tag b{font-style:normal;font-weight:900}
.pn-squig{width:100%;height:12px;display:block}
.pn-sticker{border:2px solid var(--ink);box-shadow:6px 6px 0 var(--ink);background:var(--mustard);color:var(--dark);padding:12px 18px;text-align:center;transform:rotate(3deg);transition:transform .2s}
.pn-sticker:hover{transform:rotate(-4deg)}
.pn-home{display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-top:34px;align-items:start}
.pn-stack{display:grid;gap:20px}
.pn-cover{display:block;width:100%;text-align:left;background:var(--teal);color:var(--cream);transform:rotate(-1deg);cursor:pointer}
.pn-cover .pn-hand{font-size:26px;display:block}
.pn-cover .pn-display{font-size:30px;font-weight:900;line-height:1.05;display:block;margin:4px 0}
.pn-seg{display:flex;gap:6px;margin:14px 0}
.pn-seg i{flex:1;height:20px;border:2px solid currentColor}
.pn-seg i.f{background:var(--mustard)}
.pn-bub{border:2px solid var(--ink);background:var(--card);padding:12px 16px;box-shadow:4px 4px 0 var(--ink);margin-bottom:14px;font-size:26px;line-height:1.1}
.pn-mas{width:min(260px,70%);display:block;margin:0 auto;animation:pn-bob 3s ease-in-out infinite}
@keyframes pn-bob{50%{transform:translateY(-8px) rotate(2deg)}}
.pn-make{display:block;width:100%;margin-top:34px;border:3px dashed var(--ink);background:var(--card);padding:18px 22px;font-weight:700;font-size:20px;text-align:left;cursor:pointer;transition:transform .15s}
.pn-make:hover{transform:rotate(-.6deg) translateY(-3px)}
.pn-h2{font-size:clamp(34px,6vw,56px);font-weight:900;line-height:1;margin:18px 0 6px}
.pn-tip{display:inline-block;border:2px solid var(--ink);background:var(--mustard);color:var(--dark);padding:3px 12px;margin:14px 0 4px;font-weight:700;box-shadow:3px 3px 0 var(--ink)}
.pn-prog{height:20px;border:2px solid var(--ink);background:var(--paper);margin-top:14px}
.pn-prog div{height:100%;background:var(--mustard);transition:width .5s}
.pn-list{list-style:none;padding:0;margin:18px 0 0;display:grid;gap:14px}
.pn-item{display:flex;align-items:center;gap:12px;border-bottom:2px dashed var(--ink);padding-bottom:12px}
.pn-num{font-family:'Fraunces',serif;font-weight:900;font-size:26px;color:var(--tomato);width:38px}
.pn-chk{width:30px;height:30px;flex-shrink:0;border:2px solid var(--ink);box-shadow:2px 2px 0 var(--ink);background:var(--card);cursor:pointer;font-weight:700}
.pn-chk.on{background:var(--teal);color:var(--cream)}
.pn-ttl{flex:1;min-width:0}
.pn-ttl b{display:block}
.pn-ttl small{opacity:.75}
.pn-ttl.done b{font-family:'Caveat',cursive;font-size:24px;text-decoration:line-through;opacity:.5}
.pn-x{background:none;border:0;cursor:pointer;font-size:22px;font-weight:700}
.pn-x:hover{color:var(--tomato)}
.pn-label{display:block;font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.1em;margin:14px 0 4px}
.pn-input{width:100%;background:var(--card);border:2px solid var(--ink);padding:9px 12px;outline:none}
.pn-input:focus{background:var(--mustard);color:var(--dark)}
.pn-form{max-width:520px}
.pn-rows{display:grid;gap:16px;margin-top:20px;max-width:700px}
.pn-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap;border:2px solid var(--ink);box-shadow:5px 5px 0 var(--ink);background:var(--card);padding:14px 18px}
.pn-row b{flex:1;min-width:120px;font-size:17px}
.pn-ok{width:42px;height:42px;border:2px solid var(--ink);border-radius:50%;display:grid;place-items:center;background:var(--sage);color:var(--dark);font-weight:700;font-size:22px}
.pn-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:24px}
.pn-c1{background:var(--mustard);color:var(--dark)}
.pn-c2{background:var(--sage);color:var(--dark)}
.pn-c3{background:var(--card)}
.pn-c4{background:#ffd9cc;color:var(--dark)}
.pn-r1{transform:rotate(-1.2deg)}
.pn-r2{transform:rotate(1deg)}
.pn-src{text-align:center;cursor:pointer;display:block}
.pn-off{opacity:.5;cursor:not-allowed;border-style:dashed}
.pn-emoji{font-size:44px;display:block}
.pn-dz{border:3px dashed var(--ink);padding:34px 20px;text-align:center;background:var(--card);transform:rotate(-.5deg);transition:background .2s}
.pn-dz.ov{background:var(--sage);color:var(--dark)}
.pn-wk{display:flex;gap:10px;margin:14px 0}
.pn-wk div{flex:1;text-align:center;font-weight:700}
.pn-wk i{display:grid;place-items:center;width:100%;aspect-ratio:1;border:2px solid var(--ink);border-radius:50%;margin-top:4px;font-style:normal;font-size:20px}
.pn-wk i.f{background:var(--tomato);color:var(--cream)}
.pn-flame{width:150px;display:block;margin:auto;transform-origin:50% 100%;animation:pn-fl 1.3s ease-in-out infinite alternate}
@keyframes pn-fl{to{transform:scale(1.08,1.12) rotate(-3deg)}}
.pn-bd{text-align:center;padding:14px 8px;border:2px solid var(--ink);background:var(--card)}
.pn-bd.lock{opacity:.4;filter:grayscale(1);border-style:dashed}
.pn-bd span{font-size:40px;display:block}
.pn-shop{position:relative;text-align:center}
.pn-tagpill{position:absolute;top:-10px;right:-8px;background:var(--tomato);color:var(--cream);border:2px solid var(--ink);padding:0 8px;font-weight:700;font-size:12px;transform:rotate(6deg)}
.pn-split{display:grid;grid-template-columns:1.2fr 1fr;gap:32px;align-items:start}
.pn-p{position:fixed;width:10px;height:14px;pointer-events:none;z-index:50;animation:pn-pf .9s ease-out forwards}
@keyframes pn-pf{to{transform:translate(var(--x),var(--y)) rotate(540deg);opacity:0}}
.pn-toast{position:fixed;left:50%;bottom:28px;transform:translate(-50%,20px);background:var(--ink);color:var(--paper);padding:10px 18px;font-weight:700;opacity:0;pointer-events:none;transition:.3s;z-index:60}
.pn-toast.on{opacity:1;transform:translate(-50%,0)}
@media(prefers-reduced-motion:reduce){.pn *{animation:none!important;transition:none!important}}
@media(max-width:800px){
  .pn-mast,.pn-home,.pn-split{grid-template-columns:1fr}
  .pn-sticker{justify-self:start}
  .pn-main{padding:6px 14px 100px}
  .pn-top{padding:12px 14px}
  .pn-strip{padding:6px 14px}
}
`;

/* ---------- small drawings ---------- */
function Squiggle({ color = "#e4452b" }: { color?: string }) {
  return (
    <svg viewBox="0 0 200 12" className="pn-squig" preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 8 C 40 1, 80 12, 120 5 S 190 10, 198 3" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function Mascot({ mood, acc }: { mood: Mood; acc: string }) {
  return (
    <svg className="pn-mas" viewBox="0 -6 120 126" role="img" aria-label={`Mascot feeling ${mood}`}>
      <ellipse cx="60" cy="112" rx="34" ry="5" fill="rgba(0,0,0,.15)" />
      <path d="M60 26q-10-14-22-8 8 4 12 10-12 0-14 8 14-2 24-4 10 2 24 4-2-8-14-8 4-6 12-10-12-6-22 8z" fill="#1f6f6b" stroke="#1d1a16" strokeWidth="3" />
      <circle cx="60" cy="68" r="42" fill="#e4452b" stroke="#1d1a16" strokeWidth="4" />
      {mood === "sleepy" && (
        <>
          <path d="M38 60q7 6 14 0M68 60q7 6 14 0" fill="none" stroke="#1d1a16" strokeWidth="4" strokeLinecap="round" />
          <path d="M52 82h16" stroke="#1d1a16" strokeWidth="4" strokeLinecap="round" />
          <text x="88" y="38" fontSize="14" fontWeight="800">z</text>
        </>
      )}
      {mood === "happy" && (
        <>
          <circle cx="45" cy="58" r="6" fill="#1d1a16" />
          <circle cx="75" cy="58" r="6" fill="#1d1a16" />
          <circle cx="47" cy="56" r="2" fill="#fff" />
          <circle cx="77" cy="56" r="2" fill="#fff" />
          <path d="M46 76q14 16 28 0" fill="none" stroke="#1d1a16" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      {mood === "party" && (
        <>
          <text x="35" y="68" fontSize="22">★</text>
          <text x="65" y="68" fontSize="22">★</text>
          <path d="M46 76q14 22 28 0z" fill="#1d1a16" />
        </>
      )}
      <circle cx="34" cy="74" r="6" fill="#f4a08f" />
      <circle cx="86" cy="74" r="6" fill="#f4a08f" />
      {acc === "hat" && <path d="M44 30L60 -2 76 30z" fill="#f2b632" stroke="#1d1a16" strokeWidth="4" />}
      {acc === "shades" && (
        <>
          <rect x="34" y="50" width="22" height="14" fill="#1d1a16" />
          <rect x="64" y="50" width="22" height="14" fill="#1d1a16" />
          <path d="M56 56h8" stroke="#1d1a16" strokeWidth="3" />
        </>
      )}
      {acc === "crown" && (
        <path d="M38 34l4-24 18 14 18-14 4 24z" fill="#f2b632" stroke="#1d1a16" strokeWidth="4" strokeLinejoin="round" />
      )}
    </svg>
  );
}

/* ---------- the app ---------- */
export default function Page() {
  const [d, setD] = useState<Data>(FRESH);
  const [ready, setReady] = useState(false);
  const [stack, setStack] = useState<Screen[]>(["home"]);
  const [target, setTarget] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);
  const [tip, setTip] = useState(TIPS[0]);
  const [exIdx, setExIdx] = useState(0);
  const [showCome, setShowCome] = useState(false);
  const [form, setForm] = useState({ title: "", desc: "", due: "" });
  const [link, setLink] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [over, setOver] = useState(false);

  const screen = stack[stack.length - 1];

  const say = useCallback((m: string) => {
    setToastMsg(m);
    setToastOn(true);
    window.setTimeout(() => setToastOn(false), 2400);
  }, []);

  /* load + save */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw) as Partial<Data>;
        setD({ ...FRESH, ...s, eq: { ...FRESH.eq, ...(s.eq ?? {}) } });
      }
    } catch {
      /* ignore broken saved data */
    }
    setTip(TIPS[new Date().getDate() % TIPS.length]);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
    } catch {
      say("Storage is full. Try a smaller file.");
    }
  }, [d, ready, say]);

  /* unlock badges */
  useEffect(() => {
    if (!ready) return;
    const fresh = BADGES.filter((b) => b.test(d) && !d.seen.includes(b.id));
    if (fresh.length === 0) return;
    setD((p) => ({ ...p, seen: [...p.seen, ...fresh.map((b) => b.id)] }));
    say(`${fresh[0].icon} Badge unlocked: ${fresh[0].name}`);
    burst(window.innerWidth / 2, window.innerHeight / 2);
  }, [d, ready, say]);

  /* navigation */
  const go = (s: Screen) => {
    setStack((st) => (s === "home" ? ["home"] : [...st, s]));
    window.scrollTo(0, 0);
  };
  const back = () => {
    setStack((st) => (st.length > 1 ? st.slice(0, -1) : st));
    window.scrollTo(0, 0);
  };

  /* Everything below reads the current date (ds, dueLabel, week) and the saved
     data from localStorage. Wait until we're in the browser so the build-time
     prerender never touches Date.now(). */
  if (!ready) {
    return (
      <div className="pn" aria-busy="true">
        <style>{STYLES}</style>
        <div className="pn-strip">
          <span>Issue No. 01</span>
          <span>The Student Planner of Record</span>
          <span>Est. Today</span>
        </div>
      </div>
    );
  }

  /* derived */
  const open = d.tasks.filter((t) => !t.done);
  const doneToday = d.days[ds(0)] ?? 0;
  const streakNow = d.last === ds(0) || d.last === ds(-1) ? d.streak : 0;
  const mood: Mood =
    d.tasks.length > 0 && open.length === 0 ? "party" : doneToday > 0 ? "happy" : "sleepy";
  const level = Math.floor(d.total / 30) + 1;
  const rank = LEVELS[Math.min(level - 1, LEVELS.length - 1)];
  const doneAll = d.tasks.filter((t) => t.done).length;
  const progress = d.tasks.length ? Math.round((doneAll / d.tasks.length) * 100) : 0;
  const next = [...open].sort((a, b) => (a.due || "9").localeCompare(b.due || "9"))[0];
  const total = doneToday + open.length;
  const ex = EXCUSES[exIdx];

  const bubble =
    mood === "party"
      ? "Everything’s done. Go touch grass. You earned it."
      : mood === "happy"
      ? streakNow >= 3
        ? "Three days in a row? Respect."
        : "Look who’s being productive."
      : streakNow
      ? "Your streak is waiting. One tiny task keeps it going."
      : "Fresh page. One small thing and we’re rolling.";

  /* actions */
  function addTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) return;
    const t: Task = {
      id: Date.now().toString(),
      title,
      desc: form.desc.trim(),
      due: form.due,
      done: false,
    };
    setD({ ...d, tasks: [...d.tasks, t] });
    setForm({ title: "", desc: "", due: "" });
    say("Task pinned to the page");
    setStack(["home", "tasks"]);
    window.scrollTo(0, 0);
  }

  function finish(id: string, el: HTMLElement) {
    const t = d.tasks.find((x) => x.id === id);
    if (!t || t.done) return;
    let { streak, best, last } = d;
    let bonus = 0;
    if (last !== ds(0)) {
      streak = last === ds(-1) ? streak + 1 : 1;
      last = ds(0);
      best = Math.max(best, streak);
      bonus = Math.min(streak, 5) * 2;
    }
    const earn = 10 + bonus;
    setD({
      ...d,
      tasks: d.tasks.map((x) => (x.id === id ? { ...x, done: true, earn } : x)),
      pts: d.pts + earn,
      total: d.total + earn,
      streak,
      best,
      last,
      days: { ...d.days, [ds(0)]: (d.days[ds(0)] ?? 0) + 1 },
    });
    say(`+${earn} points. Nice.`);
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top);
  }

  function undo(id: string) {
    const t = d.tasks.find((x) => x.id === id);
    if (!t || !t.done) return;
    const earn = t.earn ?? 10;
    setD({
      ...d,
      tasks: d.tasks.map((x) => (x.id === id ? { ...x, done: false, earn: undefined } : x)),
      pts: Math.max(0, d.pts - earn),
      total: Math.max(0, d.total - earn),
      days: { ...d.days, [ds(0)]: Math.max(0, (d.days[ds(0)] ?? 0) - 1) },
    });
  }

  function remove(id: string) {
    if (!confirm("Delete this task?")) return;
    setD({ ...d, tasks: d.tasks.filter((t) => t.id !== id) });
  }

  function attach(id: string, att: Att) {
    setD({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, att } : t)) });
    say("Added to your task ✓");
    back();
  }

  async function takeFile(f: File | undefined) {
    if (!f) return;
    attach(target, await readFile(f));
  }

  function addLink() {
    const u = link.trim();
    if (!/^https?:\/\//.test(u)) {
      say("Paste a full link starting with https://");
      return;
    }
    attach(target, { name: u, url: u });
    setLink("");
  }

  function buy(id: string, el: HTMLElement) {
    const item = SHOP.find((x) => x.id === id);
    if (!item) return;
    let pts = d.pts;
    let own = d.own;
    if (!own.includes(id)) {
      if (pts < item.cost) return;
      pts -= item.cost;
      own = [...own, id];
      say(`${item.icon} ${item.name} is yours!`);
      const r = el.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top);
    }
    let eq = d.eq;
    const v = item.value ?? "";
    if (item.kind === "theme") eq = { ...eq, theme: eq.theme === v ? "" : v };
    if (item.kind === "acc") eq = { ...eq, acc: eq.acc === v ? "" : v };
    setD({ ...d, pts, own, eq });
  }

  const week = Array.from({ length: 7 }, (_, i) => {
    const day = ds(i - 6);
    return {
      key: day,
      label: new Date(`${day}T12:00`).toLocaleDateString("en", { weekday: "short" }).slice(0, 2),
      on: (d.days[day] ?? 0) > 0,
    };
  });

  const targetTask = d.tasks.find((t) => t.id === target);

  if (!ready) return <div className="pn" />;

  return (
    <div className="pn" data-theme={d.eq.theme}>
      <style>{STYLES}</style>

      <div className="pn-strip">
        <span>Issue No. 01</span>
        <span>The Student Planner of Record</span>
        <span>Est. Today</span>
      </div>

      <div className="pn-top">
        {screen !== "home" && (
          <button className="pn-btn pn-sm pn-y" onClick={back} aria-label="Go back">
            ← Back
          </button>
        )}
        <button className="pn-logo pn-display" onClick={() => go("home")}>
          Procasti<b>NOT</b>
        </button>
        <span className="pn-grow" />
        <button className="pn-pts" onClick={() => go("shop")} aria-label="Your points, open the shop">
          ★ {d.pts}
        </button>
      </div>

      <main className="pn-main" key={screen}>
        {/* ===== HOME ===== */}
        {screen === "home" && (
          <>
            <div className="pn-acct">
              <div className="pn-avatar" aria-hidden="true">
                {d.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="pn-hand" style={{ fontSize: 22 }}>School / Work acc</div>
                <b>{d.name}</b>
              </div>
              <button
                className="pn-gear"
                aria-label="Settings"
                onClick={() => {
                  setNameDraft(d.name);
                  go("settings");
                }}
              >
                ⚙
              </button>
            </div>

            <header className="pn-mast">
              <div>
                <h1 className="pn-display pn-h1">
                  Procasti<span className="pn-not">NOT</span>
                </h1>
                <div style={{ maxWidth: 420, marginTop: 12 }}>
                  <Squiggle />
                </div>
                <p className="pn-display pn-tag">
                  Stop Procrastinating. <b>Start Progressing.</b>
                </p>
              </div>
              <div className="pn-sticker">
                <div className="pn-hand" style={{ fontSize: 24, lineHeight: 1 }}>today’s rank</div>
                <div className="pn-display" style={{ fontSize: 22, fontWeight: 900, lineHeight: 1.2 }}>{rank}</div>
                <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: ".15em", marginTop: 4 }}>
                  Lv. {level} · {d.total} XP
                </div>
              </div>
            </header>

            <section className="pn-home">
              <div>
                <div className="pn-bub pn-hand">{bubble}</div>
                <Mascot mood={mood} acc={d.eq.acc} />
              </div>

              <div className="pn-stack">
                <button className="pn-card pn-cover" onClick={() => go("tasks")}>
                  <span className="pn-hand">cover story: today’s task</span>
                  <span className="pn-display">{next ? next.title : "Nothing yet. Tap to add."}</span>
                  <span className="pn-seg" aria-label="Daily progress" style={{ display: "flex" }}>
                    {Array.from({ length: Math.min(12, total || 5) }, (_, i) => (
                      <i key={i} className={i < doneToday ? "f" : ""} />
                    ))}
                  </span>
                  <span style={{ display: "block" }}>
                    <b>{doneToday}</b> done today · <b>{open.length}</b> to go
                  </span>
                </button>

                <button className="pn-btn pn-y pn-big" onClick={() => go("upload")}>
                  📎 Upload
                </button>
                <button className="pn-btn pn-t pn-big" onClick={() => go("streak")}>
                  🔥 Streak · {streakNow} {streakNow === 1 ? "day" : "days"}
                </button>
              </div>
            </section>

            <button className="pn-make" onClick={() => go("new")}>
              ＋ Make your own task…
            </button>
          </>
        )}

        {/* ===== TASKS ===== */}
        {screen === "tasks" && (
          <>
            <h2 className="pn-display pn-h2">The To-Do Column</h2>
            <div style={{ maxWidth: 360 }}>
              <Squiggle color="#1f6f6b" />
            </div>
            <p className="pn-tip">💡 Tip: {tip}</p>

            <div className="pn-prog">
              <div style={{ width: `${progress}%` }} />
            </div>
            <p style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: ".15em", margin: "4px 0 0" }}>
              {doneAll}/{d.tasks.length} done · {progress}% less procrastination
            </p>

            <div className="pn-bar">
              <button className="pn-btn" onClick={() => go("new")}>＋ New task</button>
              <button className="pn-btn pn-y" onClick={() => go("upload")}>📎 Upload</button>
            </div>

            <div className="pn-split">
              <ul className="pn-list">
                {d.tasks.length === 0 && (
                  <li className="pn-hand" style={{ fontSize: 26, color: "var(--teal)" }}>
                    Nothing here. Suspiciously productive of you.
                  </li>
                )}
                {d.tasks.map((t, i) => (
                  <li className="pn-item" key={t.id}>
                    <span className="pn-num">{String(i + 1).padStart(2, "0")}</span>
                    <button
                      className={`pn-chk ${t.done ? "on" : ""}`}
                      aria-label={t.done ? "Mark as not done" : "Mark as done"}
                      onClick={(e) => (t.done ? undo(t.id) : finish(t.id, e.currentTarget))}
                    >
                      {t.done ? "✓" : ""}
                    </button>
                    <div className={`pn-ttl ${t.done ? "done" : ""}`}>
                      <b>{t.title}</b>
                      {t.desc && <small>{t.desc}</small>}
                      <small style={{ display: "block" }}>
                        {dueLabel(t.due)}
                        {t.att ? ` · 📎 ${t.att.name.slice(0, 18)}` : ""}
                      </small>
                    </div>
                    <button className="pn-x" aria-label="Delete task" onClick={() => remove(t.id)}>
                      ×
                    </button>
                  </li>
                ))}
              </ul>

              <div className="pn-card pn-r2" style={{ background: "var(--card)" }}>
                <p style={{ margin: 0, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".15em", color: "var(--tomato)" }}>
                  Excuse Buster™
                </p>
                <p className="pn-display" style={{ fontSize: 24, fontStyle: "italic", margin: "8px 0" }}>
                  “{ex.excuse}”
                </p>
                {showCome && (
                  <p className="pn-hand" style={{ fontSize: 26, color: "var(--teal)", margin: "0 0 8px" }}>
                    → {ex.comeback}
                  </p>
                )}
                <div className="pn-bar" style={{ margin: "10px 0 0" }}>
                  <button className="pn-btn pn-sm" onClick={() => setShowCome(true)}>Bust it</button>
                  <button
                    className="pn-btn pn-sm pn-w"
                    onClick={() => {
                      setExIdx((exIdx + 1) % EXCUSES.length);
                      setShowCome(false);
                    }}
                  >
                    Next excuse
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ===== UPLOAD ===== */}
        {screen === "upload" && (
          <>
            <h2 className="pn-display pn-h2">Upload</h2>
            <p className="pn-hand" style={{ fontSize: 26, margin: 0 }}>
              Pick a task, then add a photo, file or link to it. A ✓ means it’s already in.
            </p>
            <div className="pn-rows">
              {d.tasks.length === 0 && (
                <p className="pn-hand" style={{ fontSize: 26 }}>
                  No tasks yet. Make one first, then come back to attach your work.
                </p>
              )}
              {d.tasks.map((t) => (
                <div className="pn-row" key={t.id}>
                  <b>{t.title}</b>
                  {t.att?.data && (
                    <a className="pn-btn pn-sm pn-w" style={{ textDecoration: "none" }} href={t.att.data} download={t.att.name}>
                      Save
                    </a>
                  )}
                  {t.att?.url && (
                    <a
                      className="pn-btn pn-sm pn-w"
                      style={{ textDecoration: "none" }}
                      href={t.att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open
                    </a>
                  )}
                  {t.att ? (
                    <>
                      <span className="pn-ok" aria-label="Already uploaded">✓</span>
                      <button
                        className="pn-btn pn-sm pn-y"
                        onClick={() => {
                          setTarget(t.id);
                          go("sources");
                        }}
                      >
                        Replace
                      </button>
                    </>
                  ) : (
                    <button
                      className="pn-btn pn-sm pn-t"
                      aria-label={`Add upload to ${t.title}`}
                      onClick={() => {
                        setTarget(t.id);
                        go("sources");
                      }}
                    >
                      ＋
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {/* ===== UPLOAD SOURCES ===== */}
        {screen === "sources" && (
          <>
            <h2 className="pn-display pn-h2">
              Add to: {targetTask ? targetTask.title : "task"}
            </h2>
            <p className="pn-hand" style={{ fontSize: 26, margin: "0 0 18px" }}>
              Choose how you want to bring it in.
            </p>

            <div
              className={`pn-dz ${over ? "ov" : ""}`}
              onDragOver={(e: DragEvent<HTMLDivElement>) => {
                e.preventDefault();
                setOver(true);
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e: DragEvent<HTMLDivElement>) => {
                e.preventDefault();
                setOver(false);
                takeFile(e.dataTransfer.files[0]);
              }}
            >
              <div className="pn-display" style={{ fontSize: 28, fontWeight: 900 }}>Drop a file here</div>
              <div>or pick a way in below</div>
            </div>

            <div className="pn-grid" style={{ marginTop: 26 }}>
              <label className="pn-card pn-c1 pn-src pn-r1">
                <span className="pn-emoji">📷</span>
                <b>Camera</b>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  hidden
                  onChange={(e: ChangeEvent<HTMLInputElement>) => takeFile(e.target.files?.[0])}
                />
              </label>
              <div className="pn-card pn-c2 pn-src pn-off" aria-disabled="true">
                <span className="pn-emoji">☁️</span>
                <b>Drive</b>
                <div className="pn-hand" style={{ fontSize: 22 }}>Needs a Google API key</div>
              </div>
              <label className="pn-card pn-c3 pn-src pn-r2">
                <span className="pn-emoji">📄</span>
                <b>File</b>
                <input
                  type="file"
                  hidden
                  onChange={(e: ChangeEvent<HTMLInputElement>) => takeFile(e.target.files?.[0])}
                />
              </label>
              <div className="pn-card pn-c4 pn-src pn-off" aria-disabled="true">
                <span className="pn-emoji">➕</span>
                <b>Other apps</b>
                <div className="pn-hand" style={{ fontSize: 22 }}>Coming soon</div>
              </div>
            </div>

            <div className="pn-form" style={{ marginTop: 26 }}>
              <label className="pn-label" htmlFor="pn-link">🔗 Link</label>
              <input
                id="pn-link"
                className="pn-input"
                type="url"
                placeholder="https://…"
                value={link}
                onChange={(e) => setLink(e.target.value)}
              />
              <div className="pn-bar">
                <button className="pn-btn pn-y" onClick={addLink}>Add link</button>
              </div>
            </div>
          </>
        )}

        {/* ===== STREAK ===== */}
        {screen === "streak" && (
          <>
            <div className="pn-split">
              <div>
                <h2 className="pn-display pn-h2">The Streak Club</h2>
                <p className="pn-hand" style={{ fontSize: 28, margin: "6px 0" }}>
                  {streakNow >= 7
                    ? "You’re on fire!"
                    : streakNow >= 3
                    ? "Three days in a row? Respect."
                    : streakNow
                    ? "Your future self says thanks."
                    : "Fresh start. Today is a good day for one small thing."}
                </p>
                <div className="pn-wk">
                  {week.map((w) => (
                    <div key={w.key}>
                      {w.label}
                      <i className={w.on ? "f" : ""}>{w.on ? "✓" : ""}</i>
                    </div>
                  ))}
                </div>
                <p>
                  <b className="pn-display" style={{ fontSize: 64 }}>{streakNow}</b> day streak · best{" "}
                  <b>{d.best}</b>
                </p>
                <button className="pn-btn pn-y" onClick={() => go("shop")}>🛍 Shop</button>
              </div>

              <div>
                <svg className="pn-flame" viewBox="0 0 100 130" aria-hidden="true">
                  <path
                    d="M50 6C58 34 90 48 86 84c-3 24-20 40-36 40S14 108 14 86c0-20 12-28 18-42 6 10 8 16 14 18C46 40 42 22 50 6z"
                    fill="#e4452b"
                    stroke="#1d1a16"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M50 62c4 14 24 22 22 40-2 12-12 18-22 18s-20-6-22-18c-2-14 14-24 22-40z"
                    fill="#f2b632"
                    stroke="#1d1a16"
                    strokeWidth="3"
                  />
                </svg>
              </div>
            </div>

            <h2 className="pn-display pn-h2" style={{ fontSize: 36, marginTop: 34 }}>Goodies</h2>
            <div className="pn-grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", marginTop: 14 }}>
              {BADGES.map((b) => (
                <div key={b.id} className={`pn-bd ${d.seen.includes(b.id) ? "" : "lock"}`}>
                  <span>{b.icon}</span>
                  <b>{b.name}</b>
                  <br />
                  <small>{b.hint}</small>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ===== SHOP ===== */}
        {screen === "shop" && (
          <>
            <h2 className="pn-display pn-h2">Reward Shop</h2>
            <p className="pn-hand" style={{ fontSize: 28, margin: "0 0 20px" }}>
              You have {d.pts} points. Finish a task for +10, plus a streak bonus.
            </p>
            <div className="pn-grid">
              {SHOP.map((item, i) => {
                const own = d.own.includes(item.id);
                const equipped =
                  (item.kind === "theme" && d.eq.theme === item.value) ||
                  (item.kind === "acc" && d.eq.acc === item.value);
                const label = own ? (item.value ? (equipped ? "Unequip" : "Equip") : "Owned") : `${item.cost} pts`;
                return (
                  <div
                    key={item.id}
                    className={`pn-card pn-shop pn-c${(i % 4) + 1} ${i % 2 ? "pn-r2" : "pn-r1"}`}
                  >
                    <span className="pn-tagpill">{item.kind}</span>
                    <span className="pn-emoji" style={{ fontSize: 50 }}>{item.icon}</span>
                    <b>{item.name}</b>
                    <div style={{ marginTop: 10 }}>
                      <button
                        className="pn-btn pn-sm pn-k"
                        disabled={(!own && d.pts < item.cost) || (own && !item.value)}
                        onClick={(e) => buy(item.id, e.currentTarget)}
                      >
                        {label}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ===== NEW TASK ===== */}
        {screen === "new" && (
          <>
            <h2 className="pn-display pn-h2">New task</h2>
            <form className="pn-form" onSubmit={addTask}>
              <label className="pn-label" htmlFor="pn-title">Title</label>
              <input
                id="pn-title"
                className="pn-input"
                required
                placeholder="What are you avoiding?"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />

              <label className="pn-label" htmlFor="pn-desc">Description / task</label>
              <textarea
                id="pn-desc"
                className="pn-input"
                rows={4}
                value={form.desc}
                onChange={(e) => setForm({ ...form, desc: e.target.value })}
              />

              <label className="pn-label" htmlFor="pn-due">Due date</label>
              <input
                id="pn-due"
                className="pn-input"
                type="date"
                value={form.due}
                onChange={(e) => setForm({ ...form, due: e.target.value })}
              />

              <div className="pn-bar" style={{ marginTop: 22 }}>
                <button className="pn-btn" type="submit">Finish</button>
              </div>
            </form>
          </>
        )}

        {/* ===== SETTINGS ===== */}
        {screen === "settings" && (
          <>
            <h2 className="pn-display pn-h2">Settings</h2>
            <div className="pn-form">
              <label className="pn-label" htmlFor="pn-name">Your name</label>
              <input
                id="pn-name"
                className="pn-input"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
              />
              <div className="pn-bar">
                <button
                  className="pn-btn"
                  onClick={() => {
                    setD({ ...d, name: nameDraft.trim() || "friend" });
                    say("Name saved");
                  }}
                >
                  Save name
                </button>
              </div>
              <div className="pn-bar" style={{ marginTop: 40 }}>
                <button
                  className="pn-btn pn-y"
                  onClick={() => {
                    if (confirm("Erase all tasks, points and badges?")) {
                      setD(FRESH);
                      setStack(["home"]);
                      say("Fresh start");
                    }
                  }}
                >
                  Reset everything
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      <footer style={{ borderTop: "2px solid var(--ink)", padding: "14px 24px", textAlign: "center", fontSize: 11, textTransform: "uppercase", letterSpacing: ".15em" }}>
        ProcastiNOT · Made by a student who definitely did this on time
      </footer>

      <div className={`pn-toast ${toastOn ? "on" : ""}`} role="status">
        {toastMsg}
      </div>
    </div>
  );
}