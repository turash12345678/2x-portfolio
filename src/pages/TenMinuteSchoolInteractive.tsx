import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import TenMsClassroomApp from "../components/TenMs/TenMsClassroomApp";
import type { ChatMessage, TenMsScreenId } from "../components/TenMs/types";
import AVATARS from "../assets/avatar.b64.json";

/* Interactive story — Growth.Design-format beat deck.
   Every phone is the ACTUAL TenMsClassroomApp prototype component at native
   393x852, scaled. Zero redrawn product UI, zero pasted recordings.
   Narrator = SHORIF avatar expressions (src/assets/avatar.b64.json). */

const FIGMA_URL =
  "https://www.figma.com/design/kBvZLppUwO1tbdklBQXikp/10-MS-UI-Design?node-id=191-2518&t=Lq1h454oMBtkQiGJ-1";

type Mood = "happy" | "confused" | "frustrated" | "thinking" | "relieved" | "proud" | "worried";

const FLOOD: ChatMessage[] = [
  { id: "f1", sender: "teacher", text: "sir??" },
  { id: "f2", sender: "teacher", text: "bujhi nai" },
  { id: "f3", sender: "teacher", text: "answer pls" },
  { id: "you", sender: "you", text: "Sir, why does Ram go — not goes?" },
  { id: "f4", sender: "teacher", text: "same" },
  { id: "f5", sender: "teacher", text: "page number?" },
  { id: "f6", sender: "teacher", text: "audio nai" },
  { id: "f7", sender: "teacher", text: "repeat pls" },
  { id: "f8", sender: "teacher", text: "next slide" },
  { id: "f9", sender: "teacher", text: "exam e ashbe?" },
  { id: "f10", sender: "teacher", text: "sir sir sir" },
  { id: "f11", sender: "teacher", text: "ami pari na" },
  { id: "f12", sender: "teacher", text: "voice clear na" },
  { id: "f13", sender: "teacher", text: "homework?" },
  { id: "f14", sender: "teacher", text: "aro ekbar" },
  { id: "f15", sender: "teacher", text: "time koto?" },
  { id: "f16", sender: "teacher", text: "slide dao" },
  { id: "f17", sender: "teacher", text: "🔥🔥" },
];

const ASK_AI: ChatMessage[] = [
  { id: "a1", sender: "you", text: "Sir, why does Ram go — not goes?" },
  {
    id: "a2",
    sender: "teacher",
    isAi: true,
    text: "Rule-01: 3rd Person Singular (he/she/Ram) হলে verb-এর শেষে s/es যোগ হয় — Ram goes to school.",
  },
];

const TEACHER: ChatMessage[] = [
  { id: "t1", sender: "you", text: "Sir, ei line ta abar bujhben?" },
  {
    id: "t2",
    sender: "teacher",
    text: "Acha, line ta abar bujhai. Ram singular bole go-er shathe es jog hoise. Ebar bujhso?",
  },
];

const CALM: ChatMessage[] = [
  { id: "c1", sender: "teacher", text: "Ram goes — bujhlam!" },
  { id: "c2", sender: "teacher", text: "same, clear ekhon" },
  { id: "c3", sender: "you", text: "notes ta keu share korba?" },
  { id: "c4", sender: "teacher", text: "ami dicchi, wait" },
];

interface Insight {
  tag: string;
  color: string;
  title: string;
  body: string;
  foot: string;
}

interface Beat {
  focus: number;
  delta: string | null;
  goal: number;
  mood: Mood;
  bubble?: React.ReactNode;
  screen?: TenMsScreenId;
  inbox?: ChatMessage[];
  discussion?: ChatMessage[];
  sticky?: string;
  stickyTop?: string;
  pin?: string;
  landscape?: boolean;
  insight?: Insight;
  layout: "cover" | "story" | "insight" | "duo" | "cheat" | "secret" | "cta";
  duoLabels?: [string, string];
}

const PSYCH = "#fb64b6";
const PSYCH_TEXT = "#e30076";
const DATA = "#3080ff";
const ETHIC = "#64748b";

const BEATS: Beat[] = [
  { layout: "cover", focus: 85, delta: null, goal: 1, mood: "happy", screen: "discussion", discussion: FLOOD.slice(0, 4) },
  {
    layout: "story", focus: 70, delta: "−15", goal: 1, mood: "worried", screen: "loading",
    bubble: <>7pm. Weak 3G. The class is <b>still loading…</b></>, sticky: "weak 3G 😭", stickyTop: "20%",
  },
  {
    layout: "story", focus: 75, delta: "+5", goal: 2, mood: "happy", screen: "discussion", discussion: FLOOD.slice(0, 4),
    bubble: <>I'm in! I have <b>one question.</b></>,
  },
  {
    layout: "story", focus: 50, delta: "−25", goal: 2, mood: "confused", screen: "discussion", discussion: FLOOD.slice(0, 11),
    bubble: <>Wait… <b>everyone</b> is typing at once?!</>, sticky: "1,000 typists!", pin: "1",
  },
  {
    layout: "story", focus: 20, delta: "−30", goal: 2, mood: "frustrated", screen: "discussion", discussion: FLOOD,
    bubble: <>Gone. Buried under <b>300 messages</b> in ten seconds.</>, sticky: "my question?!", pin: "2",
  },
  {
    layout: "insight", focus: 20, delta: null, goal: 2, mood: "frustrated", screen: "discussion", discussion: FLOOD,
    bubble: <>My brain just… <b>dropped the lesson.</b></>,
    insight: {
      tag: "#PSYCHOLOGY INSIGHT", color: PSYCH, title: "Cognitive Load",
      body: "Watching the teacher, reading chat, copying notes — three jobs, one working memory. When the feed floods, the brain drops the lesson first.",
      foot: "¹ Working memory holds ~4 chunks at once — Cowan, 2001.",
    },
  },
  {
    layout: "story", focus: 15, delta: "−5", goal: 2, mood: "confused", screen: "discussion", discussion: FLOOD,
    bubble: <>Teacher, classmates, quiz — <b>all in one feed?</b></>, sticky: "3 jobs, 1 feed", pin: "3",
  },
  {
    layout: "insight", focus: 15, delta: null, goal: 2, mood: "thinking", screen: "discussion", discussion: FLOOD.slice(0, 11),
    bubble: <>Every message asks: <b>read me?</b></>,
    insight: {
      tag: "#PSYCHOLOGY INSIGHT", color: PSYCH, title: "Hick's Law",
      body: "More choices, slower decisions. One mixed feed forces a tiny decision on every single message — hundreds of times per class.",
      foot: "¹ Decision time grows with the number of options — Hick, 1952.",
    },
  },
  {
    layout: "story", focus: 10, delta: "−5", goal: 2, mood: "worried", screen: "leave-alert",
    bubble: <>I freeze. My thumb hovers over <b>Leave.</b></>, sticky: "don't leave!", stickyTop: "10%",
  },
  {
    layout: "insight", focus: 10, delta: null, goal: 2, mood: "worried", screen: "leave-alert",
    bubble: <>Leaving feels easier than <b>staying lost.</b></>,
    insight: {
      tag: "#PSYCHOLOGY INSIGHT", color: PSYCH, title: "Loss Aversion",
      body: "Feeling lost hurts more than the class helps. When confusion piles up, quitting becomes the brain's cheapest escape.",
      foot: "¹ Losses loom larger than gains — Kahneman & Tversky, 1979.",
    },
  },
  {
    layout: "story", focus: 30, delta: "+20", goal: 3, mood: "thinking", screen: "teacher-inbox",
    bubble: <>So I stopped guessing. <b>I audited everything.</b></>, sticky: "19 sheets!", pin: "4",
  },
  {
    layout: "insight", focus: 35, delta: "+5", goal: 3, mood: "thinking", screen: "teacher-inbox",
    bubble: <>Students don't hire a chat. They hire <b>an answer.</b></>,
    insight: {
      tag: "#DATA INSIGHT", color: DATA, title: "Jobs To Be Done",
      body: "My audit found 5 failure modes. Underneath all of them: one job — get my doubt answered without losing the class.",
      foot: "¹ 19 audit sheets, 5 failure modes — counted by me, in class.",
    },
  },
  {
    layout: "story", focus: 55, delta: "+20", goal: 4, mood: "relieved", screen: "teacher-inbox",
    bubble: <>Three rooms. <b>One job each.</b></>, sticky: "3 tabs!", pin: "5",
  },
  {
    layout: "insight", focus: 60, delta: "+5", goal: 4, mood: "proud", screen: "teacher-inbox",
    bubble: <>Show less. <b>Reveal on tap.</b></>,
    insight: {
      tag: "#PSYCHOLOGY INSIGHT", color: PSYCH, title: "Progressive Disclosure",
      body: "Teacher Inbox, Discussion, Quiz — each tab shows only its own job. The flood can't reach the lesson anymore.",
      foot: "¹ Hide complexity until it's needed — Nielsen, 2006.",
    },
  },
  {
    layout: "story", focus: 70, delta: "+10", goal: 4, mood: "happy", screen: "teacher-inbox", inbox: ASK_AI,
    bubble: <>Stuck mid-class? <b>Ask AI first.</b></>, sticky: "instant answer",
  },
  {
    layout: "story", focus: 75, delta: "+5", goal: 4, mood: "relieved", screen: "teacher-inbox", inbox: TEACHER,
    bubble: <>Real doubt? The <b>teacher</b> sees it. Privately.</>, sticky: "no flood here",
  },
  {
    layout: "story", focus: 80, delta: "+5", goal: 4, mood: "happy", screen: "discussion", discussion: CALM,
    bubble: <>Classmates talk here. <b>Only here.</b></>, sticky: "one calm view",
  },
  {
    layout: "story", focus: 85, delta: "+5", goal: 4, mood: "proud", screen: "quiz-popup",
    bubble: <>Polls pop up. <b>One tap.</b> Done.</>, sticky: "live poll!",
  },
  {
    layout: "story", focus: 88, delta: "+3", goal: 4, mood: "relieved", screen: "fullscreen-controls",
    bubble: <>Missed a line? <b>Seek back 5 seconds.</b></>, sticky: "360p on 3G", landscape: true,
  },
  {
    layout: "duo", focus: 92, delta: "+4", goal: 5, mood: "proud", duoLabels: ["Layout A", "Layout B"],
    bubble: <><b>78% chose</b> the calmer layout.</>,
  },
  {
    layout: "insight", focus: 92, delta: null, goal: 5, mood: "thinking", screen: "teacher-inbox", inbox: ASK_AI,
    bubble: <>No fake urgency. <b>No dark patterns.</b></>,
    insight: {
      tag: "#ETHICAL DESIGN", color: ETHIC, title: "Calm Is the Feature",
      body: "I could have gamified attention. Instead I removed noise. Students stay because the class finally makes sense — not because a streak guilts them.",
      foot: "¹ Preference, not retention: 78% picked Layout B in A/B testing.",
    },
  },
  {
    layout: "duo", focus: 95, delta: "+3", goal: 5, mood: "proud", duoLabels: ["Before", "After"],
    bubble: <>Same class. <b>Calmer brain.</b></>,
  },
  { layout: "cheat", focus: 97, delta: "+2", goal: 5, mood: "proud", bubble: <>Steal my <b>cheat sheet.</b></> },
  {
    layout: "secret", focus: 99, delta: "+2", goal: 5, mood: "happy", screen: "teacher-inbox", inbox: ASK_AI,
    bubble: <>Psst — the <b>real prototype</b> is live.</>, sticky: "secret slide 🎁",
  },
  { layout: "cta", focus: 100, delta: "+1", goal: 5, mood: "proud" },
];

const GOALS = ["JOIN", "SURVIVE", "AUDIT", "REDESIGN", "PROVE"];

/* Avatar expressions ship as base64 WebP (repo pushes are UTF-8 only). */
function Avatar({ mood, height }: { mood: Mood; height: number }) {
  return (
    <motion.img
      key={mood}
      src={`data:image/webp;base64,${(AVATARS as Record<string, string>)[mood]}`}
      alt=""
      initial={{ opacity: 1, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 220, damping: 20 }}
      style={{ height, width: "auto", filter: "drop-shadow(0 22px 28px rgba(0,0,0,.5))" }}
      draggable={false}
    />
  );
}

function Phone({
  screen, inbox, discussion, scale, sticky, stickyTop, pin, mobile, instanceId, landscape,
}: {
  screen: TenMsScreenId;
  inbox?: ChatMessage[];
  discussion?: ChatMessage[];
  scale: number;
  sticky?: string;
  stickyTop?: string;
  pin?: string;
  landscape?: boolean;
  mobile: boolean;
  instanceId: string;
}) {
  const [, setScreen] = useState<TenMsScreenId>(screen);
  const W = landscape ? 852 : 393;
  const H = landscape ? 393 : 852;
  return (
    <div className="relative shrink-0" style={{ width: W * scale, height: H * scale }}>
      <div
        className="absolute top-0 left-0 origin-top-left overflow-hidden bg-white"
        style={{
          width: W, height: H, transform: `scale(${scale})`, borderRadius: landscape ? 40 : 54,
          boxShadow: "0 50px 110px rgba(0,0,0,.65), 0 0 0 10px #1b1b1f, 0 0 0 12px rgba(255,255,255,.14)",
        }}
      >
        <TenMsClassroomApp
          screen={screen}
          onScreenChange={setScreen}
          isFramedDesktop
          staticPreview
          instanceId={instanceId}
          initialInboxMessages={inbox}
          initialDiscussionMessages={discussion}
        />
      </div>
      {sticky && (
        <motion.div
          initial={{ opacity: 0, rotate: 4, y: -14, scale: 0.8 }}
          animate={{ opacity: 1, rotate: -4, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 17, delay: 0.15 }}
          className="absolute z-40 px-4 py-2 text-[#241a12] whitespace-nowrap"
          style={{
            top: stickyTop ?? "30%", right: mobile ? -8 : -36, background: "#f6bf1d",
            fontFamily: "Caveat, cursive", fontSize: mobile ? 25 : 34, fontWeight: 700, lineHeight: 1,
            boxShadow: "0 10px 24px rgba(0,0,0,.4)",
          }}
        >
          {sticky}
        </motion.div>
      )}
      {pin && (
        <>
          <motion.div
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 14, delay: 0.25 }}
            className="absolute z-40 flex items-center justify-center rounded-full font-extrabold text-[#241a12]"
            style={{
              top: "46%", left: mobile ? -10 : -20, width: mobile ? 36 : 44, height: mobile ? 36 : 44,
              background: "#f6bf1d", fontSize: mobile ? 16 : 20,
              boxShadow: "0 8px 20px rgba(0,0,0,.45)", border: "3px solid #14100b",
            }}
          >
            {pin}
          </motion.div>
          <div
            className="absolute z-40 pointer-events-none"
            style={{ top: "44.5%", left: mobile ? 30 : 34, fontSize: mobile ? 30 : 40, transform: "rotate(12deg)", filter: "drop-shadow(0 6px 10px rgba(0,0,0,.4))" }}
          >
            👉
          </div>
        </>
      )}
    </div>
  );
}

export default function TenMinuteSchoolInteractive() {
  const initial = Math.min(
    BEATS.length - 1,
    Math.max(0, Number(new URLSearchParams(location.search).get("beat") ?? 0) || 0)
  );
  const [beat, setBeat] = useState(initial);
  const [vw, setVw] = useState(innerWidth);
  const [vh, setVh] = useState(innerHeight);
  useEffect(() => {
    const f = () => { setVw(innerWidth); setVh(innerHeight); };
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);
  const next = useCallback(() => setBeat((b) => Math.min(BEATS.length - 1, b + 1)), []);
  const prev = useCallback(() => setBeat((b) => Math.max(0, b - 1)), []);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") prev();
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, [next, prev]);

  const b = BEATS[beat];
  const mobile = vw < 820;
  const phoneScale = mobile
    ? b.layout === "insight" ? 0.40 : b.layout === "duo" ? 0.40 : Math.min(0.56, (vh - 330) / 852)
    : b.layout === "insight" ? Math.min(0.78, (vh - 130) / 852)
    : b.layout === "duo" ? Math.min(0.72, (vh - 170) / 852)
    : Math.min(0.90, (vh - 110) / 852);

  const bubbleCol = (
    <div className={`flex flex-col ${mobile ? "items-center px-5" : "items-start shrink-0"}`} style={mobile ? undefined : { width: b.layout === "insight" ? 360 : 460 }}>
      <AnimatePresence mode="wait">
        <motion.div
          key={beat}
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ type: "spring", stiffness: 210, damping: 22 }}
          className="relative bg-white text-[#1c1917]"
          style={{
            borderRadius: 28, padding: mobile ? "16px 22px" : "28px 34px",
            fontSize: mobile ? 20 : 28, lineHeight: 1.35,
            boxShadow: "0 30px 70px rgba(0,0,0,.5)", maxWidth: mobile ? 350 : b.layout === "insight" ? 360 : 460,
          }}
        >
          {b.bubble}
          <div className="absolute bg-white" style={{ width: 26, height: 26, bottom: -11, left: mobile ? 54 : 74, transform: "rotate(45deg)", borderRadius: 4 }} />
        </motion.div>
      </AnimatePresence>
      <div className={mobile ? "mt-3 self-start ml-8" : "mt-8 ml-8"}>
        <Avatar mood={b.mood} height={mobile ? 92 : 196} />
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 overflow-hidden text-white select-none"
      style={{
        fontFamily: "Inter, sans-serif",
        background:
          "radial-gradient(1100px 720px at 72% 38%, rgba(0,187,127,.42), transparent 62%), radial-gradient(900px 700px at 12% 85%, rgba(48,128,255,.30), transparent 60%), radial-gradient(700px 500px at 45% 0%, rgba(246,191,29,.14), transparent 60%), #14100b",
      }}
      onTouchStart={(e) => ((e.currentTarget as any)._tx = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - ((e.currentTarget as any)._tx ?? 0);
        if (dx < -50) next();
        if (dx > 50) prev();
      }}
    >
      <img src="/10ms/teacher-video.png" alt="" className="absolute inset-0 w-full h-full object-cover opacity-[.06] blur-[6px] pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(180deg, rgba(20,16,11,.25), rgba(20,16,11,.72))" }} />

      {!mobile && beat > 0 && (
        <div className="absolute left-9 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-3">
          <div className="text-[11px] font-bold tracking-[.28em] text-white/70" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}>FOCUS LEVEL</div>
          <div className="relative w-[14px] h-[340px] rounded-full bg-white/15">
            <motion.div
              className="absolute bottom-0 left-0 w-full rounded-full"
              animate={{ height: `${b.focus}%`, backgroundColor: b.focus > 60 ? "#00d294" : b.focus > 30 ? "#fcbb00" : "#ff6568" }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            />
            <AnimatePresence>
              {b.delta && (
                <motion.div
                  key={beat} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: -16 }} exit={{ opacity: 0 }}
                  className="absolute left-6 font-extrabold text-xl whitespace-nowrap"
                  style={{ bottom: `${b.focus}%`, color: b.delta.startsWith("+") ? "#00d294" : "#ff6568" }}
                >
                  {b.delta}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="font-extrabold text-lg tabular-nums">{b.focus}%</div>
        </div>
      )}

      <main className={`relative z-10 h-full flex ${mobile ? "flex-col items-center pt-7 gap-2" : "items-center justify-center gap-12 px-32"}`}>
        {b.layout === "cover" && (
          <>
            <motion.div
              initial={{ opacity: 0, y: 40, rotate: -5 }} animate={{ opacity: 1, y: 0, rotate: -2 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className={mobile ? "order-2 mt-2" : ""}
            >
              <Phone screen="discussion" discussion={b.discussion} scale={mobile ? phoneScale * 0.9 : phoneScale * 0.94} mobile={mobile} instanceId="story-cover" />
            </motion.div>
            <div className={`max-w-[640px] ${mobile ? "order-1 text-center px-6" : ""}`}>
              <div className="flex items-center gap-3 mb-5" style={{ justifyContent: mobile ? "center" : "flex-start" }}>
                <span className="px-3.5 py-1.5 rounded-full bg-white text-[#14100b] text-[12px] font-extrabold tracking-[.14em]">10 MINUTE SCHOOL</span>
                <span className="text-white/70 font-semibold">Case study · 4 min</span>
              </div>
              <h1 className="font-bold" style={{ fontFamily: "Archivo, Inter, sans-serif", fontSize: mobile ? 40 : 76, lineHeight: 0.98, letterSpacing: "-0.03em" }}>
                The Live Class That Drowned in Its Own Chat
              </h1>
              <p className="mt-5 text-white/85" style={{ fontSize: mobile ? 17 : 22 }}>
                1,000 students. One feed. <b className="text-white">5 psychology fixes.</b>
              </p>
              {!mobile && (
                <div className="mt-8 flex items-end gap-5">
                  <Avatar mood="happy" height={168} />
                  <div className="px-5 py-4 text-[#241a12]" style={{ background: "#f6bf1d", transform: "rotate(-3deg)", boxShadow: "0 16px 34px rgba(0,0,0,.45)" }}>
                    <div style={{ fontFamily: "Caveat, cursive", fontSize: 32, fontWeight: 700, lineHeight: 1.05 }}>Use your keyboard arrows</div>
                    <div className="flex gap-2 mt-2">
                      {["←", "→"].map((k) => (
                        <span key={k} className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#241a12] text-white text-lg font-bold shadow-[0_4px_0_rgba(0,0,0,.55)]">{k}</span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {(b.layout === "story" || b.layout === "secret") && (
          <>
            {bubbleCol}
            <motion.div key={`phone-${beat}`} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col items-center gap-4">
              <Phone screen={b.screen!} inbox={b.inbox} discussion={b.discussion} scale={b.landscape ? (mobile ? 0.42 : 0.82) : phoneScale} sticky={b.sticky} stickyTop={b.stickyTop} pin={b.pin} mobile={mobile} instanceId={`story-${beat}`} landscape={b.landscape} />
              {b.layout === "secret" && (
                <a href="/10ms" className="px-6 py-3 rounded-full bg-[#f6bf1d] text-[#241a12] font-extrabold text-[15px] shadow-[0_14px_34px_rgba(0,0,0,.45)] hover:scale-[1.03] transition-transform">
                  Open the live prototype →
                </a>
              )}
            </motion.div>
          </>
        )}

        {b.layout === "insight" && b.insight && (
          <>
            {bubbleCol}
            <motion.div key={`phone-${beat}`} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}>
              <Phone screen={b.screen!} inbox={b.inbox} discussion={b.discussion} scale={phoneScale} mobile={mobile} instanceId={`story-${beat}`} />
            </motion.div>
            <motion.aside
              key={`card-${beat}`}
              initial={{ opacity: 0, x: 70, rotate: 1.5 }}
              animate={{ opacity: 1, x: 0, rotate: 0 }}
              transition={{ type: "spring", stiffness: 170, damping: 21 }}
              className={`bg-white text-[#1c1917] ${mobile ? "absolute left-4 right-4 bottom-24 z-30" : "w-[430px] shrink-0"}`}
              style={{ borderRadius: 24, borderLeft: `7px solid ${b.insight.color}`, padding: mobile ? "18px 20px" : "32px 36px", boxShadow: "0 36px 90px rgba(0,0,0,.55)" }}
            >
              <div className="flex items-center gap-2 font-extrabold tracking-[.18em]" style={{ fontSize: 13, color: b.insight.color === PSYCH ? PSYCH_TEXT : b.insight.color }}>
                <span aria-hidden>{b.insight.color === ETHIC ? "⚖️" : b.insight.color === DATA ? "📊" : "🧠"}</span> {b.insight.tag}
              </div>
              <h2 className="mt-3 font-bold" style={{ fontFamily: "Archivo, Inter, sans-serif", fontSize: mobile ? 25 : 36, letterSpacing: "-0.02em" }}>{b.insight.title}</h2>
              <p className="mt-3 text-[#44403c]" style={{ fontSize: mobile ? 15 : 19.5, lineHeight: 1.55 }}>{b.insight.body}</p>
              <p className="mt-5 pt-4 border-t border-stone-200 text-stone-500" style={{ fontSize: 14.5, lineHeight: 1.5 }}>{b.insight.foot}</p>
            </motion.aside>
          </>
        )}

        {b.layout === "duo" && (
          <>
            {bubbleCol}
            <div className="flex items-start" style={{ gap: mobile ? 18 : 44 }}>
              {[
                { label: b.duoLabels![0], screen: "discussion" as TenMsScreenId, discussion: FLOOD, inbox: undefined, dim: true },
                { label: b.duoLabels![1], screen: "teacher-inbox" as TenMsScreenId, discussion: undefined, inbox: ASK_AI, dim: false },
              ].map((p, i) => (
                <motion.div
                  key={p.label}
                  initial={{ opacity: 0, y: 40, rotate: i === 0 ? -2 : 2 }}
                  animate={{ opacity: 1, y: 0, rotate: i === 0 ? -1.5 : 1.5 }}
                  transition={{ duration: 0.6, delay: i * 0.15, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col items-center gap-3"
                  style={{ opacity: p.dim ? 0.75 : 1 }}
                >
                  <Phone screen={p.screen} discussion={p.discussion} inbox={p.inbox} scale={phoneScale} mobile={mobile} instanceId={`story-${beat}-${i}`} />
                  <span
                    className="px-4 py-1.5 rounded-full font-extrabold text-[13px] tracking-wide"
                    style={p.dim ? { background: "rgba(255,255,255,.14)", color: "#fff" } : { background: "#00bb7f", color: "#fff" }}
                  >
                    {p.label}{!p.dim && beat === 19 ? " · 78%" : ""}
                  </span>
                </motion.div>
              ))}
            </div>
          </>
        )}

        {b.layout === "cheat" && (
          <>
            {bubbleCol}
            <motion.div
              initial={{ opacity: 1, y: 24, rotate: 1 }}
              animate={{ opacity: 1, y: 0, rotate: -1 }}
              transition={{ type: "spring", stiffness: 160, damping: 20 }}
              className="bg-white text-[#1c1917]"
              style={{ borderRadius: 24, padding: mobile ? "22px 24px" : "36px 42px", width: mobile ? 340 : 520, boxShadow: "0 36px 90px rgba(0,0,0,.55)" }}
            >
              <div className="font-extrabold tracking-[.18em] text-[#e30076]" style={{ fontSize: 13 }}>📌 CHEAT SHEET</div>
              <h2 className="mt-2 font-bold" style={{ fontFamily: "Archivo, Inter, sans-serif", fontSize: mobile ? 26 : 34, letterSpacing: "-0.02em" }}>5 fixes, one calm class</h2>
              <ul className="mt-5 space-y-3.5" style={{ fontSize: mobile ? 16 : 19, lineHeight: 1.45 }}>
                {[
                  ["Cognitive Load", "one job per screen"],
                  ["Hick's Law", "fewer choices, faster taps"],
                  ["Loss Aversion", "never make leaving easier"],
                  ["Progressive Disclosure", "reveal on tap"],
                  ["Jobs To Be Done", "design for the answer"],
                ].map(([t, d], i) => (
                  <li key={t} className="flex items-baseline gap-3">
                    <span className="flex items-center justify-center rounded-full bg-[#f6bf1d] text-[#241a12] font-extrabold shrink-0" style={{ width: 26, height: 26, fontSize: 14 }}>{i + 1}</span>
                    <span><b>{t}</b> — {d}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </>
        )}

        {b.layout === "cta" && (
          <div className="flex flex-col items-center text-center px-6">
            <Avatar mood="proud" height={mobile ? 150 : 210} />
            <h2 className="mt-4 font-bold" style={{ fontFamily: "Archivo, Inter, sans-serif", fontSize: mobile ? 38 : 64, lineHeight: 1, letterSpacing: "-0.03em" }}>
              You survived the flood. 🎉
            </h2>
            <p className="mt-4 text-white/85 max-w-[560px]" style={{ fontSize: mobile ? 16 : 20, lineHeight: 1.5 }}>
              I turned a 1,000-student chat flood into focus — and <b className="text-white">78% chose the calmer live classroom.</b>
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <a href={FIGMA_URL} target="_blank" rel="noreferrer" className="px-7 py-3.5 rounded-full bg-white text-[#14100b] font-extrabold text-[15px] shadow-[0_14px_34px_rgba(0,0,0,.45)] hover:scale-[1.03] transition-transform">
                View Design File
              </a>
              <a href="/10ms" className="px-7 py-3.5 rounded-full bg-[#00bb7f] text-white font-extrabold text-[15px] shadow-[0_14px_34px_rgba(0,0,0,.45)] hover:scale-[1.03] transition-transform">
                View Prototype
              </a>
            </div>
          </div>
        )}
      </main>

      <div className="absolute left-8 bottom-9 z-20" style={mobile ? { transform: "scale(.68)", transformOrigin: "bottom left", left: 14, bottom: 16 } : undefined}>
        <div className="text-[11px] font-bold tracking-[.24em] text-white/65 mb-2.5">GOAL {b.goal} OF 5 · {GOALS[b.goal - 1]}</div>
        <div className="flex items-center">
          {GOALS.map((g, i) => (
            <React.Fragment key={g}>
              {i > 0 && <div className="w-7 border-t-2 border-dotted border-white/35" />}
              <div
                className="flex items-center justify-center rounded-full font-bold"
                style={{
                  width: 42, height: 42, fontSize: 15,
                  background: i + 1 < b.goal ? "#00bb7f" : i + 1 === b.goal ? "#fff" : "rgba(255,255,255,.10)",
                  color: i + 1 === b.goal ? "#14100b" : "#fff",
                  border: "2px solid rgba(255,255,255,.25)",
                }}
              >
                {i === 4 ? "🎁" : i + 1 < b.goal ? "✓" : i + 1}
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="absolute right-8 bottom-9 z-20 flex items-center gap-4" style={mobile ? { transform: "scale(.78)", transformOrigin: "bottom right", right: 12, bottom: 14 } : undefined}>
        <span className="font-bold text-white/75 tabular-nums">{beat + 1} / {BEATS.length}</span>
        <button onClick={prev} disabled={beat === 0} aria-label="Previous" className="flex items-center justify-center rounded-full bg-white/10 border border-white/25 text-2xl disabled:opacity-35 cursor-pointer" style={{ width: 54, height: 54 }}>‹</button>
        <button onClick={next} disabled={beat === BEATS.length - 1} aria-label="Next" className="flex items-center justify-center rounded-full bg-white text-[#14100b] text-2xl font-bold disabled:opacity-35 cursor-pointer shadow-[0_14px_34px_rgba(0,0,0,.45)]" style={{ width: 54, height: 54 }}>›</button>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-[5px] bg-white/10 z-20">
        <motion.div className="h-full bg-[#3080ff]" animate={{ width: `${((beat + 1) / BEATS.length) * 100}%` }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} />
      </div>
    </div>
  );
}
