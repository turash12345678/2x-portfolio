import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import SolutionVideo from "@/components/SolutionVideo";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  FigmaIcon,
  PlayIcon,
  SparklesIcon,
  Tick01Icon,
} from "@hugeicons/core-free-icons";
import { Pill, FIGMA_URL } from "@/components/Navbar/NavbarV2";

/* Interactive comic version of the 10 Minute School case study.
   Structure decoded from Growth.Design's case-study template (beat-by-beat
   deck, persona bubble -> annotation -> insight card, progress + milestone
   path + meter, cheat sheet, secret slide). All product visuals are
   SHORIF's real prototype recordings / before-after images from this repo —
   no redrawn UI. Voice: "I" (solo designer). 78% = A/B preference only. */

const INK = "#1a1a19";
const GREY = "#6b6962";
const GREEN = "#00a63d";
const MONO = "'Geist Mono', monospace";
const ARCHIVO = "'Archivo', sans-serif";

type InsightKind = "psychology" | "data" | "ethical";
type Beat =
  | { kind: "bubble"; who: "student" | "me"; text: string }
  | { kind: "note"; text: string }
  | { kind: "insight"; insight: InsightKind; title: string; text: string }
  | { kind: "item"; text: string };

type Visual =
  | { type: "video"; variant: "cover" | "solution" | "flow01" | "flow02" | "flow03" | "flow04" | "audit" }
  | { type: "image"; src: string; alt: string }
  | { type: "split"; before: string; after: string }
  | { type: "type"; big: string; sub: string }
  | { type: "roles" }
  | { type: "ethics" }
  | { type: "cheat" }
  | { type: "secret" }
  | { type: "done" };

type Panel = {
  title: string;
  goal: number; // 0..4 milestone index
  focus: number; // Focus Level at panel end, 0..100
  visual: Visual;
  sticky?: string;
  beats: Beat[];
};

const GOALS = ["Join", "Survive", "Audit", "Redesign", "Prove"];

const PANELS: Panel[] = [
  {
    title: "The Live Class That Drowned in Its Own Chat",
    goal: 0,
    focus: 80,
    visual: { type: "video", variant: "cover" },
    beats: [
      { kind: "note", text: "5 psychology fixes · 4 min · I redesigned the live classroom, solo." },
      { kind: "bubble", who: "me", text: "Use your → arrow key, Space, or swipe. One beat at a time." },
    ],
  },
  {
    title: "7:00 PM. Class Is Live.",
    goal: 0,
    focus: 72,
    visual: { type: "video", variant: "cover" },
    sticky: "weak 3G",
    beats: [
      { kind: "bubble", who: "student", text: "I joined on my phone, on weak 3G. The teacher is mid-equation." },
      { kind: "bubble", who: "student", text: "I have one real question. Watch what happens to it." },
    ],
  },
  {
    title: "The Flood",
    goal: 1,
    focus: 28,
    visual: {
      type: "image",
      src: "/images/iteration-asking-doubts-before.b64.txt",
      alt: "Before: asking doubts in the flooded legacy chat",
    },
    sticky: "15 msg/sec",
    beats: [
      { kind: "bubble", who: "student", text: "Greetings, memes, emojis — my question scrolled away in seconds." },
      { kind: "note", text: "Unmoderated chat swallows real conceptual doubts before anyone can spot them." },
      {
        kind: "insight",
        insight: "psychology",
        title: "Cognitive Load / Split-Attention",
        text: "Watching, reading chat, and copying notes compete for one working memory. Something always loses — usually the concept.",
      },
    ],
  },
  {
    title: "Three Roles, One Feed",
    goal: 1,
    focus: 22,
    visual: { type: "roles" },
    beats: [
      { kind: "bubble", who: "me", text: "I counted who was forced into that single stream: teacher, classmates, content." },
      { kind: "note", text: "Three different jobs, one chaotic feed, zero separation." },
      {
        kind: "insight",
        insight: "psychology",
        title: "Hick's Law",
        text: "Every extra element is a choice the student must filter in real time. Filtering is work — and it is not learning.",
      },
    ],
  },
  {
    title: "Then It Froze",
    goal: 1,
    focus: 10,
    visual: {
      type: "image",
      src: "/images/iteration-video-player-before.b64.txt",
      alt: "Before: HD-locked video player with no quality fallback or rewind",
    },
    sticky: "no rewind",
    beats: [
      { kind: "bubble", who: "student", text: "3G dropped. The HD stream locked. No rewind — the class moved on without me." },
      {
        kind: "insight",
        insight: "psychology",
        title: "Loss Aversion + Reactance",
        text: "Falling behind feels like loss; having no control breeds frustration. I had to design for the network students actually have.",
      },
    ],
  },
  {
    title: "So I Audited Everything",
    goal: 2,
    focus: 34,
    visual: { type: "video", variant: "audit" },
    sticky: "19 sheets",
    beats: [
      { kind: "bubble", who: "me", text: "19 audit sheets later, I had 5 ways the legacy UI failed human cognition." },
      {
        kind: "insight",
        insight: "data",
        title: "Jobs-To-Be-Done",
        text: "The student's job is “don't miss the concept” — not “watch a feed”. Every fix had to serve that one job.",
      },
    ],
  },
  {
    title: "One Class, Three Rooms",
    goal: 3,
    focus: 58,
    visual: { type: "video", variant: "solution" },
    sticky: "3 calm tabs",
    beats: [
      { kind: "bubble", who: "student", text: "Same class. But now everything has its own room." },
      {
        kind: "insight",
        insight: "psychology",
        title: "Progressive Disclosure",
        text: "One job per surface. Everything else is one tap away — not in your face while the teacher is deriving.",
      },
    ],
  },
  {
    title: "Ask AI, or Ask the Teacher",
    goal: 3,
    focus: 68,
    visual: { type: "video", variant: "flow01" },
    sticky: "photo doubt → AI",
    beats: [
      { kind: "bubble", who: "student", text: "Quick doubt? AI answers instantly — even from a photo of my math." },
      { kind: "note", text: "Real question? It goes to the Teacher Inbox, without flooding the class." },
      {
        kind: "insight",
        insight: "psychology",
        title: "Friction, Placed Correctly",
        text: "Remove friction from asking. Add a small gate only where human attention is scarce — the teacher's.",
      },
    ],
  },
  {
    title: "Discussion Gets a Home",
    goal: 3,
    focus: 76,
    visual: { type: "video", variant: "flow02" },
    sticky: "one view only",
    beats: [
      { kind: "bubble", who: "student", text: "We can still talk — it just doesn't hijack the lesson anymore." },
      {
        kind: "insight",
        insight: "psychology",
        title: "Containment / Exit Points",
        text: "Conversation leaks everywhere when it has no home. Give it one room, and the lesson stays clean.",
      },
    ],
  },
  {
    title: "Polls That Don't Block the Board",
    goal: 3,
    focus: 84,
    visual: { type: "video", variant: "flow04" },
    sticky: "bottom sheet",
    beats: [
      { kind: "bubble", who: "student", text: "The poll slides up from the bottom. I answer without leaving the video." },
      {
        kind: "insight",
        insight: "psychology",
        title: "Goal-Gradient + Feedback Loops",
        text: "Small visible progress, instant signal to the teacher — participation without covering the derivation.",
      },
    ],
  },
  {
    title: "Control Comes Back",
    goal: 3,
    focus: 92,
    visual: { type: "video", variant: "flow03" },
    sticky: "360p + seek",
    beats: [
      { kind: "bubble", who: "student", text: "Missed a step? I seek back 5 seconds. Weak network? I drop to 360p myself." },
      {
        kind: "insight",
        insight: "psychology",
        title: "Perceived Control",
        text: "This is the antidote to the freeze in panel 5. The student who can recover, stays.",
      },
    ],
  },
  {
    title: "The Test",
    goal: 4,
    focus: 94,
    visual: { type: "type", big: "78%", sub: "chose the calmer 3-tab Layout B" },
    beats: [
      { kind: "bubble", who: "me", text: "I put both layouts in front of students. 78% preferred the 3-tab Layout B." },
      { kind: "note", text: "That is a preference result — I claim nothing about marks or retention from it." },
      {
        kind: "insight",
        insight: "data",
        title: "Recognition over Recall",
        text: "Students recognized calm the moment they saw it. They did not need it explained.",
      },
    ],
  },
  {
    title: "What I Refused to Build",
    goal: 4,
    focus: 94,
    visual: { type: "ethics" },
    beats: [
      { kind: "bubble", who: "me", text: "No engagement-bait chat. No fake “live” scarcity. No dark-pattern notifications." },
      {
        kind: "insight",
        insight: "ethical",
        title: "Reactance / Respecting Attention",
        text: "A classroom that tricks students back has already lost them. Attention earned beats attention captured.",
      },
    ],
  },
  {
    title: "Chaos vs Calm",
    goal: 4,
    focus: 96,
    visual: {
      type: "split",
      before: "/images/iteration-asking-doubts-before.b64.txt",
      after: "/images/iteration-asking-doubts-after.b64.txt",
    },
    beats: [
      { kind: "bubble", who: "student", text: "Same moment in class. Left: where my question drowned. Right: where it lands." },
      {
        kind: "insight",
        insight: "psychology",
        title: "Peak-End Rule",
        text: "People remember the peak and the end. I designed the end to be calm.",
      },
    ],
  },
  {
    title: "Cheat Sheet",
    goal: 4,
    focus: 96,
    visual: { type: "cheat" },
    beats: [
      { kind: "item", text: "1 · One job per surface — Progressive Disclosure" },
      { kind: "item", text: "2 · Friction only where attention is scarce" },
      { kind: "item", text: "3 · Give conversation a home — Containment" },
      { kind: "item", text: "4 · Feedback without blocking — bottom-sheet polls" },
      { kind: "item", text: "5 · Control is retention — seek + quality, always" },
    ],
  },
  {
    title: "You Found the Secret Slide",
    goal: 4,
    focus: 98,
    visual: { type: "secret" },
    beats: [
      { kind: "bubble", who: "me", text: "Most people never get here. Your reward: the real prototype, live." },
    ],
  },
  {
    title: "That's the Story",
    goal: 4,
    focus: 100,
    visual: { type: "done" },
    beats: [
      { kind: "bubble", who: "me", text: "I turned a 1,000-student chat flood into focus. Now touch the real thing." },
    ],
  },
];

const INSIGHT_STYLE: Record<InsightKind, { label: string; color: string; bg: string }> = {
  psychology: { label: "#PSYCHOLOGY INSIGHT", color: "#c2185b", bg: "#fdf0f5" },
  data: { label: "#DATA INSIGHT", color: "#1565c0", bg: "#eef4fc" },
  ethical: { label: "#ETHICAL INSIGHT", color: "#455a64", bg: "#eef2f3" },
};

function B64Image({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    fetch(src)
      .then((r) => r.text())
      .then((b64) => live && setUri(`data:image/webp;base64,${b64.trim()}`))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [src]);
  return uri ? (
    <img src={uri} alt={alt} className={className} />
  ) : (
    <div className={`${className ?? ""} bg-[#0b0f1e]`} role="img" aria-label={alt} />
  );
}

function VisualStage({ panel, beat }: { panel: Panel; beat: number }) {
  const v = panel.visual;
  const frame =
    "relative mx-auto flex max-h-full w-full items-center justify-center overflow-hidden rounded-[16px] bg-[#0b0f1e] shadow-[0_24px_60px_rgba(26,26,25,0.18)]";
  let inner: React.ReactNode = null;
  if (v.type === "video") {
    inner = <SolutionVideo variant={v.variant} className="aspect-video max-h-full w-full object-cover" />;
  } else if (v.type === "image") {
    inner = <B64Image src={v.src} alt={v.alt} className="aspect-[428/340] max-h-full w-full object-cover" />;
  } else if (v.type === "split") {
    inner = (
      <div className="grid aspect-video max-h-full w-full grid-cols-2">
        <div className="relative">
          <B64Image src={v.before} alt="Before: flooded chat" className="h-full w-full object-cover" />
          <span className="absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-[11px] font-bold tracking-widest text-white" style={{ fontFamily: MONO }}>BEFORE</span>
        </div>
        <div className="relative">
          <B64Image src={v.after} alt="After: calm three-tab classroom" className="h-full w-full object-cover" />
          <span className="absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-bold tracking-widest text-white" style={{ fontFamily: MONO, background: GREEN }}>AFTER</span>
        </div>
      </div>
    );
  } else if (v.type === "type") {
    inner = (
      <div className="flex aspect-video max-h-full w-full flex-col items-center justify-center gap-3 bg-[#f4f3ef] px-6 text-center">
        <p className="text-[88px] font-bold leading-none tracking-[-4px] sm:text-[140px]" style={{ color: INK, fontFamily: ARCHIVO }}>{v.big}</p>
        <p className="text-[17px] font-medium sm:text-[20px]" style={{ color: GREY }}>{v.sub}</p>
        <div className="mt-2 flex h-3 w-full max-w-[420px] overflow-hidden rounded-full bg-[#e3dfd6]" role="img" aria-label="78 percent preferred Layout B, 22 percent the legacy layout">
          <motion.div initial={{ width: 0 }} animate={{ width: "78%" }} transition={{ duration: 0.9, ease: [0.25, 0.1, 0.25, 1] }} style={{ background: GREEN }} />
        </div>
        <p className="text-[12px] tracking-widest" style={{ color: GREY, fontFamily: MONO }}>LAYOUT B 78 · LEGACY 22 — PREFERENCE, A/B</p>
      </div>
    );
  } else if (v.type === "roles") {
    inner = (
      <div className="flex aspect-video max-h-full w-full flex-col items-center justify-center gap-4 bg-[#f4f3ef] px-6">
        {["TEACHER — deriving live", "CLASSMATES — 1,000 chatting", "CONTENT — polls, quizzes, notes"].map((r, i) => (
          <motion.div
            key={r}
            initial={{ opacity: 0, x: i % 2 ? 40 : -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.25, duration: 0.45 }}
            className="w-full max-w-[520px] rounded-[12px] border border-[#e3dfd6] bg-white px-5 py-4 text-center text-[15px] font-bold tracking-wide sm:text-[18px]"
            style={{ color: INK, fontFamily: ARCHIVO }}
          >
            {r}
          </motion.div>
        ))}
        <p className="text-[13px] font-bold tracking-[0.2em] text-[#c2185b]" style={{ fontFamily: MONO }}>↓ ALL IN ONE FEED ↓</p>
      </div>
    );
  } else if (v.type === "ethics") {
    inner = (
      <div className="flex aspect-video max-h-full w-full flex-col items-center justify-center gap-4 bg-[#f4f3ef] px-6">
        {["Engagement-bait chat", "Fake “live” scarcity", "Dark-pattern notifications"].map((r, i) => (
          <motion.div
            key={r}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.3, duration: 0.4 }}
            className="flex w-full max-w-[520px] items-center gap-3 rounded-[12px] border border-[#e3dfd6] bg-white px-5 py-4"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={20} strokeWidth={2} color="#c2185b" />
            <span className="text-[16px] font-semibold line-through decoration-[#c2185b] decoration-2 sm:text-[19px]" style={{ color: INK }}>{r}</span>
          </motion.div>
        ))}
      </div>
    );
  } else if (v.type === "cheat") {
    inner = (
      <div className="flex aspect-video max-h-full w-full items-center justify-center bg-[#1a1a19] px-6 text-center">
        <div>
          <p className="text-[13px] tracking-[0.25em] text-[#00a63d]" style={{ fontFamily: MONO }}>SCREENSHOT THIS</p>
          <p className="mt-3 text-[30px] font-bold leading-[36px] text-white sm:text-[44px] sm:leading-[50px]" style={{ fontFamily: ARCHIVO }}>
            5 Psychology Fixes<br />for Live Classes
          </p>
          <p className="mt-3 text-[14px] text-white/60">by Turash Ahsan · 10 Minute School redesign</p>
        </div>
      </div>
    );
  } else if (v.type === "secret") {
    inner = (
      <a
        href="/10ms"
        className="group flex aspect-video max-h-full w-full flex-col items-center justify-center gap-4 bg-[#0b0f1e] px-6 text-center focus:outline-none focus-visible:ring-4 focus-visible:ring-[#00a63d]"
        aria-label="Open the live 10 Minute School prototype"
      >
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#00a63d] transition-transform group-hover:scale-110">
          <HugeiconsIcon icon={PlayIcon} size={34} strokeWidth={2} color="#ffffff" />
        </span>
        <span className="text-[24px] font-bold text-white sm:text-[32px]" style={{ fontFamily: ARCHIVO }}>Try the Real Prototype</span>
        <span className="text-[13px] tracking-[0.2em] text-white/50" style={{ fontFamily: MONO }}>TURASHAHSAN.VERCEL.APP/10MS</span>
      </a>
    );
  } else {
    inner = (
      <div className="flex aspect-video max-h-full w-full flex-col items-center justify-center gap-5 bg-[#f4f3ef] px-6 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: GREEN }}>
          <HugeiconsIcon icon={Tick01Icon} size={32} strokeWidth={2.5} color="#ffffff" />
        </span>
        <p className="text-[26px] font-bold leading-[32px] sm:text-[36px] sm:leading-[42px]" style={{ color: INK, fontFamily: ARCHIVO }}>
          Flood → Focus.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Pill label="View Design File" icon={<HugeiconsIcon icon={FigmaIcon} size={14} strokeWidth={1.75} color="#707070" />} href={FIGMA_URL} />
          <Pill label="View Prototype" icon={<HugeiconsIcon icon={PlayIcon} size={14} strokeWidth={1.75} color="#707070" />} href="/10ms" newTab={false} />
        </div>
      </div>
    );
  }
  return (
    <div className={frame}>
      {inner}
      {panel.sticky && beat >= 1 && (
        <motion.span
          initial={{ opacity: 0, rotate: -8, scale: 0.8 }}
          animate={{ opacity: 1, rotate: -4, scale: 1 }}
          className="absolute right-4 top-4 rounded-[4px] bg-[#ffd54f] px-3 py-1.5 text-[13px] font-bold text-[#1a1a19] shadow-md"
          style={{ fontFamily: MONO }}
        >
          {panel.sticky}
        </motion.span>
      )}
    </div>
  );
}

function BeatView({ beat }: { beat: Beat }) {
  if (beat.kind === "bubble") {
    return (
      <div
        className={`max-w-[92%] rounded-[18px] px-5 py-4 text-[17px] font-medium leading-[26px] sm:text-[19px] sm:leading-[29px] ${
          beat.who === "student"
            ? "self-start rounded-bl-[4px] bg-white text-[#1a1a19] shadow-[0_10px_30px_rgba(26,26,25,0.08)]"
            : "self-end rounded-br-[4px] bg-[#1a1a19] text-white"
        }`}
      >
        <span className="mb-1 block text-[10px] font-bold tracking-[0.22em] opacity-50" style={{ fontFamily: MONO }}>
          {beat.who === "student" ? "THE STUDENT" : "TURASH — DESIGNER"}
        </span>
        {beat.text}
      </div>
    );
  }
  if (beat.kind === "note") {
    return (
      <p className="self-start text-[15px] font-medium leading-[23px] sm:text-[16px]" style={{ color: GREY }}>
        {beat.text}
      </p>
    );
  }
  if (beat.kind === "item") {
    return (
      <p className="self-stretch rounded-[12px] border border-[#e3dfd6] bg-white px-5 py-3.5 text-[16px] font-semibold leading-[24px] sm:text-[18px]" style={{ color: INK }}>
        {beat.text}
      </p>
    );
  }
  const s = INSIGHT_STYLE[beat.insight];
  return (
    <div
      className="self-stretch rounded-[14px] border-l-4 px-5 py-4"
      style={{ background: s.bg, borderColor: s.color }}
      role="note"
      aria-label={`${s.label}: ${beat.title}`}
    >
      <p className="text-[11px] font-bold tracking-[0.18em]" style={{ color: s.color, fontFamily: MONO }}>
        📌 {s.label}
      </p>
      <p className="mt-1.5 text-[19px] font-bold leading-[25px]" style={{ color: INK, fontFamily: ARCHIVO }}>
        {beat.title}
      </p>
      <p className="mt-1 text-[15px] font-medium leading-[23px] sm:text-[16px] sm:leading-[25px]" style={{ color: "#3d3b36" }}>
        {beat.text}
      </p>
    </div>
  );
}

export default function TenMinuteSchoolInteractive() {
  const [[panelIdx, beatIdx], setPos] = useState<[number, number]>([0, 0]);
  const reduceMotion = useReducedMotion();
  const touchX = useRef<number | null>(null);
  const panel = PANELS[panelIdx];
  const totalBeats = useMemo(() => PANELS.reduce((n, p) => n + p.beats.length, 0), []);
  const doneBeats =
    PANELS.slice(0, panelIdx).reduce((n, p) => n + p.beats.length, 0) + beatIdx + 1;
  const progress = doneBeats / totalBeats;
  const atStart = panelIdx === 0 && beatIdx === 0;
  const atEnd = panelIdx === PANELS.length - 1 && beatIdx === panel.beats.length - 1;

  const next = useCallback(() => {
    setPos(([p, b]) => {
      if (b < PANELS[p].beats.length - 1) return [p, b + 1];
      if (p < PANELS.length - 1) return [p + 1, 0];
      return [p, b];
    });
  }, []);
  const prev = useCallback(() => {
    setPos(([p, b]) => {
      if (b > 0) return [p, b - 1];
      if (p > 0) return [p - 1, PANELS[p - 1].beats.length - 1];
      return [p, b];
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  useEffect(() => {
    document.title = "Interactive Story — 10 Minute School Live Class Redesign";
  }, []);

  const focusColor = panel.focus < 35 ? "#c2185b" : panel.focus < 65 ? "#e65100" : GREEN;

  return (
    <div
      className="fixed inset-0 flex h-dvh flex-col overflow-hidden bg-[#f4f3ef]"
      style={{ fontFamily: "'DM Sans', sans-serif" }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (dx < -48) next();
        else if (dx > 48) prev();
        touchX.current = null;
      }}
    >
      {/* Header: logo · milestone path · counter + exit */}
      <header className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-8 sm:pt-6">
        <a
          href="/case-story/10-minute-school"
          aria-label="Back to the case study"
          className="shrink-0 text-[22px] font-bold leading-none tracking-[-1.1755px] text-black transition-opacity hover:opacity-80 sm:text-[26px]"
          style={{ fontFamily: "'Inclusive Sans', sans-serif" }}
        >
          2x<span className="text-[#ff5100]">.</span>
        </a>
        <ol className="hidden items-center gap-1 md:flex" aria-label="Story progress">
          {GOALS.map((g, i) => {
            const state = i < panel.goal ? "done" : i === panel.goal ? "now" : "todo";
            return (
              <li key={g} className="flex items-center gap-1">
                <span
                  className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold tracking-widest"
                  style={{
                    fontFamily: MONO,
                    background: state === "now" ? INK : state === "done" ? "#e0f2e6" : "transparent",
                    color: state === "now" ? "#fff" : state === "done" ? GREEN : "#a39d8f",
                  }}
                  aria-current={state === "now" ? "step" : undefined}
                >
                  {state === "done" && <HugeiconsIcon icon={Tick01Icon} size={12} strokeWidth={2.5} color={GREEN} />}
                  {g.toUpperCase()}
                </span>
                {i < GOALS.length - 1 && <span aria-hidden="true" className="h-px w-4 bg-[#d6d1c6]" />}
              </li>
            );
          })}
        </ol>
        <div className="flex shrink-0 items-center gap-3">
          <span className="text-[13px] font-bold tracking-widest" style={{ color: GREY, fontFamily: MONO }} aria-label={`Panel ${panelIdx + 1} of ${PANELS.length}`}>
            {panelIdx + 1} / {PANELS.length}
          </span>
          <a
            href="/case-story/10-minute-school"
            aria-label="Exit interactive story"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f4f4f4] transition-colors hover:bg-[#e9e7df] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00a63d]"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2} color="#707070" />
          </a>
        </div>
      </header>

      {/* Mobile Focus meter */}
      <div className="flex items-center gap-3 px-4 pt-3 lg:hidden" aria-label={`Focus level ${panel.focus} percent`}>
        <span className="text-[10px] font-bold tracking-[0.2em]" style={{ color: GREY, fontFamily: MONO }}>FOCUS</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#e3dfd6]">
          <motion.div className="h-full rounded-full" animate={{ width: `${panel.focus}%`, background: focusColor }} transition={{ duration: reduceMotion ? 0 : 0.6 }} />
        </div>
        <span className="text-[12px] font-bold" style={{ color: focusColor, fontFamily: MONO }}>{panel.focus}%</span>
      </div>

      {/* Stage */}
      <main className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 flex-col gap-4 overflow-y-auto px-4 pb-24 pt-4 sm:px-8 lg:flex-row lg:items-center lg:gap-10 lg:overflow-visible lg:pb-20">
        {/* Desktop Focus meter */}
        <div className="hidden shrink-0 flex-col items-center gap-3 self-center lg:flex" aria-label={`Focus level ${panel.focus} percent`}>
          <span className="text-[13px] font-bold" style={{ color: focusColor, fontFamily: MONO }}>{panel.focus}%</span>
          <div className="flex h-[300px] w-2.5 items-end overflow-hidden rounded-full bg-[#e3dfd6]">
            <motion.div className="w-full rounded-full" animate={{ height: `${panel.focus}%`, background: focusColor }} transition={{ duration: reduceMotion ? 0 : 0.6 }} />
          </div>
          <span className="text-[10px] font-bold tracking-[0.25em]" style={{ color: GREY, fontFamily: MONO, writingMode: "vertical-rl" }}>
            FOCUS LEVEL
          </span>
        </div>

        {/* Visual */}
        <div className="order-1 min-w-0 flex-1 lg:order-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={panelIdx}
              initial={reduceMotion ? false : { opacity: 0, x: 48 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, x: -48 }}
              transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
            >
              <VisualStage panel={panel} beat={beatIdx} />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Narration column */}
        <section className="order-2 flex w-full shrink-0 flex-col lg:order-1 lg:w-[430px]" aria-live="polite">
          <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.22em]" style={{ color: GREEN, fontFamily: MONO }}>
            <HugeiconsIcon icon={SparklesIcon} size={14} strokeWidth={2} color={GREEN} />
            PANEL {String(panelIdx + 1).padStart(2, "0")} · {GOALS[panel.goal].toUpperCase()}
          </p>
          <h1
            className="mt-2 text-[30px] font-bold leading-[36px] tracking-[-1.2px] sm:text-[40px] sm:leading-[46px]"
            style={{ color: INK, fontFamily: ARCHIVO }}
          >
            {panel.title}
          </h1>
          <div className="mt-5 flex flex-col gap-3.5">
            {panel.beats.slice(0, beatIdx + 1).map((beat, i) => (
              <motion.div
                key={`${panelIdx}-${i}`}
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
                className="flex flex-col"
              >
                <BeatView beat={beat} />
              </motion.div>
            ))}
          </div>
        </section>
      </main>

      {/* Controls */}
      <div className="absolute bottom-6 right-4 flex items-center gap-2.5 sm:right-8">
        <button
          type="button"
          onClick={prev}
          disabled={atStart}
          aria-label="Previous beat"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-[0_10px_30px_rgba(26,26,25,0.14)] transition-opacity disabled:opacity-35 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00a63d]"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={22} strokeWidth={2} color={INK} />
        </button>
        <button
          type="button"
          onClick={next}
          disabled={atEnd}
          aria-label={atEnd ? "End of story" : "Next beat"}
          className="flex h-12 items-center gap-2 rounded-full px-6 text-[15px] font-bold text-white shadow-[0_10px_30px_rgba(26,26,25,0.2)] transition-opacity disabled:opacity-35 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00a63d]"
          style={{ background: INK }}
        >
          {atEnd ? "The End" : "Next"}
          {!atEnd && <HugeiconsIcon icon={ArrowRight01Icon} size={20} strokeWidth={2} color="#ffffff" />}
        </button>
      </div>
      <p className="absolute bottom-8 left-4 hidden text-[11px] tracking-[0.18em] sm:left-8 md:block" style={{ color: "#a39d8f", fontFamily: MONO }}>
        ← → KEYS · SPACE · SWIPE
      </p>

      {/* Progress bar */}
      <div className="absolute inset-x-0 bottom-0 h-[5px] bg-[#e3dfd6]" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Story progress">
        <motion.div className="h-full" style={{ background: GREEN }} animate={{ width: `${progress * 100}%` }} transition={{ duration: reduceMotion ? 0 : 0.4 }} />
      </div>
    </div>
  );
}
