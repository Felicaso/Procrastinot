"use client";

import { useEffect, useState } from "react";

type Task = { id: number; text: string; done: boolean };

const EXCUSES = [
  { excuse: "I work better under pressure.", comeback: "Pressure is not a plan. Do 10 minutes now." },
  { excuse: "I'll start after I tidy my desk.", comeback: "The desk is fine. Open the file." },
  { excuse: "I'm not in the mood.", comeback: "Mood follows action. Start tiny." },
  { excuse: "I need more information first.", comeback: "Write step one with what you know." },
  { excuse: "Tomorrow I'll have more energy.", comeback: "Tomorrow-you is also tired. Go now." },
];

const LEVELS = [
  "Professional Dodger",
  "Reluctant Starter",
  "Mildly Productive",
  "Deadline Slayer",
  "Absolute Legend",
];

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..900;1,9..144,400..900&family=Caveat:wght@500;700&family=Space+Mono:wght@400;700&display=swap');

.pn-root {
  --paper: #f2e8d5;
  --ink: #1d1a16;
  --tomato: #e4452b;
  --mustard: #f2b632;
  --teal: #1f6f6b;
  background-color: var(--paper);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.09'/%3E%3C/svg%3E");
  color: var(--ink);
  font-family: 'Space Mono', monospace;
}
.pn-display { font-family: 'Fraunces', serif; }
.pn-hand { font-family: 'Caveat', cursive; }
.pn-card { border: 2px solid var(--ink); box-shadow: 6px 6px 0 var(--ink); }
.pn-btn { border: 2px solid var(--ink); box-shadow: 3px 3px 0 var(--ink); transition: transform .1s, box-shadow .1s; }
.pn-btn:hover { transform: translate(-1px,-1px); box-shadow: 5px 5px 0 var(--ink); }
.pn-btn:active { transform: translate(3px,3px); box-shadow: 0 0 0 var(--ink); }
.pn-wiggle:hover { animation: wiggle .4s ease-in-out; }
@keyframes wiggle { 0%,100%{transform:rotate(-4deg)} 50%{transform:rotate(3deg)} }
`;

function Squiggle({ color = "#e4452b" }: { color?: string }) {
  return (
    <svg viewBox="0 0 200 12" className="w-full h-3" preserveAspectRatio="none" aria-hidden>
      <path
        d="M2 8 C 40 1, 80 12, 120 5 S 190 10, 198 3"
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([
    { id: 1, text: "Open the assignment (just open it)", done: false },
    { id: 2, text: "Write one ugly paragraph", done: false },
    { id: 3, text: "Drink water like a functioning human", done: true },
  ]);
  const [input, setInput] = useState("");
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [excuseIdx, setExcuseIdx] = useState(0);
  const [showComeback, setShowComeback] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  const doneCount = tasks.filter((t) => t.done).length;
  const xp = doneCount * 10;
  const level = Math.floor(xp / 30) + 1;
  const levelTitle = LEVELS[Math.min(level - 1, LEVELS.length - 1)];
  const progress = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setTasks([{ id: Date.now(), text, done: false }, ...tasks]);
    setInput("");
  }

  function toggle(id: number) {
    setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  function remove(id: number) {
    setTasks(tasks.filter((t) => t.id !== id));
  }

  function newExcuse() {
    setExcuseIdx((i) => (i + 1) % EXCUSES.length);
    setShowComeback(false);
  }

  return (
    <div className="pn-root min-h-screen">
      <style>{STYLES}</style>

      {/* Top strip */}
      <div className="border-b-2 border-[var(--ink)] text-xs uppercase tracking-widest">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-2">
          <span>Issue No. 01</span>
          <span className="hidden sm:inline">The Student Planner of Record</span>
          <span>Est. Today</span>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-6 pb-20">
        {/* Masthead */}
        <header className="grid gap-8 pt-10 md:grid-cols-12 md:items-end">
          <div className="md:col-span-8">
            <h1 className="pn-display text-6xl font-black leading-[0.9] tracking-tight sm:text-8xl">
              Procasti
              <span className="relative inline-block -rotate-2 bg-[var(--tomato)] px-3 text-[var(--paper)]">
                NOT
              </span>
            </h1>
            <div className="mt-3 max-w-md">
              <Squiggle />
            </div>
            <p className="pn-display mt-4 text-2xl italic sm:text-3xl">
              Stop Procrastinating. <span className="font-black not-italic">Start Progressing.</span>
            </p>
          </div>

          {/* Sticker */}
          <div className="md:col-span-4 md:justify-self-end">
            <div className="pn-card pn-wiggle rotate-3 bg-[var(--mustard)] p-4 text-center">
              <p className="pn-hand text-2xl leading-6">today's rank</p>
              <p className="pn-display text-2xl font-black leading-7">{levelTitle}</p>
              <p className="mt-1 text-xs uppercase tracking-widest">
                Lv. {level} · {xp} XP
              </p>
            </div>
          </div>
        </header>

        {/* Main asymmetric grid */}
        <section className="mt-12 grid gap-8 md:grid-cols-12">
          {/* Timer */}
          <div className="md:col-span-5">
            <div className="pn-card -rotate-1 bg-[var(--teal)] p-6 text-[var(--paper)]">
              <p className="pn-hand text-2xl">cover story:</p>
              <h2 className="pn-display text-3xl font-black leading-8">The 25-Minute Rescue</h2>
              <p className="pn-display mt-4 text-7xl font-black tabular-nums sm:text-8xl">
                {mm}:{ss}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  onClick={() => setRunning(!running)}
                  className="pn-btn bg-[var(--mustard)] px-5 py-2 font-bold uppercase text-[var(--ink)]"
                >
                  {running ? "Pause" : seconds === 0 ? "Done!" : "Start"}
                </button>
                <button
                  onClick={() => {
                    setRunning(false);
                    setSeconds(25 * 60);
                  }}
                  className="pn-btn bg-[var(--paper)] px-5 py-2 font-bold uppercase text-[var(--ink)]"
                >
                  Reset
                </button>
              </div>
              <p className="pn-hand mt-4 text-xl">
                {seconds === 0 ? "Nice. Take a 5 minute break!" : "one thing. no phone. go."}
              </p>
            </div>

            {/* Excuse buster */}
            <div className="pn-card mt-10 rotate-1 bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--tomato)]">
                Excuse Buster™
              </p>
              <p className="pn-display mt-2 text-2xl italic">"{EXCUSES[excuseIdx].excuse}"</p>
              {showComeback && (
                <p className="pn-hand mt-3 text-2xl text-[var(--teal)]">
                  → {EXCUSES[excuseIdx].comeback}
                </p>
              )}
              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => setShowComeback(true)}
                  className="pn-btn bg-[var(--tomato)] px-4 py-2 text-sm font-bold uppercase text-[var(--paper)]"
                >
                  Bust it
                </button>
                <button
                  onClick={newExcuse}
                  className="pn-btn bg-[var(--paper)] px-4 py-2 text-sm font-bold uppercase"
                >
                  Next excuse
                </button>
              </div>
            </div>
          </div>

          {/* Tasks */}
          <div className="md:col-span-7 md:mt-10">
            <div className="pn-card bg-[#fffaf0] p-6">
              <div className="flex items-end justify-between">
                <h2 className="pn-display text-4xl font-black">The To-Do Column</h2>
                <span className="pn-hand text-2xl text-[var(--tomato)]">
                  {doneCount}/{tasks.length} done
                </span>
              </div>
              <Squiggle color="#1f6f6b" />

              {/* Progress bar */}
              <div className="mt-4 h-5 border-2 border-[var(--ink)] bg-[var(--paper)]">
                <div
                  className="h-full bg-[var(--mustard)] transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-1 text-xs uppercase tracking-widest">{progress}% less procrastination</p>

              {/* Add task */}
              <form onSubmit={addTask} className="mt-5 flex gap-3">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="What are you avoiding?"
                  className="min-w-0 flex-1 border-2 border-[var(--ink)] bg-white px-3 py-2 outline-none focus:bg-[#fff3c4]"
                />
                <button
                  type="submit"
                  className="pn-btn bg-[var(--ink)] px-4 py-2 font-bold uppercase text-[var(--paper)]"
                >
                  Add
                </button>
              </form>

              {/* List */}
              <ul className="mt-5 space-y-3">
                {tasks.length === 0 && (
                  <li className="pn-hand text-2xl text-[var(--teal)]">
                    Nothing here. Suspiciously productive of you.
                  </li>
                )}
                {tasks.map((t, i) => (
                  <li
                    key={t.id}
                    className="flex items-center gap-3 border-b-2 border-dashed border-[var(--ink)]/40 pb-3"
                  >
                    <span className="pn-display w-8 text-2xl font-black text-[var(--tomato)]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <button
                      onClick={() => toggle(t.id)}
                      aria-label="toggle done"
                      className={`pn-btn h-7 w-7 shrink-0 ${
                        t.done ? "bg-[var(--teal)] text-[var(--paper)]" : "bg-white"
                      }`}
                    >
                      {t.done ? "✓" : ""}
                    </button>
                    <span
                      className={`flex-1 ${
                        t.done ? "pn-hand text-2xl line-through opacity-50" : ""
                      }`}
                    >
                      {t.text}
                    </span>
                    <button
                      onClick={() => remove(t.id)}
                      aria-label="delete"
                      className="text-xl font-bold hover:text-[var(--tomato)]"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <footer className="mt-16 border-t-2 border-[var(--ink)] pt-4 text-center text-xs uppercase tracking-widest">
          ProcastiNOT · Made by a student who definitely did this on time
        </footer>
      </main>
    </div>
  );
}