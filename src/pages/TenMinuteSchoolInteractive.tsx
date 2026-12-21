import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  FigmaIcon,
  PlayIcon,
  SparklesIcon,
  EyeIcon,
  MessageMultiple01Icon,
  AiChat02Icon,
  Message01Icon,
  ChartBarLineIcon,
  PlayCircleIcon,
} from "@hugeicons/core-free-icons";
import { FIGMA_URL, Pill } from "@/components/Navbar/NavbarV2";
import {
  TeacherInboxIcon,
  DiscussionBoxIcon,
  QuizTabIcon,
  AskAiKnotIcon,
  PaperPlaneIcon,
  SeekBackward5Icon,
  SettingsGearIcon,
  UsersJoinedIcon,
} from "@/components/TenMs/TenMsIcons";

/* V2 — story first, show don't tell.
   12 implemented scenes. No case-study recordings, no insight paragraphs.
   Text budget per scene: headline (3-7 words) + caption (<=12) + tag chip.
   Product UI reuses his real prototype system: tab bar (#00c457 active,
   #677185 inactive, 63x3 indicator), chat bubbles (#242629 / white),
   Ask AI pill, LIVE badge (#eb1f26), doodle bg, teacher frame asset. */

const CREAM = "#F4F3EF";
const INK = "#1A1A19";
const GREEN = "#00C457";
const GREEN_D = "#1bab54";
const RED = "#eb1f26";
const ORANGE = "#F26B1D";

type SceneMeta = { headline: string; caption: string; tag: string; focus: number };
const SCENES: SceneMeta[] = [
  { headline: "1,000 students. One chat.", caption: "A live class, drowning.", tag: "10 Minute School", focus: 85 },
  { headline: "You join. One question.", caption: "7:00 PM. Teacher mid-equation.", tag: "Cold open", focus: 80 },
  { headline: "Gone in seconds.", caption: "Your question, buried alive.", tag: "Cognitive load", focus: 25 },
  { headline: "3G froze. Class didn't.", caption: "No rewind. No mercy.", tag: "Loss aversion", focus: 10 },
  { headline: "One class. Three rooms.", caption: "Every job gets a home.", tag: "Progressive disclosure", focus: 70 },
  { headline: "Ask. Answered. Instantly.", caption: "Doubts stop flooding class.", tag: "Friction, placed right", focus: 85 },
  { headline: "Chat, contained.", caption: "Discussion lives in its box.", tag: "Containment", focus: 88 },
  { headline: "Tap. See. Learn.", caption: "Polls without leaving class.", tag: "Feedback loop", focus: 92 },
  { headline: "Rewind the freeze.", caption: "Seek back. Drop quality. Stay.", tag: "Perceived control", focus: 95 },
  { headline: "Chaos → calm.", caption: "Drag it yourself.", tag: "Peak-end", focus: 100 },
  { headline: "78% chose calm.", caption: "Layout B, A/B preference test.", tag: "Recognition", focus: 100 },
  { headline: "That's the fix.", caption: "Five moves. One calm class.", tag: "Cheat sheet", focus: 100 },
];

const CHAT = [
  "sir??", "bujhlam na", "answer pls", "same", "page number?",
  "audio nai", "yes sir", "repeat pls", "next slide", "exam e ashbe?",
  "sir sir sir", "ami pari na", "🔥🔥", "voice clear na", "homework?",
  "bujhsi!", "aro ekbar", "😭😭", "time koto?", "slide dao",
];
const QUESTION = "Sir, why does x = 4?";

/* ---------- shared pieces (his prototype look) ---------- */

function LiveBadges({ time = "07:00" }: { time?: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="h-[21px] px-1.5 rounded-[3px] bg-white flex items-center gap-1 text-[#3d3d3d]">
        <UsersJoinedIcon size={11} />
        <span className="text-[10px] font-semibold tabular-nums">1,000</span>
      </div>
      <div className="h-[21px] px-1.5 rounded-[3px] text-white flex items-center gap-1" style={{ background: RED }}>
        <span className="text-[9.5px] font-extrabold">LIVE</span>
        <span className="text-[9.5px] font-medium tabular-nums">{time}</span>
      </div>
    </div>
  );
}

function TeacherFrame({ blur = 0, gray = false, children }: { blur?: number; gray?: boolean; children?: React.ReactNode }) {
  return (
    <div className="relative w-full overflow-hidden bg-[#101828]" style={{ aspectRatio: "1206/590" }}>
      <img
        src="/10ms/teacher-video.png"
        alt="Teacher live class"
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover transition-all duration-700"
        style={{ filter: `blur(${blur}px) ${gray ? "grayscale(0.7)" : ""}` }}
      />
      {children}
    </div>
  );
}

function TabBar({ active }: { active: "inbox" | "discussion" | "quiz" }) {
  const tabs = [
    { id: "inbox" as const, label: "Teacher Inbox", Icon: TeacherInboxIcon },
    { id: "discussion" as const, label: "Discussion Box", Icon: DiscussionBoxIcon },
    { id: "quiz" as const, label: "Quiz", Icon: QuizTabIcon },
  ];
  return (
    <div className="flex w-full items-start justify-center gap-2 bg-white px-2 pt-3 shadow-[0_4px_15.1px_rgba(0,0,0,0.04)] sm:gap-[17px]">
      {tabs.map(({ id, label, Icon }) => (
        <div
          key={id}
          className="flex flex-col items-center gap-2 whitespace-nowrap"
          style={{ color: active === id ? GREEN : "#677185" }}
        >
          <span className="flex h-[24px] items-center gap-[5px] px-1">
            <Icon size={20} className="shrink-0" />
            <span className="text-[11px] font-medium leading-[15px] sm:text-[12.2346px]">{label}</span>
          </span>
          <span
            className="block h-[3px] w-[63px] rounded-full"
            style={{ background: GREEN, opacity: active === id ? 1 : 0 }}
          />
        </div>
      ))}
    </div>
  );
}

function Bubble({ text, mine = false, highlight = false, small = false }: {
  text: string; mine?: boolean; highlight?: boolean; small?: boolean;
}) {
  return (
    <div
      className={`${mine ? "self-end bg-white text-[#24262d] rounded-tl-[12px]" : "self-start bg-[#242629] text-[#f7f8f8] rounded-tr-[12px]"} rounded-bl-[12px] rounded-br-[12px] shadow-sm ${small ? "px-2.5 py-1.5 text-[12px]" : "px-3.5 py-2.5 text-[14px]"} font-medium leading-[1.35] max-w-[82%]`}
      style={highlight ? { boxShadow: `0 0 0 2.5px ${GREEN}, 0 8px 24px rgba(0,196,87,.35)` } : undefined}
    >
      {mine && <div className="text-[11px] font-bold text-[#8c94a4] text-right leading-snug">You</div>}
      {text}
    </div>
  );
}

function Phone({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`relative mx-auto w-[min(340px,86vw)] overflow-hidden rounded-[40px] border-[10px] border-[#141414] bg-white shadow-[0_32px_80px_rgba(26,26,25,0.28)] ${className}`}
    >
      <div className="absolute left-1/2 top-2 z-30 h-[22px] w-[92px] -translate-x-1/2 rounded-full bg-[#141414]" />
      {children}
    </div>
  );
}

function DoodleBg() {
  return (
    <div className="absolute inset-0 bg-[#eae7f4] pointer-events-none">
      <img src="/10ms/chat-doodle-bg.png" alt="" draggable={false} className="h-full w-full object-cover opacity-50 mix-blend-multiply" />
    </div>
  );
}

const ease = [0.22, 1, 0.36, 1] as const;
function useTick(ms: number, active: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setN((v) => v + 1), ms);
    return () => clearInterval(id);
  }, [ms, active]);
  return n;
}

/* ---------- scenes ---------- */

function SceneCover({ reduced }: { reduced: boolean }) {
  const spots = [
    { t: "sir??", x: -250, y: "6%", r: -8 }, { t: "answer pls", x: 190, y: "2%", r: 6 },
    { t: "bujhlam na", x: -275, y: "34%", r: 5 }, { t: "🔥🔥🔥", x: 215, y: "30%", r: -6 },
    { t: "repeat pls", x: -260, y: "62%", r: -5 }, { t: "same 😭", x: 205, y: "58%", r: 8 },
    { t: "page number?", x: -235, y: "86%", r: 4 }, { t: "exam e ashbe?", x: 180, y: "84%", r: -4 },
  ];
  return (
    <div className="relative py-4">
      {spots.map((s, i) => (
        <motion.div
          key={i}
          className="absolute z-20 hidden lg:block"
          style={{ left: `calc(50% + ${s.x}px)`, top: s.y }}
          initial={reduced ? false : { opacity: 0, scale: 0.4, rotate: s.r * 2 }}
          animate={{ opacity: 1, scale: 1, rotate: s.r, y: reduced ? 0 : [0, -7, 0] }}
          transition={{ delay: 0.35 + i * 0.16, duration: 0.55, ease, y: { delay: 1 + i * 0.2, duration: 2.6, repeat: Infinity, ease: "easeInOut" } }}
        >
          <div className="whitespace-nowrap rounded-2xl bg-[#242629] px-3 py-1.5 text-[13px] font-medium text-white shadow-lg">{s.t}</div>
        </motion.div>
      ))}
      <motion.div initial={reduced ? false : { opacity: 0, y: 36 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }}>
        <Phone>
          <div className="relative">
            <TeacherFrame />
            <div className="absolute right-3 top-10"><LiveBadges /></div>
          </div>
          <div className="relative flex h-[210px] flex-col gap-2 overflow-hidden px-4 pt-4">
            <DoodleBg />
            {CHAT.slice(0, 5).map((t, i) => (
              <motion.div key={i} className="relative z-10 flex" initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.22, duration: 0.4, ease }}>
                <Bubble text={t} small />
              </motion.div>
            ))}
          </div>
        </Phone>
      </motion.div>
    </div>
  );
}

function SceneJoin({ reduced }: { reduced: boolean }) {
  const [typed, setTyped] = useState(reduced ? QUESTION.length : 0);
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setTyped((v) => (v >= QUESTION.length ? v : v + 1)), 65);
    return () => clearInterval(id);
  }, [reduced]);
  const sent = typed >= QUESTION.length;
  return (
    <Phone>
      <div className="relative">
        <TeacherFrame />
        <div className="absolute right-3 top-10"><LiveBadges /></div>
        <motion.div
          className="absolute left-3 top-10 rounded-full bg-black/55 px-3 py-1 text-[12px] font-semibold text-white backdrop-blur"
          initial={reduced ? false : { opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        >
          7:00 PM
        </motion.div>
      </div>
      <div className="relative flex h-[250px] flex-col px-4 pt-4">
        <DoodleBg />
        <div className="relative z-10 flex flex-col gap-2">
          <Bubble text="Good evening, everyone!" small />
          <Bubble text="Chapter 4 today 📐" small />
        </div>
        <div className="relative z-10 mt-auto pb-4">
          <AnimatePresence>
            {sent && (
              <motion.div className="mb-3 flex justify-end" initial={{ opacity: 0, y: 14, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 320, damping: 22 }}>
                <Bubble text={QUESTION} mine highlight />
              </motion.div>
            )}
          </AnimatePresence>
          <div className="flex items-center gap-2 rounded-full bg-white px-4 py-3 shadow-[0_4px_20px_rgba(0,0,0,0.08)]">
            <span className="flex-1 truncate text-[14px] text-[#24262d]">
              {sent ? <span className="text-[#9aa1ad]">Message</span> : QUESTION.slice(0, typed)}
              {!sent && <span className="ml-0.5 inline-block h-[14px] w-[2px] animate-pulse align-middle" style={{ background: GREEN }} />}
            </span>
            <span className="flex size-[30px] items-center justify-center rounded-full text-white transition-colors" style={{ background: sent ? GREEN_D : "#e5e7eb" }}>
              <PaperPlaneIcon size={15} />
            </span>
          </div>
        </div>
      </div>
    </Phone>
  );
}

function SceneFlood({ reduced }: { reduced: boolean }) {
  const [fast, setFast] = useState(false);
  const tick = useTick(fast ? 130 : 340, !reduced);
  const count = reduced ? 14 : Math.min(4 + tick, 18);
  const msgs = Array.from({ length: count }, (_, i) => CHAT[i % CHAT.length]);
  return (
    <div className="flex flex-col items-center gap-4">
      <Phone>
        <div className="relative">
          <TeacherFrame />
          <div className="absolute right-3 top-10"><LiveBadges time="07:01" /></div>
        </div>
        <div className="relative h-[270px] overflow-hidden px-4">
          <DoodleBg />
          <motion.div
            className="relative z-10 flex flex-col gap-2 pt-4"
            animate={{ y: -Math.max(0, 46 + count * 38 - 258) }}
            transition={{ duration: 0.45, ease }}
          >
            <div className="flex justify-end"><Bubble text={QUESTION} mine highlight small /></div>
            {msgs.map((t, i) => (
              <motion.div key={i} className="flex" initial={reduced ? false : { opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
                <Bubble text={t} small />
              </motion.div>
            ))}
          </motion.div>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-16 bg-gradient-to-b from-[#eae7f4] to-transparent" />
        </div>
      </Phone>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => setFast((v) => !v)}
        className="min-h-[44px] rounded-full bg-[#1A1A19] px-5 text-[14px] font-semibold text-white active:scale-95 transition-transform"
        aria-pressed={fast}
      >
        {fast ? "Slower" : "Faster ⚡"}
      </button>
    </div>
  );
}

function SceneFreeze({ reduced }: { reduced: boolean }) {
  const tick = useTick(900, !reduced);
  const mins = Math.min(tick, 4);
  return (
    <Phone>
      <div className="relative">
        <TeacherFrame blur={3} gray>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/35">
            <motion.div
              className="size-14 rounded-full border-4 border-white/25"
              style={{ borderTopColor: "#fff" }}
              animate={reduced ? {} : { rotate: 360 }}
              transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
            />
            <span className="rounded-full bg-black/60 px-3 py-1 text-[12px] font-semibold text-white">Buffering… 3G</span>
          </div>
        </TeacherFrame>
        <div className="absolute right-3 top-10"><LiveBadges time={`07:0${mins}`} /></div>
      </div>
      <div className="relative flex h-[250px] flex-col gap-2 overflow-hidden px-4 pt-4">
        <DoodleBg />
        {["sir agay jan", "next topic!", "bujhsi sir", "aro fast"].map((t, i) => (
          <motion.div key={i} className="relative z-10 flex" initial={reduced ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.8, duration: 0.4 }}>
            <Bubble text={t} small />
          </motion.div>
        ))}
        <motion.div
          className="relative z-10 mt-auto mb-5 self-center rounded-full px-4 py-2 text-[13px] font-bold text-white shadow-lg"
          style={{ background: RED }}
          initial={reduced ? false : { opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: reduced ? 0 : 3.4, type: "spring", stiffness: 300, damping: 18 }}
        >
          Class moved on →
        </motion.div>
      </div>
    </Phone>
  );
}

function SceneRooms({ reduced }: { reduced: boolean }) {
  const rooms = [
    { label: "Teacher Inbox", Icon: TeacherInboxIcon, color: GREEN, lines: ["Ask AI", "Teacher"] },
    { label: "Discussion Box", Icon: DiscussionBoxIcon, color: ORANGE, lines: ["Friends", "Chat"] },
    { label: "Quiz", Icon: QuizTabIcon, color: "#7C5CFC", lines: ["Polls", "Tap"] },
  ];
  return (
    <div className="flex flex-col items-center gap-5 py-2">
      <motion.div
        className="flex gap-2 sm:gap-3"
        initial="stack" animate="spread"
        variants={{ stack: {}, spread: { transition: { staggerChildren: reduced ? 0 : 0.18, delayChildren: reduced ? 0 : 0.45 } } }}
      >
        {rooms.map(({ label, Icon, color, lines }, i) => (
          <motion.div
            key={label}
            className="flex w-[104px] flex-col items-center gap-2 rounded-[26px] bg-white px-2 py-5 shadow-[0_18px_44px_rgba(26,26,25,0.14)] sm:w-[150px] sm:py-7"
            variants={{
              stack: reduced ? {} : { x: (1 - i) * 108, rotate: (i - 1) * 7, scale: 0.92 },
              spread: { x: 0, rotate: 0, scale: 1, transition: { type: "spring", stiffness: 190, damping: 21 } },
            }}
          >
            <span className="flex size-12 items-center justify-center rounded-2xl text-white sm:size-14" style={{ background: color }}>
              <Icon size={26} />
            </span>
            <span className="text-center text-[12px] font-bold leading-tight text-[#24262d] sm:text-[14px]">{label}</span>
            <span className="flex gap-1">
              {lines.map((l) => (
                <span key={l} className="whitespace-nowrap rounded-full bg-[#F4F3EF] px-2 py-0.5 text-[10px] font-semibold text-[#6B6962]">{l}</span>
              ))}
            </span>
          </motion.div>
        ))}
      </motion.div>
      <motion.div
        className="w-[min(470px,92vw)] overflow-hidden rounded-[24px] shadow-[0_18px_44px_rgba(26,26,25,0.14)]"
        initial={reduced ? false : { opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 1.15, duration: 0.55, ease }}
      >
        <TabBar active="inbox" />
      </motion.div>
    </div>
  );
}

function SceneAskAi({ reduced }: { reduced: boolean }) {
  const [mode, setMode] = useState<"ai" | "teacher">("ai");
  const [phase, setPhase] = useState(reduced ? 2 : 0); // 0 typing, 1 thinking, 2 answered
  useEffect(() => {
    if (reduced) return;
    const t1 = setTimeout(() => setPhase(1), 1100);
    const t2 = setTimeout(() => setPhase(2), 2100);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [reduced, mode]);
  const pick = (m: "ai" | "teacher") => { setMode(m); setPhase(reduced ? 2 : 1); };
  return (
    <Phone>
      <div className="relative">
        <TeacherFrame />
        <div className="absolute right-3 top-10"><LiveBadges time="07:12" /></div>
      </div>
      <TabBar active="inbox" />
      <div className="relative flex h-[250px] flex-col px-4 pt-4">
        <DoodleBg />
        <div className="relative z-10 flex flex-col gap-2.5">
          <motion.div className="flex justify-end" initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <Bubble text={QUESTION} mine small />
          </motion.div>
          <AnimatePresence mode="wait">
            {phase === 1 && (
              <motion.div key="typing" className="flex" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="flex items-center gap-1.5 rounded-tr-[12px] rounded-bl-[12px] rounded-br-[12px] bg-[#242629] px-3.5 py-3">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="size-1.5 animate-bounce rounded-full" style={{ background: "#26c163", animationDelay: `${i * 140}ms` }} />
                  ))}
                </div>
              </motion.div>
            )}
            {phase === 2 && (
              <motion.div key={mode} className="flex" initial={{ opacity: 0, y: 14, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 22 }}>
                <div className="max-w-[84%] rounded-tr-[12px] rounded-bl-[12px] rounded-br-[12px] bg-[#242629] px-3.5 py-2.5 shadow-sm">
                  <div className="mb-1 flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-[#8c94a4]">{mode === "ai" ? "Ask AI" : "Teacher"}</span>
                    {mode === "ai" && <span className="rounded-full bg-white px-1.5 py-[2px] text-[8.5px] font-bold text-[#1bab54]">GPT 4.0</span>}
                  </div>
                  <p className="text-[14px] font-medium leading-[1.35] text-[#f7f8f8]">
                    {mode === "ai" ? "x + 3 = 7, so x = 4 ✓" : "Great question! x = 4 ✓"}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="relative z-10 mt-auto flex items-center gap-2 pb-4" onPointerDown={(e) => e.stopPropagation()}>
          <button
            type="button" onClick={() => pick("ai")} aria-pressed={mode === "ai"}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border text-[13px] font-semibold transition-all active:scale-95"
            style={mode === "ai"
              ? { background: "#e9fbf0", borderColor: "#26c163", color: "#186336" }
              : { background: "#fff", borderColor: "#ededf1", color: "#24262d" }}
          >
            <AskAiKnotIcon size={15} className={mode === "ai" ? "text-[#1bab54]" : "text-[#24262d]"} /> Ask AI
          </button>
          <button
            type="button" onClick={() => pick("teacher")} aria-pressed={mode === "teacher"}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border text-[13px] font-semibold transition-all active:scale-95"
            style={mode === "teacher"
              ? { background: "#242629", borderColor: "#242629", color: "#fff" }
              : { background: "#fff", borderColor: "#ededf1", color: "#24262d" }}
          >
            <TeacherInboxIcon size={17} /> Teacher
          </button>
        </div>
      </div>
    </Phone>
  );
}

function SceneDiscussion({ reduced }: { reduced: boolean }) {
  const tick = useTick(1100, !reduced);
  const shown = reduced ? 5 : Math.min(2 + tick, 5);
  return (
    <Phone>
      <div className="relative">
        <TeacherFrame />
        <div className="absolute right-3 top-10"><LiveBadges time="07:15" /></div>
        <motion.div
          className="absolute left-3 top-10 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[12px] font-semibold text-white backdrop-blur"
          initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
        >
          <span className="size-2 rounded-full" style={{ background: GREEN }} /> Lesson clean
        </motion.div>
      </div>
      <TabBar active="discussion" />
      <div className="relative px-4 pb-5 pt-4">
        <DoodleBg />
        <motion.div
          className="relative z-10 rounded-[24px] border-2 border-dashed bg-white/55 p-3 backdrop-blur-[2px]"
          style={{ borderColor: ORANGE }}
          initial={reduced ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 220, damping: 20 }}
        >
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide" style={{ color: ORANGE }}>
            <DiscussionBoxIcon size={15} /> Discussion Box
          </div>
          <div className="flex h-[168px] flex-col gap-2 overflow-hidden">
            {["ami bujhsi!", "same same", "example dao", "🔥", "next chapter?"].slice(0, shown).map((t, i) => (
              <motion.div key={i} className="flex" initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                <Bubble text={t} small mine={i % 2 === 1} />
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </Phone>
  );
}

function ScenePoll({ reduced }: { reduced: boolean }) {
  const options = [
    { k: "A", t: "goes", pct: 72 },
    { k: "B", t: "go", pct: 18 },
    { k: "C", t: "went", pct: 10 },
  ];
  const [picked, setPicked] = useState<string | null>(reduced ? "A" : null);
  useEffect(() => {
    if (reduced) return;
    const id = setTimeout(() => setPicked((p) => p ?? "A"), 2600);
    return () => clearTimeout(id);
  }, [reduced]);
  return (
    <Phone>
      <div className="relative">
        <TeacherFrame />
        <div className="absolute right-3 top-10"><LiveBadges time="07:18" /></div>
      </div>
      <TabBar active="quiz" />
      <div className="relative bg-[#F7F8F8] px-4 pb-6 pt-4" onPointerDown={(e) => e.stopPropagation()}>
        <motion.div
          className="rounded-[24px] bg-white p-4 shadow-[0_14px_36px_rgba(26,26,25,0.10)]"
          initial={reduced ? false : { opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 230, damping: 22 }}
        >
          <div className="mb-1 flex items-center justify-between">
            <span className="rounded-full px-2.5 py-1 text-[11px] font-bold text-white" style={{ background: "#7C5CFC" }}>LIVE POLL</span>
            <span className="text-[12px] font-semibold tabular-nums text-[#8c94a4]">842 votes</span>
          </div>
          <p className="mb-3 text-[17px] font-bold text-[#24262d]">He ___ to school daily.</p>
          <div className="flex flex-col gap-2">
            {options.map((o) => {
              const isPick = picked === o.k;
              return (
                <button
                  key={o.k} type="button" onClick={() => setPicked(o.k)} aria-pressed={isPick}
                  className="relative min-h-[48px] overflow-hidden rounded-2xl border-2 text-left transition-all active:scale-[0.98]"
                  style={{ borderColor: isPick ? GREEN : "#ededf1", background: "#fff" }}
                >
                  {picked && (
                    <motion.span
                      className="absolute inset-y-0 left-0"
                      style={{ background: isPick ? "#e9fbf0" : "#F4F3EF" }}
                      initial={{ width: 0 }} animate={{ width: `${o.pct}%` }}
                      transition={{ duration: reduced ? 0 : 0.8, ease }}
                    />
                  )}
                  <span className="relative flex items-center gap-2.5 px-3.5 py-3">
                    <span className="flex size-7 items-center justify-center rounded-full text-[13px] font-bold text-white" style={{ background: isPick ? GREEN : "#c9ced8" }}>{o.k}</span>
                    <span className="flex-1 text-[15px] font-semibold text-[#24262d]">{o.t}</span>
                    {picked && <span className="text-[14px] font-bold tabular-nums" style={{ color: isPick ? GREEN_D : "#8c94a4" }}>{o.pct}%{isPick ? " ✓" : ""}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>
      </div>
    </Phone>
  );
}

function ScenePlayer({ reduced }: { reduced: boolean }) {
  const [quality, setQuality] = useState<"360p" | "1080p">("360p");
  const [progress, setProgress] = useState(72);
  const [flash, setFlash] = useState(0);
  const seek = () => { setProgress((p) => Math.max(8, p - 14)); setFlash((f) => f + 1); };
  return (
    <div className="flex flex-col items-center gap-4">
      <Phone>
        <div className="relative">
          <TeacherFrame blur={quality === "360p" ? 5 : 0}>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-10">
              <div className="mb-2 flex items-center gap-2">
                <span className="flex items-center gap-1 text-[10px] font-semibold text-white">
                  Live <span className="size-[5px] rounded-full" style={{ background: RED }} />
                </span>
                <div className="relative h-[4px] flex-1 rounded-full bg-white/30">
                  <motion.div className="h-full rounded-full" style={{ background: RED }} animate={{ width: `${progress}%` }} transition={{ duration: 0.5, ease }} />
                  <motion.span className="absolute top-1/2 size-3 -translate-y-1/2 rounded-full bg-white shadow" animate={{ left: `calc(${progress}% - 6px)` }} transition={{ duration: 0.5, ease }} />
                </div>
                <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold text-white">{quality}</span>
              </div>
            </div>
            <AnimatePresence>
              {flash > 0 && (
                <motion.div
                  key={flash}
                  className="absolute left-6 top-1/2 flex -translate-y-1/2 flex-col items-center rounded-full bg-black/55 px-4 py-3 text-white"
                  initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  onAnimationComplete={() => setTimeout(() => setFlash(0), 650)}
                >
                  <SeekBackward5Icon size={24} />
                  <span className="text-[11px] font-semibold">5 Sec</span>
                </motion.div>
              )}
            </AnimatePresence>
          </TeacherFrame>
          <div className="absolute right-3 top-10"><LiveBadges time="07:21" /></div>
        </div>
        <TabBar active="inbox" />
        <div className="relative flex h-[150px] flex-col gap-2 overflow-hidden px-4 pt-4">
          <DoodleBg />
          <div className="relative z-10 flex"><Bubble text="ekhon clear!" small /></div>
          <div className="relative z-10 flex justify-end"><Bubble text="rewind kaj kore ✓" mine small /></div>
        </div>
      </Phone>
      <div className="flex gap-2" onPointerDown={(e) => e.stopPropagation()}>
        <button type="button" onClick={seek} className="flex min-h-[44px] items-center gap-2 rounded-full bg-[#1A1A19] px-5 text-[14px] font-semibold text-white active:scale-95 transition-transform">
          <SeekBackward5Icon size={18} /> −5s
        </button>
        <button
          type="button" onClick={() => setQuality((q) => (q === "360p" ? "1080p" : "360p"))}
          className="flex min-h-[44px] items-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-[#24262d] shadow active:scale-95 transition-transform"
          aria-pressed={quality === "1080p"}
        >
          <SettingsGearIcon size={17} /> {quality === "360p" ? "1080p" : "360p"}
        </button>
      </div>
    </div>
  );
}

function ChaosSide() {
  return (
    <div className="absolute inset-0 bg-[#eae7f4]">
      <TeacherFrame blur={1} />
      <div className="absolute inset-x-3 top-[40%] flex flex-col gap-1.5">
        {CHAT.slice(0, 10).map((t, i) => (
          <div key={i} className="flex" style={{ transform: `rotate(${(i % 3 - 1) * 2.5}deg) translateX(${i % 2 ? 26 : 0}px)` }}>
            <Bubble text={t} small />
          </div>
        ))}
      </div>
      <span className="absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-bold text-white" style={{ background: RED }}>BEFORE</span>
    </div>
  );
}
function CalmSide() {
  return (
    <div className="absolute inset-0 bg-white">
      <TeacherFrame />
      <TabBar active="inbox" />
      <div className="relative h-full px-4 pt-3">
        <DoodleBg />
        <div className="relative z-10 flex flex-col gap-2">
          <div className="flex justify-end"><Bubble text={QUESTION} mine highlight small /></div>
          <div className="flex"><Bubble text="x = 4 ✓" small /></div>
        </div>
      </div>
      <span className="absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-bold text-white" style={{ background: GREEN_D }}>AFTER</span>
    </div>
  );
}
function SceneBeforeAfter({ reduced }: { reduced: boolean }) {
  const [pos, setPos] = useState(50);
  const ref = useRef<HTMLDivElement>(null);
  const drag = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setPos(Math.min(96, Math.max(4, ((clientX - r.left) / r.width) * 100)));
  };
  useEffect(() => {
    if (reduced) return;
    const seq = [50, 78, 22, 50];
    let i = 0;
    const id = setInterval(() => { i += 1; if (i < seq.length) setPos(seq[i]); else clearInterval(id); }, 750);
    return () => clearInterval(id);
  }, [reduced]);
  return (
    <div
      ref={ref}
      className="relative mx-auto h-[min(560px,68vh)] w-[min(340px,86vw)] touch-none select-none overflow-hidden rounded-[40px] border-[10px] border-[#141414] bg-white shadow-[0_32px_80px_rgba(26,26,25,0.28)]"
      onPointerDown={(e) => { e.stopPropagation(); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); drag(e.clientX); }}
      onPointerMove={(e) => { if (e.buttons) drag(e.clientX); }}
      role="slider" aria-label="Before after slider" aria-valuenow={Math.round(pos)} aria-valuemin={0} aria-valuemax={100} tabIndex={0}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") setPos((p) => Math.max(4, p - 6)); if (e.key === "ArrowRight") setPos((p) => Math.min(96, p + 6)); e.stopPropagation(); }}
    >
      <CalmSide />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <ChaosSide />
      </div>
      <div className="absolute inset-y-0 z-20 w-[3px] bg-white shadow-[0_0_16px_rgba(0,0,0,0.45)] transition-[left] duration-500" style={{ left: `${pos}%` }}>
        <span className="absolute left-1/2 top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[15px] font-bold text-[#24262d] shadow-xl">⇔</span>
      </div>
    </div>
  );
}

function SceneDots({ reduced }: { reduced: boolean }) {
  return (
    <div className="flex flex-col items-center gap-5 py-2">
      <motion.div
        className="text-[96px] font-bold leading-none tracking-tight sm:text-[128px]"
        style={{ fontFamily: "Archivo, sans-serif", color: INK }}
        initial={reduced ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 18 }}
      >
        78<span style={{ color: GREEN_D }}>%</span>
      </motion.div>
      <div className="grid grid-cols-10 gap-2 sm:gap-2.5" aria-hidden="true">
        {Array.from({ length: 100 }, (_, i) => (
          <motion.span
            key={i}
            className="size-3.5 rounded-full sm:size-4"
            style={{ background: i < 78 ? GREEN : "#D8D2C4" }}
            initial={reduced ? false : { scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: reduced ? 0 : 0.25 + i * 0.014, type: "spring", stiffness: 420, damping: 20 }}
          />
        ))}
      </div>
      <div className="flex gap-5 text-[13px] font-semibold">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: GREEN }} /> Calm · 78</span>
        <span className="flex items-center gap-1.5 text-[#8a8578]"><span className="size-2.5 rounded-full bg-[#D8D2C4]" /> Old · 22</span>
      </div>
    </div>
  );
}

function SceneEnd({ reduced }: { reduced: boolean }) {
  const rows = [
    { Icon: MessageMultiple01Icon, t: "Separate rooms" },
    { Icon: AiChat02Icon, t: "Ask instantly" },
    { Icon: Message01Icon, t: "Contain chat" },
    { Icon: ChartBarLineIcon, t: "Poll inline" },
    { Icon: PlayCircleIcon, t: "Control playback" },
  ];
  const pillIcon = (icon: typeof FigmaIcon) => (
    <HugeiconsIcon icon={icon} size={14} strokeWidth={2} className="text-[#707070]" />
  );
  return (
    <div className="flex w-[min(440px,92vw)] flex-col items-center gap-5 py-2">
      <div className="w-full overflow-hidden rounded-[28px] bg-white shadow-[0_18px_44px_rgba(26,26,25,0.12)]">
        {rows.map(({ Icon, t }, i) => (
          <motion.div
            key={t}
            className={`flex items-center gap-3.5 px-5 py-3.5 ${i > 0 ? "border-t border-[#F0EDE4]" : ""}`}
            initial={reduced ? false : { opacity: 0, x: -22 }} animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 + i * 0.14, duration: 0.45, ease }}
          >
            <span className="flex size-10 items-center justify-center rounded-xl" style={{ background: "#e9fbf0", color: GREEN_D }}>
              <HugeiconsIcon icon={Icon} size={20} strokeWidth={2} />
            </span>
            <span className="flex-1 text-[16px] font-bold text-[#24262d]">{t}</span>
            <span className="text-[13px] font-bold" style={{ color: GREEN_D }}>0{i + 1}</span>
          </motion.div>
        ))}
      </div>
      <motion.a
        href="/10ms"
        onPointerDown={(e) => e.stopPropagation()}
        className="flex min-h-[48px] items-center gap-2 rounded-full px-6 text-[15px] font-bold text-white shadow-lg active:scale-95 transition-transform"
        style={{ background: INK }}
        initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.0 }}
      >
        <HugeiconsIcon icon={SparklesIcon} size={17} strokeWidth={2} />
        Secret: try the prototype
      </motion.a>
      <div className="flex flex-wrap justify-center gap-2" onPointerDown={(e) => e.stopPropagation()}>
        <Pill label="View Design File" shortLabel="Design File" icon={pillIcon(FigmaIcon)} href={FIGMA_URL} />
        <Pill label="View Prototype" shortLabel="Prototype" icon={pillIcon(PlayIcon)} href="/10ms" newTab={false} />
      </div>
    </div>
  );
}

const SCENE_COMPONENTS = [
  SceneCover, SceneJoin, SceneFlood, SceneFreeze, SceneRooms, SceneAskAi,
  SceneDiscussion, ScenePoll, ScenePlayer, SceneBeforeAfter, SceneDots, SceneEnd,
];

/* ---------- deck ---------- */

export default function TenMinuteSchoolInteractive() {
  const reduced = useReducedMotion() ?? false;
  const [scene, setScene] = useState(() => {
    const n = Number(new URLSearchParams(window.location.search).get("scene"));
    return Number.isFinite(n) && n >= 1 && n <= SCENES.length ? n - 1 : 0;
  });
  const touchX = useRef<number | null>(null);
  const total = SCENES.length;
  const meta = SCENES[scene];
  const Scene = SCENE_COMPONENTS[scene];

  const go = useCallback((dir: 1 | -1) => {
    setScene((s) => Math.min(total - 1, Math.max(0, s + dir)));
  }, [total]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{ background: CREAM, color: INK, fontFamily: "'DM Sans', sans-serif" }}
      onPointerDown={(e) => { touchX.current = e.clientX; }}
      onPointerUp={(e) => {
        if (touchX.current === null) return;
        const dx = e.clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 56) go(dx < 0 ? 1 : -1);
      }}
    >
      {/* header */}
      <header className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-8">
        <a href="/case-story/10-minute-school" className="text-[22px] font-bold leading-none" aria-label="Back to case study">
          2x<span style={{ color: ORANGE }}>.</span>
        </a>
        <div className="flex items-center gap-2" aria-label={`Focus ${meta.focus} percent`}>
          <HugeiconsIcon icon={EyeIcon} size={17} strokeWidth={2} className="text-[#6B6962]" />
          <div className="h-2 w-24 overflow-hidden rounded-full bg-[#E3DED0] sm:w-36">
            <motion.div
              className="h-full rounded-full"
              style={{ background: meta.focus < 35 ? RED : meta.focus < 75 ? ORANGE : GREEN }}
              animate={{ width: `${meta.focus}%` }}
              transition={{ duration: reduced ? 0 : 0.8, ease }}
            />
          </div>
          <span className="text-[12px] font-bold tabular-nums text-[#6B6962]">{meta.focus}%</span>
        </div>
        <span className="text-[13px] font-bold tabular-nums text-[#6B6962]">{scene + 1} / {total}</span>
      </header>

      {/* stage */}
      <main className="grid flex-1 grid-rows-[auto_1fr] items-center gap-2 overflow-y-auto px-4 pb-2 sm:px-8 lg:grid-cols-[minmax(300px,460px)_1fr] lg:grid-rows-1 lg:gap-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={`text-${scene}`}
            className="mx-auto w-full max-w-[560px] pt-3 text-center lg:pt-0 lg:text-left"
            initial={reduced ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? {} : { opacity: 0, y: -12 }}
            transition={{ duration: 0.4, ease }}
          >
            <span
              className="inline-block rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em]"
              style={{ background: "#fff", color: GREEN_D, boxShadow: "0 4px 14px rgba(26,26,25,0.08)" }}
            >
              {meta.tag}
            </span>
            <h1
              className="mt-3 text-[38px] font-bold leading-[1.04] tracking-tight sm:text-[54px] lg:text-[64px]"
              style={{ fontFamily: "Archivo, sans-serif" }}
            >
              {meta.headline}
            </h1>
            <p className="mt-2.5 text-[16px] font-medium text-[#6B6962] sm:text-[19px]">{meta.caption}</p>
            {scene === 0 && (
              <p className="mt-4 hidden items-center gap-2 text-[13px] font-semibold text-[#9a9587] lg:flex">
                <kbd className="rounded-md bg-white px-2 py-0.5 shadow">←</kbd>
                <kbd className="rounded-md bg-white px-2 py-0.5 shadow">→</kbd>
                to play the story
              </p>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="relative flex items-center justify-center py-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={scene}
              initial={reduced ? false : { opacity: 0, x: 44 }} animate={{ opacity: 1, x: 0 }} exit={reduced ? {} : { opacity: 0, x: -36 }}
              transition={{ duration: 0.45, ease }}
            >
              <Scene reduced={reduced} />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* controls */}
      <footer className="px-4 pb-5 sm:px-8">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button" onClick={() => go(-1)} disabled={scene === 0} aria-label="Previous scene"
            className="flex size-12 items-center justify-center rounded-full bg-white shadow transition-all enabled:active:scale-90 disabled:opacity-35"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={21} strokeWidth={2.2} />
          </button>
          <div className="flex gap-1.5" aria-hidden="true">
            {SCENES.map((_, i) => (
              <span
                key={i}
                className="h-2 rounded-full transition-all duration-500"
                style={{ width: i === scene ? 22 : 8, background: i === scene ? INK : "#D8D2C4" }}
              />
            ))}
          </div>
          <button
            type="button" onClick={() => go(1)} disabled={scene === total - 1} aria-label="Next scene"
            className="flex size-12 items-center justify-center rounded-full text-white shadow transition-all enabled:active:scale-90 disabled:opacity-35"
            style={{ background: INK }}
          >
            <HugeiconsIcon icon={ArrowRight01Icon} size={21} strokeWidth={2.2} />
          </button>
        </div>
        <div className="h-[5px] overflow-hidden rounded-full bg-[#E3DED0]" role="progressbar" aria-valuenow={scene + 1} aria-valuemin={1} aria-valuemax={total}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: GREEN }}
            animate={{ width: `${((scene + 1) / total) * 100}%` }}
            transition={{ duration: reduced ? 0 : 0.55, ease }}
          />
        </div>
      </footer>
    </div>
  );
}
