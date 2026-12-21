import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import TenMsClassroomApp from "../components/TenMs/TenMsClassroomApp";
import type { ChatMessage, TenMsScreenId, VideoQuality } from "../components/TenMs/types";
import AVATARS from "../assets/avatar.b64.json";

/* Interactive story — Growth.Design-format beat deck, v5.
   Every phone is the ACTUAL TenMsClassroomApp prototype component at native
   393x852 (852x393 landscape), scaled/cropped — exact CSS, zero redrawn UI,
   zero pasted recordings. Beats run LIVE scripts inside the component:
   messages stream and bury, tabs slide, Ask AI types, polls fill, seek and
   quality respond. Narrator = SHORIF avatar expressions. */

const FIGMA_URL =
  "https://www.figma.com/design/kBvZLppUwO1tbdklBQXikp/10-MS-UI-Design?node-id=191-2518&t=Lq1h454oMBtkQiGJ-1";

type Mood = "happy" | "confused" | "frustrated" | "thinking" | "relieved" | "proud" | "worried";

const m = (id: string, sender: "you" | "teacher", text: string, extra?: Partial<ChatMessage>): ChatMessage => ({
  id, sender, text, ...extra,
});

const QUESTION = m("you", "you", "Sir, why does Ram go — not goes?");
const FLOOD: ChatMessage[] = [
  m("f1", "teacher", "sir??"), m("f2", "teacher", "bujhi nai"), m("f3", "teacher", "answer pls"),
  QUESTION,
  m("f4", "teacher", "same"), m("f5", "teacher", "page number?"), m("f6", "teacher", "audio nai"),
  m("f7", "teacher", "repeat pls"), m("f8", "teacher", "next slide"), m("f9", "teacher", "exam e ashbe?"),
  m("f10", "teacher", "sir sir sir"), m("f11", "teacher", "ami pari na"), m("f12", "teacher", "voice clear na"),
  m("f13", "teacher", "homework?"), m("f14", "teacher", "aro ekbar"), m("f15", "teacher", "time koto?"),
  m("f16", "teacher", "slide dao"), m("f17", "teacher", "🔥🔥"),
];
const AI_REPLY = m("a2", "teacher",
  "Rule-01: 3rd Person Singular (he/she/Ram) হলে verb-এর শেষে s/es যোগ হয় — Ram goes to school.", { isAi: true });
const TEACHER_REPLY = m("t2", "teacher",
  "Note-er chobi peyechi. Ram singular bole go-er shathe es jog hoise. Ebar bujhso?");
const SELF_ONLY: ChatMessage[] = [
  m("s1", "you", "5 no. line ta bujhi nai, abar bujhai den...."),
  m("s2", "you", "How is the josss !!"),
  m("s3", "you", "Sir, why does Ram go — not goes?"),
];
const CALM: ChatMessage[] = [
  m("c1", "teacher", "Ram goes — bujhlam!"),
  m("c2", "teacher", "same, clear ekhon"),
  m("c3", "you", "notes ta keu share korba?"),
  m("c4", "teacher", "ami dicchi, wait"),
  m("c5", "teacher", "sir next rule ta kobe?"),
];

/* ---------------- live script engine ---------------- */

interface LiveState {
  screen: TenMsScreenId;
  inbox?: ChatMessage[];
  discussion?: ChatMessage[];
  typing?: boolean;
  askAi?: boolean;
  draftInbox?: string;
  draftDiscussion?: string;
  quality?: VideoQuality;
  menu?: boolean;
  seek?: "back" | "fwd" | null;
  quizSel?: "A" | "B" | "C" | "D" | null;
}
interface LiveScript {
  init: LiveState;
  steps: [number, Partial<LiveState>][];
  loop: number; // ms, 0 = play once
}

const floodScript = (from: number, to: number, gap: number): LiveScript => ({
  init: { screen: "discussion", discussion: FLOOD.slice(0, from) },
  steps: FLOOD.slice(from, to).map((_, i) => [
    500 + i * gap,
    { discussion: FLOOD.slice(0, from + i + 1) },
  ] as [number, Partial<LiveState>]),
  loop: 500 + (to - from) * gap + 2600,
});

interface Insight { tag: string; color: string; title: string; body: string; foot: string }
type Presentation = "phone" | "landscape" | "zoom-chat" | "zoom-tabs" | "zoom-center";

interface Beat {
  focus: number; delta: string | null; goal: number; mood: Mood;
  bubble?: React.ReactNode;
  live?: LiveScript;
  asset?: string; // his supplied old-state iteration image (public/images/*.b64.txt)
  present?: Presentation;
  sticky?: string; stickyTop?: string; pin?: string;
  insight?: Insight;
  shake?: boolean;
  layout: "cover" | "story" | "insight" | "duo" | "slider" | "cheat" | "secret" | "cta";
}

const PSYCH = "#fb64b6";
const PSYCH_TEXT = "#e30076";
const DATA = "#3080ff";
const ETHIC = "#64748b";

const BEATS: Beat[] = [
  { layout: "cover", focus: 85, delta: null, goal: 1, mood: "happy", live: floodScript(7, 16, 750) },
  {
    layout: "story", focus: 70, delta: "−15", goal: 1, mood: "worried", present: "landscape",
    live: { init: { screen: "loading" }, steps: [], loop: 0 },
    bubble: <>Imagine you: 7pm, weak 3G, HD locked. Class starts in… <b>loading.</b></>, sticky: "weak 3G", stickyTop: "16%",
  },
  {
    layout: "story", focus: 78, delta: "+8", goal: 2, mood: "happy", present: "landscape",
    live: { init: { screen: "fullscreen-clean" }, steps: [], loop: 0 },
    bubble: <>Imagine you finally get in. Teacher's mid-sentence. <b>One doubt.</b></>,
  },
  {
    layout: "story", focus: 74, delta: "−4", goal: 2, mood: "thinking",
    asset: "/images/iteration-asking-doubts-before.b64.txt",
    bubble: <>Imagine you typing a full formula in plain text. <b>No photo. No Drive.</b></>, sticky: "zero rich input",
  },
  {
    layout: "story", focus: 42, delta: "−32", goal: 2, mood: "frustrated", live: floodScript(4, 18, 380),
    bubble: <>Imagine you hit send — and <b>1,000 classmates</b> do too.</>, sticky: "15 msg/sec!", pin: "1",
  },
  {
    layout: "insight", focus: 20, delta: "−22", goal: 2, mood: "frustrated", present: "zoom-chat",
    live: floodScript(8, 18, 420),
    bubble: <>Imagine your question, gone. Buried in <b>ten seconds.</b></>,
    insight: {
      tag: "#PSYCHOLOGY INSIGHT", color: PSYCH, title: "Cognitive Load",
      body: "Watch the teacher, read the flood, copy notes — three jobs, one working memory. Something drops. It's always the lesson.",
      foot: "¹ Working memory holds ~4 chunks at once — Cowan, 2001.",
    },
  },
  {
    layout: "story", focus: 15, delta: "−5", goal: 2, mood: "confused", present: "landscape",
    asset: "/images/iteration-live-polls-before.b64.txt",
    bubble: <>Imagine you mid-derivation — a quiz takes <b>the whole screen.</b></>, sticky: "board blocked", stickyTop: "8%",
  },
  {
    layout: "insight", focus: 15, delta: null, goal: 2, mood: "thinking",
    asset: "/images/iteration-discussion-box-before.b64.txt",
    bubble: <>Imagine you sorting greetings, spam and doubts — <b>one feed, zero rooms.</b></>,
    insight: {
      tag: "#PSYCHOLOGY INSIGHT", color: PSYCH, title: "Hick's Law",
      body: "Every message asks a tiny question: read me? Hundreds of micro-decisions per class, each one stealing from the lesson.",
      foot: "¹ Decision time grows with the number of options — Hick, 1952.",
    },
  },
  {
    layout: "story", focus: 10, delta: "−5", goal: 2, mood: "worried", shake: true,
    live: { init: { screen: "leave-alert" }, steps: [], loop: 0 },
    bubble: <>Imagine your thumb hovering over <b>Leave.</b></>, sticky: "don't leave", stickyTop: "10%",
  },
  {
    layout: "insight", focus: 10, delta: null, goal: 2, mood: "worried", present: "zoom-center",
    live: { init: { screen: "leave-alert" }, steps: [], loop: 0 },
    bubble: <>Imagine you: leaving feels easier than <b>staying lost.</b></>,
    insight: {
      tag: "#PSYCHOLOGY INSIGHT", color: PSYCH, title: "Loss Aversion",
      body: "Feeling lost hurts more than the class helps. Pile up enough confusion and quitting becomes the brain's cheapest escape.",
      foot: "¹ Losses loom larger than gains — Kahneman & Tversky, 1979.",
    },
  },
  {
    layout: "story", focus: 32, delta: "+22", goal: 3, mood: "thinking",
    asset: "/images/iteration-video-player-before.b64.txt",
    bubble: <>Auditing the 19 sheets, <b>four failures</b> kept repeating.</>, sticky: "19 legacy screens", pin: "2",
  },
  {
    layout: "insight", focus: 38, delta: "+6", goal: 3, mood: "thinking",
    live: { init: { screen: "teacher-inbox", inbox: [QUESTION] }, steps: [], loop: 0 },
    bubble: <>The interesting thing: nobody hires a chat. The job is <b>an answer.</b></>,
    insight: {
      tag: "#DATA INSIGHT", color: DATA, title: "Jobs To Be Done",
      body: "19 audit sheets, 5 failure modes, one job underneath: get my doubt answered without losing the class.",
      foot: "¹ Counted by me, sitting in real classes.",
    },
  },
  {
    layout: "story", focus: 58, delta: "+20", goal: 4, mood: "relieved",
    live: {
      init: { screen: "teacher-inbox", inbox: [QUESTION], discussion: CALM.slice(0, 3) },
      steps: [
        [1600, { screen: "discussion" }],
        [3200, { screen: "quiz" }],
        [4800, { screen: "teacher-inbox" }],
      ],
      loop: 6400,
    },
    bubble: <>The fix splits one feed into <b>three rooms.</b> Watch.</>, sticky: "3 tabs", pin: "3",
  },
  {
    layout: "insight", focus: 64, delta: "+6", goal: 4, mood: "proud", present: "zoom-tabs",
    live: {
      init: { screen: "teacher-inbox", inbox: [QUESTION, AI_REPLY], askAi: true, discussion: SELF_ONLY },
      steps: [
        [2000, { screen: "discussion" }],
        [4000, { screen: "quiz" }],
        [6000, { screen: "teacher-inbox" }],
      ],
      loop: 8000,
    },
    bubble: <>Teacher Inbox. Discussion. Quiz. <b>One job each.</b></>,
    insight: {
      tag: "#PSYCHOLOGY INSIGHT", color: PSYCH, title: "Progressive Disclosure",
      body: "Private doubts, self-only discussion, compact polls — each room reveals only its own job, on tap. The flood never reaches the lesson.",
      foot: "¹ Hide complexity until it's needed — Nielsen, 2006.",
    },
  },
  {
    layout: "story", focus: 72, delta: "+8", goal: 4, mood: "happy",
    live: {
      init: { screen: "teacher-inbox", inbox: [], askAi: true, typing: false },
      steps: [
        [700, { inbox: [QUESTION] }],
        [1400, { typing: true }],
        [2800, { typing: false, inbox: [QUESTION, AI_REPLY] }],
      ],
      loop: 6200,
    },
    bubble: <>Stuck mid-class, <b>Ask AI</b> answers instantly — opt-in backup.</>, sticky: "instant answer",
  },
  {
    layout: "story", focus: 78, delta: "+6", goal: 4, mood: "relieved",
    live: {
      init: { screen: "teacher-inbox", inbox: [], askAi: false, typing: false },
      steps: [
        [700, { inbox: [m("t1", "you", "Sir, ei line ta bujhben?", { attachmentLabel: "note-photo.jpg" })] }],
        [1500, { typing: true }],
        [3200, { typing: false, inbox: [m("t1", "you", "Sir, ei line ta bujhben?", { attachmentLabel: "note-photo.jpg" }), TEACHER_REPLY] }],
      ],
      loop: 6600,
    },
    bubble: <>Real doubts reach Teacher 2 <b>privately</b>, photo attached.</>, sticky: "no flood here",
  },
  {
    layout: "story", focus: 83, delta: "+5", goal: 4, mood: "happy",
    live: {
      init: { screen: "discussion", discussion: SELF_ONLY.slice(0, 1) },
      steps: SELF_ONLY.slice(1).map((_, i) => [1100 + i * 1300, { discussion: SELF_ONLY.slice(0, i + 2) }] as [number, Partial<LiveState>]),
      loop: 6800,
    },
    bubble: <>Discussion defaults to <b>Self-Only</b> — only own messages show.</>, sticky: "self-only",
  },
  {
    layout: "story", focus: 87, delta: "+4", goal: 4, mood: "proud",
    live: {
      init: { screen: "quiz-popup", quizSel: null },
      steps: [[2000, { quizSel: "B" }]],
      loop: 5000,
    },
    bubble: <>Polls shrink to a <b>compact sheet.</b> The board stays visible.</>, sticky: "board 100% visible",
  },
  {
    layout: "story", focus: 90, delta: "+3", goal: 4, mood: "relieved", present: "landscape",
    live: {
      init: { screen: "fullscreen-controls", quality: "1080p", menu: false, seek: null },
      steps: [
        [900, { seek: "back" }],
        [1700, { seek: null }],
        [2400, { menu: true }],
        [3800, { quality: "360p" }],
        [4700, { menu: false }],
      ],
      loop: 7200,
    },
    bubble: <>Manual <b>360p</b> and live seek keep 3G students synced.</>, sticky: "360p on 3G", stickyTop: "12%",
  },
  { layout: "duo", focus: 93, delta: "+3", goal: 5, mood: "proud", bubble: <>Then both layouts faced <b>real students.</b></> },
  {
    layout: "insight", focus: 93, delta: null, goal: 5, mood: "thinking",
    live: { init: { screen: "class-rating" }, steps: [], loop: 0 },
    bubble: <>No streaks. No fake urgency. <b>No dark patterns.</b></>,
    insight: {
      tag: "#ETHICAL DESIGN", color: ETHIC, title: "Calm Is the Feature",
      body: "Attention could have been gamified. Instead the noise was removed — students stay because the class makes sense, not because a streak guilts them.",
      foot: "¹ 78% is a Layout B preference share, not retention.",
    },
  },
  { layout: "slider", focus: 96, delta: "+3", goal: 5, mood: "proud", bubble: <>Same <b>Discussion Box.</b> Drag it. Feel the difference.</> },
  { layout: "cheat", focus: 98, delta: "+2", goal: 5, mood: "proud", bubble: <>The <b>cheat sheet</b>, all five fixes.</> },
  {
    layout: "secret", focus: 99, delta: "+1", goal: 5, mood: "happy", present: "landscape",
    live: { init: { screen: "fullscreen-clean" }, steps: [], loop: 0 },
    bubble: <>Psst — the prototype is <b>really live.</b></>, sticky: "secret slide", stickyTop: "12%",
  },
  { layout: "cta", focus: 100, delta: "+1", goal: 5, mood: "proud" },
];

const GOALS = ["JOIN", "SURVIVE", "AUDIT", "REDESIGN", "PROVE"];

/* ---------------- pieces ---------------- */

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

function useLive(script?: LiveScript): LiveState {
  const [state, setState] = useState<LiveState>(script?.init ?? { screen: "discussion" });
  const key = script ? JSON.stringify(script.init) + script.steps.length + script.loop : "";
  useEffect(() => {
    if (!script) return;
    let timers: number[] = [];
    const run = () => {
      setState(script.init);
      timers = script.steps.map(([t, patch]) =>
        window.setTimeout(() => setState((s) => ({ ...s, ...patch })), t)
      );
    };
    run();
    const iv = script.loop > 0 ? window.setInterval(run, script.loop) : 0;
    return () => { timers.forEach(clearTimeout); if (iv) clearInterval(iv); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}

/* Native-coordinate crops of the exact component (zoom presentations). */
const CROPS: Record<string, { x: number; y: number; w: number; h: number }> = {
  "zoom-chat": { x: 0, y: 300, w: 393, h: 470 },
  "zoom-tabs": { x: 0, y: 330, w: 393, h: 430 },
  "zoom-center": { x: 24, y: 250, w: 345, h: 420 },
};

function Phone({
  live, scale, present = "phone", sticky, stickyTop, pin, mobile, instanceId, shake,
}: {
  live: LiveState;
  scale: number;
  present?: Presentation;
  sticky?: string; stickyTop?: string; pin?: string;
  mobile: boolean; instanceId: string; shake?: boolean;
}) {
  const landscape = present === "landscape";
  const crop = CROPS[present];
  /* Real bezel, copied from TenMsPrototype Iphone16ProMaxFrame:
     frame image 445x893 around the 393x852 screen, /10ms/iphone-16-pro-max.png */
  const frameW = landscape ? 893 : 445;
  const frameH = landscape ? 445 : 893;
  const dispW = frameW * scale;
  const dispH = frameH * scale;
  const vp = landscape
    ? { left: 15, top: 21, width: 860, height: 399 }
    : { left: 25, top: 15, width: 399, height: 860 };

  const app = (
    <TenMsClassroomApp
      screen={live.screen}
      onScreenChange={() => {}}
      isFramedDesktop
      instanceId={instanceId}
      controlledInboxMessages={live.inbox}
      controlledDiscussionMessages={live.discussion}
      storyTyping={live.typing}
      storyAskAiMode={live.askAi}
      storyDraftInbox={live.draftInbox}
      storyDraftDiscussion={live.draftDiscussion}
      storyQuality={live.quality}
      storyQualityMenu={live.menu}
      storySeekFeedback={live.seek}
      storyQuizSelected={live.quizSel}
    />
  );

  return (
    <motion.div
      className="relative shrink-0"
      style={{ width: dispW, height: dispH, filter: "drop-shadow(0 44px 70px rgba(0,0,0,.6))" }}
      animate={shake ? { x: [0, -3, 3, -2, 2, 0] } : { x: 0 }}
      transition={shake ? { duration: 0.5, repeat: Infinity, repeatDelay: 2.4 } : undefined}
    >
      <div className="absolute top-0 left-0 origin-top-left" style={{ width: frameW, height: frameH, transform: `scale(${scale})` }}>
        <div className="absolute overflow-hidden bg-white" style={{ ...vp, borderRadius: 54 }}>
          {crop ? (
            <div
              className="absolute top-0 left-0 origin-top-left"
              style={{
                width: 393, height: 852,
                transform: `translate(${-crop.x * (vp.width / crop.w)}px, ${-crop.y * (vp.width / crop.w)}px) scale(${vp.width / crop.w})`,
              }}
            >
              {app}
            </div>
          ) : (
            app
          )}
        </div>
        <img
          src="/10ms/iphone-16-pro-max.png"
          alt=""
          className="absolute pointer-events-none select-none z-40"
          draggable={false}
          style={
            landscape
              ? { width: 445, height: 893, left: (893 - 445) / 2, top: (445 - 893) / 2, transform: "rotate(-90deg)" }
              : { width: 445, height: 893, left: 0, top: 0 }
          }
        />
      </div>
      {sticky && (
        <motion.div
          initial={{ opacity: 0, rotate: 4, y: -14, scale: 0.8 }}
          animate={{ opacity: 1, rotate: -3, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 17, delay: 0.15 }}
          className="absolute z-50 px-3 py-1.5 text-[#4a3d1e] whitespace-nowrap"
          style={{
            top: stickyTop ?? "30%", right: mobile ? -8 : -30, background: "#ead9a0",
            fontFamily: "Caveat, cursive", fontSize: mobile ? 20 : 26, fontWeight: 600, lineHeight: 1,
            boxShadow: "0 8px 18px rgba(0,0,0,.35)",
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
            className="absolute z-50 flex items-center justify-center rounded-full font-extrabold text-[#4a3d1e]"
            style={{
              top: "46%", left: mobile ? -10 : -20, width: mobile ? 34 : 40, height: mobile ? 34 : 40,
              background: "#ead9a0", fontSize: mobile ? 15 : 18,
              boxShadow: "0 8px 20px rgba(0,0,0,.45)", border: "3px solid #14100b",
            }}
          >
            {pin}
          </motion.div>
          <div className="absolute z-50 pointer-events-none"
            style={{ top: "44.5%", left: mobile ? 28 : 30, fontSize: mobile ? 28 : 36, transform: "rotate(12deg)", filter: "drop-shadow(0 6px 10px rgba(0,0,0,.4))" }}>
            👉
          </div>
        </>
      )}
    </motion.div>
  );
}

/* His supplied old-state iteration image (same b64 asset the case page uses). */
function OldStateAsset({ src, width, sticky, stickyTop, pin, mobile }: {
  src: string; width: number; sticky?: string; stickyTop?: string; pin?: string; mobile: boolean;
}) {
  const [dataUri, setDataUri] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    fetch(src).then((r) => r.text()).then((b64) => { if (live) setDataUri(`data:image/webp;base64,${b64.trim()}`); }).catch(() => {});
    return () => { live = false; };
  }, [src]);
  return (
    <div className="relative shrink-0" style={{ width, aspectRatio: "856/680" }}>
      <div className="absolute inset-0 overflow-hidden bg-[#0b0f1e]" style={{ borderRadius: 24, boxShadow: "0 44px 90px rgba(0,0,0,.6)" }}>
        {dataUri && <img src={dataUri} alt="" className="h-full w-full object-cover" draggable={false} />}
      </div>
      <span className="absolute top-4 left-4 z-40 px-3 py-1 rounded-full bg-[#ff6568] text-white font-extrabold text-[11px] tracking-[.14em] shadow-lg">OLD STATE</span>
      {sticky && (
        <motion.div
          initial={{ opacity: 0, rotate: 4, y: -12, scale: 0.85 }}
          animate={{ opacity: 1, rotate: -3, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 17, delay: 0.15 }}
          className="absolute z-50 px-3 py-1.5 text-[#4a3d1e] whitespace-nowrap"
          style={{
            top: stickyTop ?? "10%", right: mobile ? -6 : -26, background: "#ead9a0",
            fontFamily: "Caveat, cursive", fontSize: mobile ? 20 : 26, fontWeight: 600, lineHeight: 1,
            boxShadow: "0 8px 18px rgba(0,0,0,.35)",
          }}
        >
          {sticky}
        </motion.div>
      )}
      {pin && (
        <div className="absolute z-50 flex items-center justify-center rounded-full font-extrabold text-[#4a3d1e]"
          style={{ top: "46%", left: mobile ? -10 : -20, width: 40, height: 40, background: "#ead9a0", fontSize: 18, border: "3px solid #14100b", boxShadow: "0 8px 20px rgba(0,0,0,.45)" }}>
          {pin}
        </div>
      )}
    </div>
  );
}

function LivePhone(props: Omit<Parameters<typeof Phone>[0], "live"> & { script?: LiveScript }) {
  const { script, ...rest } = props;
  const live = useLive(script);
  return <Phone live={live} {...rest} />;
}

/* Before/after drag slider — payoff moment. */
function BeforeAfter({ scale, mobile }: { scale: number; mobile: boolean }) {
  const [pos, setPos] = useState(50);
  const [touched, setTouched] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const W = 445 * scale;
  const H = 893 * scale;
  const flood = useLive(floodScript(6, 18, 500));

  useEffect(() => {
    if (touched) return;
    const t = window.setTimeout(() => {
      let p = 50;
      const iv = window.setInterval(() => {
        p += p < 72 ? 1.4 : -999;
        if (p < 0) { clearInterval(iv); setPos(50); return; }
        setPos(Math.min(72, p));
      }, 24);
      return () => clearInterval(iv);
    }, 900);
    return () => clearTimeout(t);
  }, [touched]);

  const move = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setTouched(true);
    setPos(Math.min(96, Math.max(4, ((clientX - r.left) / r.width) * 100)));
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        ref={ref}
        className="relative touch-none cursor-ew-resize"
        style={{ width: W, height: H }}
        onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); move(e.clientX); }}
        onPointerMove={(e) => { if (e.buttons) move(e.clientX); }}
      >
        {/* After: same Discussion Box, Self-Only — only own messages */}
        <div className="absolute inset-0">
          <Phone live={{ screen: "discussion", discussion: SELF_ONLY }} scale={scale} mobile={mobile} instanceId="ba-after" />
        </div>
        {/* Before: same Discussion Box, everyone flooding — clipped on top */}
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <Phone live={flood} scale={scale} mobile={mobile} instanceId="ba-before" />
        </div>
        <span className="absolute top-5 left-5 z-40 px-3.5 py-1.5 rounded-full bg-[#ff6568] text-white font-extrabold text-[12px] tracking-wide shadow-lg">{mobile ? "BEFORE" : "BEFORE · EVERYONE"}</span>
        <span className="absolute top-5 right-5 z-40 px-3.5 py-1.5 rounded-full bg-[#00bb7f] text-white font-extrabold text-[12px] tracking-wide shadow-lg">{mobile ? "AFTER" : "AFTER · SELF-ONLY"}</span>
        <div className="absolute top-0 bottom-0 z-40" style={{ left: `${pos}%` }}>
          <div className="absolute top-0 bottom-0 -left-[2px] w-[4px] bg-white shadow-[0_0_18px_rgba(0,0,0,.6)]" />
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex items-center justify-center rounded-full bg-white text-[#14100b] font-extrabold shadow-[0_14px_34px_rgba(0,0,0,.5)]"
            style={{ width: 52, height: 52, fontSize: 19 }}>
            ‹›
          </div>
        </div>
      </div>
      <div className="text-white/70 font-semibold text-[14px]">← drag →</div>
    </div>
  );
}

/* 78% duo with count-up + preference bars. */
function Duo78({ scale, mobile }: { scale: number; mobile: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 1400));
      setN(Math.round(78 * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const flood = useLive(floodScript(5, 16, 650));
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex items-start" style={{ gap: mobile ? 16 : 44 }}>
        <motion.div initial={{ opacity: 0, y: 40, rotate: -2 }} animate={{ opacity: 0.8, y: 0, rotate: -1.5 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col items-center gap-3">
          <Phone live={flood} scale={scale} mobile={mobile} instanceId="duo-a" />
          <span className="px-4 py-1.5 rounded-full font-extrabold text-[13px] bg-white/15 text-white">Layout A · one feed</span>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 40, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 1.5 }}
          transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col items-center gap-3">
          <Phone live={{ screen: "teacher-inbox", inbox: [QUESTION, AI_REPLY], askAi: true }} scale={scale} mobile={mobile} instanceId="duo-b" />
          <span className="px-4 py-1.5 rounded-full font-extrabold text-[13px] bg-[#00bb7f] text-white">Layout B · three rooms</span>
        </motion.div>
      </div>
      <div className="w-full" style={{ maxWidth: mobile ? 330 : 560 }}>
        <div className="flex items-end justify-between">
          <span className="font-extrabold" style={{ fontFamily: "Archivo, Inter, sans-serif", fontSize: mobile ? 44 : 64, lineHeight: 1, color: "#00d294" }}>{n}%</span>
          <span className="text-white/75 font-semibold text-right" style={{ fontSize: mobile ? 13 : 15 }}>
            chose Layout B<br /><span className="text-white/50">preference, A/B test</span>
          </span>
        </div>
        <div className="mt-3 h-[14px] rounded-full bg-white/12 overflow-hidden flex">
          <motion.div className="h-full bg-[#ff6568]" initial={{ width: "50%" }} animate={{ width: "22%" }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} />
          <motion.div className="h-full bg-[#00bb7f]" initial={{ width: "50%" }} animate={{ width: "78%" }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} />
        </div>
      </div>
    </div>
  );
}

/* ---------------- deck ---------------- */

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
  useEffect(() => {
    const u = new URL(location.href);
    u.searchParams.set("beat", String(beat));
    history.replaceState(null, "", u);
  }, [beat]);

  const b = BEATS[beat];
  const mobile = vw < 820;
  const landscape = b.present === "landscape";
  const phoneScale = mobile
    ? b.layout === "insight" ? 0.36 : b.layout === "duo" ? 0.34 : b.layout === "slider" ? 0.46 : Math.min(0.50, (vh - 340) / 893)
    : b.layout === "insight" ? Math.min(0.72, (vh - 150) / 893)
    : b.layout === "duo" ? Math.min(0.50, (vh - 330) / 893)
    : b.layout === "slider" ? Math.min(0.76, (vh - 180) / 893)
    : Math.min(0.84, (vh - 130) / 893);
  const landScale = mobile ? Math.min(0.40, (vw - 32) / 893) : Math.min(0.88, (vw - 660) / 893, (vh - 240) / 445);
  const assetW = mobile ? Math.min(vw - 40, 400) : b.layout === "insight" ? 500 : 680;

  const bubbleCol = (
    <div className={`flex flex-col ${mobile ? "items-center px-5" : "items-start shrink-0"}`} style={mobile ? undefined : { width: b.layout === "insight" ? 350 : 440 }}>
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
            boxShadow: "0 30px 70px rgba(0,0,0,.5)", maxWidth: mobile ? 350 : b.layout === "insight" ? 350 : 440,
          }}
        >
          {b.bubble}
          <div className="absolute bg-white" style={{ width: 26, height: 26, bottom: -11, left: mobile ? 54 : 74, transform: "rotate(45deg)", borderRadius: 4 }} />
        </motion.div>
      </AnimatePresence>
      <div className={mobile ? "mt-3 self-start ml-8" : "mt-8 ml-8"}>
        <Avatar mood={b.mood} height={mobile ? 88 : 190} />
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 overflow-hidden text-white select-none"
      style={{
        fontFamily: "Inter, sans-serif",
        background:
          "radial-gradient(1100px 720px at 72% 38%, rgba(0,187,127,.42), transparent 62%), radial-gradient(900px 700px at 12% 85%, rgba(48,128,255,.30), transparent 60%), radial-gradient(700px 500px at 45% 0%, rgba(234,217,160,.05), transparent 60%), #14100b",
      }}
      onTouchStart={(e) => ((e.currentTarget as any)._tx = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if ((e.target as HTMLElement).closest("[data-noswipe]")) return;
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

      <main className={`relative z-10 h-full flex ${mobile ? "flex-col items-center pt-6 gap-2" : "items-center justify-center gap-11 px-32"}`}>
        {b.layout === "cover" && (
          <>
            <motion.div
              initial={{ opacity: 0, y: 40, rotate: -5 }} animate={{ opacity: 1, y: 0, rotate: -2 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className={mobile ? "order-2 mt-2" : ""}
            >
              <LivePhone script={b.live} scale={mobile ? phoneScale * 0.92 : phoneScale * 0.94} mobile={mobile} instanceId="story-cover" />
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
                  <div className="px-5 py-4 text-[#241a12]" style={{ background: "#ead9a0", transform: "rotate(-3deg)", boxShadow: "0 16px 34px rgba(0,0,0,.45)" }}>
                    <div style={{ fontFamily: "Caveat, cursive", fontSize: 27, fontWeight: 600, lineHeight: 1.05, color: "#4a3d1e" }}>Use your keyboard arrows</div>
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
              {b.asset ? (
                <OldStateAsset src={b.asset} width={assetW} sticky={b.sticky} stickyTop={b.stickyTop} pin={b.pin} mobile={mobile} />
              ) : (
                <LivePhone script={b.live} scale={landscape ? landScale : phoneScale} present={b.present} sticky={b.sticky} stickyTop={b.stickyTop} pin={b.pin} mobile={mobile} instanceId={`story-${beat}`} shake={b.shake} />
              )}
              {b.layout === "secret" && (
                <a href="/10ms" className="px-6 py-3 rounded-full bg-[#00bb7f] text-white font-extrabold text-[15px] shadow-[0_14px_34px_rgba(0,0,0,.45)] hover:scale-[1.03] transition-transform">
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
              {b.asset ? (
                <OldStateAsset src={b.asset} width={assetW} mobile={mobile} />
              ) : (
                <LivePhone script={b.live} scale={phoneScale} present={b.present} mobile={mobile} instanceId={`story-${beat}`} />
              )}
            </motion.div>
            <motion.aside
              key={`card-${beat}`}
              initial={{ opacity: 0, x: 70, rotate: 1.5 }}
              animate={{ opacity: 1, x: 0, rotate: 0 }}
              transition={{ type: "spring", stiffness: 170, damping: 21 }}
              className={`bg-white text-[#1c1917] ${mobile ? "absolute left-4 right-4 bottom-24 z-30" : "w-[420px] shrink-0"}`}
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
            <Duo78 scale={phoneScale} mobile={mobile} />
          </>
        )}

        {b.layout === "slider" && (
          <>
            {bubbleCol}
            <div data-noswipe>
              <BeforeAfter scale={phoneScale} mobile={mobile} />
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
                    <span className="flex items-center justify-center rounded-full bg-[#ead9a0] text-[#241a12] font-extrabold shrink-0" style={{ width: 26, height: 26, fontSize: 14 }}>{i + 1}</span>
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
