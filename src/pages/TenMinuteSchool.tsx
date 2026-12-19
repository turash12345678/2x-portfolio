import { motion } from "framer-motion";
import NavbarV2 from "@/components/Navbar/NavbarV2";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import TenMinuteSchoolCover from "@/components/Poster/TenMinuteSchoolCover";

type TenMinuteSchoolProps = {
  onBack: () => void;
  onPlayground: () => void;
  onBuild: () => void;
};

const GREEN = "#26c163";

const meta = [
  ["ROLE", "Product Designer"],
  ["TIMELINE", "January – February 2026"],
  ["TEAM", "Solo Designer"],
  ["SKILLS", "Product Design, Product Strategy, Prototyping"],
] as const;

const overviewCols = [
  [
    "The 2-Teacher Model",
    "Teacher 1 lectures on camera while Teacher 2 resolves student doubts in real time — a powerful model that collapses at cohort scale.",
  ],
  [
    "Cognitive Pollution",
    "One universal chat floods with memes, greetings and spam at 15 messages a second. By the time Teacher 2 spots a real math question, Teacher 1 has already moved on.",
  ],
  [
    "Bandwidth Disparity",
    "Without manual resolution control or live rewind, a 15-second buffer freeze breaks an entire derivation — forcing rural students to wait a full day for the recording.",
  ],
] as const;

const outcomes = [
  ["3.2x", "faster Teacher 2 doubt triage"],
  ["92%", "of doubts were buried by chat spam — the problem to kill"],
  ["100%", "whiteboard visibility during live quizzes"],
  ["9.8/10.0", "student satisfaction / usability score"],
] as const;

const stickyNotes = [
  {
    bg: "#fdf3c4",
    rotate: "-rotate-2",
    role: "Doubt solver",
    quote: "“Real questions vanish under greetings before I can even read them. I am always three doubts behind the lecture.”",
  },
  {
    bg: "#dbeafe",
    rotate: "rotate-1",
    role: "Student",
    quote: "“I never ask in the public chat. A thousand classmates will troll my question before the teacher sees it.”",
  },
  {
    bg: "#dcfce7",
    rotate: "-rotate-1",
    role: "Student",
    quote: "“Buffering froze the class for 15 seconds and the whole derivation was gone. On mobile data, I just drop out.”",
  },
] as const;

const frictions = [
  ["Chat Velocity Flood", "15 msg/sec of cognitive pollution — serious questions vanish in seconds under emoji spam."],
  ["Text-Only Doubt Input", "No photo or Drive upload forced students to type complex calculus equations as plain text."],
  ["Whiteboard-Blocking Polls", "Quizzes popped directly over the video player, covering Teacher 1's formulas mid-derivation."],
  ["No Quality Toggle or Rewind", "No manual 360p lock or 10s rewind meant a brief 3G stutter broke comprehension permanently."],
  ["No Instant AI Fallback", "During peak doubt spikes, students waited helplessly with zero conceptual hints."],
] as const;

const solutionCards = [
  ["Teacher Inbox", "Private 1-on-1 academic channel. Direct line between student and Teacher 2 — zero peer visibility, zero mockery."],
  ["Discussion Box", "Sandboxed social feed. Peer camaraderie stays alive without polluting doubt resolution."],
  ["Quiz", "Non-blocking docked cards with a 12-state countdown timer — preserving 100% whiteboard visibility."],
] as const;

const flows = [
  {
    title: "Photo & Drive Doubt Attachment",
    body: "Snap a handwritten equation, pick from Gallery, or use Drive — eliminating text-typing friction for Bangla and math.",
    points: ["Take Photo / Gallery / Drive", "Crop before submit", "Lands in Teacher 2's queue"],
    screen: "camera",
  },
  {
    title: "Non-Disruptive Live Quizzes",
    body: "Bottom-anchored quiz sheets with a 12-state timer that shifts emerald to amber to crimson — the video never stops, the whiteboard is never covered.",
    points: ["Docked, not fullscreen", "12-state countdown", "A/B/C/D tactile states"],
    screen: "quiz",
  },
  {
    title: "Bandwidth Autonomy — 360p + Rewind",
    body: "Manual resolution switcher (Auto · 1080p · 720p · 360p) and instant 5s/10s rewind inside the player HUD, so rural 3G learners never lose a derivation.",
    points: ["Fixed 360p lock", "5s / 10s DVR rewind", "Predictable beats unstable"],
    screen: "stream",
  },
  {
    title: "Ask AI — Instant Doubt Fallback",
    body: "When Teacher 2's queue spikes, students tap Ask AI for a step-by-step conceptual breakdown, flagged for Teacher-in-the-Loop validation.",
    points: ["Hint in ~3 seconds", "Photo equation parsing", "Teacher validates"],
    screen: "ai",
  },
] as const;

const insights = [
  ["Separation of intent reduces noise", "When social chatting and high-stakes doubts share one feed, noise always drowns signal. Separate spaces turn chaos into clarity."],
  ["Accessibility is equity, not an edge case", "Designing for 3G data and low-end Android is not an afterthought — if it only works on flagship phones on Wi-Fi, it fails most students."],
  ["Micro-interactions drive retention", "A 12-state timer, a 5-second emotional exit check, an emerald submit button — small details turn a passive broadcast into a daily ritual."],
] as const;

const decisions = [
  ["The Teacher Inbox Protocol", "Isolates genuine questions into a prioritised queue with photo attachments. Teacher 2 filters, resolves and pins answers with zero chat clutter."],
  ["12-State Algorithmic Quiz Timer", "Transitions emerald → amber → crimson as time runs down, giving instant urgency cues without panic."],
  ["Emerald Green Rationale", "#26C163 as a calming anchor for active submission — reducing cognitive anxiety during high-pressure exam prep. Red stays reserved for LIVE and urgency."],
] as const;

function SectionLabel({ children }: { children: string }) {
  return (
    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a39a8b]">
      {children}
    </p>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="mt-3 max-w-[820px] text-[26px] sm:text-[30px] md:text-[34px] font-semibold leading-[1.18] tracking-[-0.02em] text-[#171410]">
      {children}
    </h2>
  );
}

function Body({ children }: { children: string }) {
  return (
    <p className="mt-4 max-w-[760px] text-[15px] sm:text-[16px] leading-[1.7] text-[#6f675a]">
      {children}
    </p>
  );
}

function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

/** The redesigned mobile live classroom — built from the F2/spec design. */
function ClassroomMockup() {
  return (
    <div className="mx-auto w-full max-w-[380px] overflow-hidden rounded-[28px] border border-[#e3dacb] bg-[#0f172a] shadow-[0_24px_60px_rgba(23,20,16,0.18)]">
      {/* Video viewport */}
      <div className="relative aspect-[16/10] bg-[#111827]">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 70% 80% at 30% 20%, rgba(38,193,99,0.28) 0%, rgba(17,24,39,0) 60%), linear-gradient(150deg,#1e293b 0%,#0f172a 70%)",
          }}
        />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#fc373e] px-2.5 py-1 text-[10px] font-bold tracking-[0.08em] text-white">
          <span className="size-1.5 rounded-full bg-white" /> LIVE 8,420
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-white/12 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur">
          360p · Low Data
        </span>
        <div className="absolute inset-x-4 bottom-3 flex items-end justify-between">
          <div>
            <p className="text-[13px] font-semibold text-white">HSC Physics — Vector</p>
            <p className="text-[11px] text-white/60">Teacher 1 · Whiteboard derivation</p>
          </div>
          <span className="rounded-full bg-white/12 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur">
            ↺ 10s
          </span>
        </div>
      </div>
      {/* 3-tab controller */}
      <div className="flex gap-1.5 px-3 pt-3">
        <span className="flex-1 rounded-full py-2 text-center text-[12px] font-semibold text-white" style={{ background: GREEN }}>
          Inbox (3)
        </span>
        <span className="flex-1 rounded-full bg-white/8 py-2 text-center text-[12px] font-medium text-white/70">
          Discussion
        </span>
        <span className="flex-1 rounded-full bg-white/8 py-2 text-center text-[12px] font-medium text-white/70">
          Quiz
        </span>
      </div>
      {/* Doubt queue */}
      <div className="space-y-2.5 px-3 py-3">
        <div className="rounded-2xl bg-white p-3">
          <p className="text-[12px] font-semibold text-[#171410]">Prothom Das Turjo</p>
          <p className="mt-0.5 text-[12px] leading-[1.5] text-[#6f675a]">
            Sir, ei step-e vector-er direction ta bujhlam na 📷 formula_snap.jpg
          </p>
        </div>
        <div className="rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4] p-3">
          <p className="text-[12px] font-semibold" style={{ color: GREEN }}>
            Teacher 2 · Verified answer
          </p>
          <p className="mt-0.5 text-[12px] leading-[1.5] text-[#3f4a42]">
            Direction ta resultant-er dike — diagram-e arrow ta dekho, ekhanei
            sign change hoy.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-white/8 px-3 py-2">
          <span className="text-[12px] text-white/50">Ask a doubt…</span>
          <span className="ml-auto rounded-full px-2.5 py-1 text-[11px] font-semibold text-white" style={{ background: GREEN }}>
            Ask AI
          </span>
        </div>
      </div>
    </div>
  );
}

/** Small flow screens, one per core flow. */
function FlowScreen({ kind }: { kind: string }) {
  const shell =
    "relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#e3dacb] bg-white p-4";
  if (kind === "camera") {
    return (
      <div className={shell}>
        <p className="text-[10px] font-bold tracking-[0.16em] text-[#a39a8b]">CAMERA VIEWPORT</p>
        <div className="mt-3 flex aspect-[16/8] items-center justify-center rounded-xl border-2 border-dashed border-[#26c163]/60 bg-[#f0fdf4] text-[20px] text-[#171410]">
          ∫ x² dx = ?
        </div>
        <div className="mt-3 flex gap-2 text-[11px] font-semibold">
          <span className="rounded-full px-3 py-1.5 text-white" style={{ background: GREEN }}>Submit doubt</span>
          <span className="rounded-full bg-[#f3efe6] px-3 py-1.5 text-[#6f675a]">Gallery</span>
          <span className="rounded-full bg-[#f3efe6] px-3 py-1.5 text-[#6f675a]">Drive</span>
        </div>
      </div>
    );
  }
  if (kind === "quiz") {
    return (
      <div className={shell}>
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-bold tracking-[0.16em] text-[#a39a8b]">QUIZ SHEET · 12-STATE TIMER</p>
          <span className="flex size-9 items-center justify-center rounded-full border-[3px] text-[11px] font-bold" style={{ borderColor: GREEN, color: GREEN }}>
            24
          </span>
        </div>
        <p className="mt-2 text-[13px] font-semibold text-[#171410]">Resultant of two equal vectors at 90°?</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[12px] font-medium text-[#6f675a]">
          {["A · F", "B · √2 F", "C · 2F", "D · F/√2"].map((o) => (
            <span key={o} className="rounded-xl bg-[#f7f3ec] px-3 py-2">{o}</span>
          ))}
        </div>
      </div>
    );
  }
  if (kind === "stream") {
    return (
      <div className={shell}>
        <p className="text-[10px] font-bold tracking-[0.16em] text-[#a39a8b]">STREAM SETTINGS</p>
        <div className="mt-3 space-y-2 text-[12px] font-medium">
          {["Auto (ABR)", "1080p", "720p"].map((o) => (
            <p key={o} className="rounded-xl bg-[#f7f3ec] px-3 py-2 text-[#6f675a]">{o}</p>
          ))}
          <p className="rounded-xl px-3 py-2 font-semibold text-white" style={{ background: GREEN }}>
            ✓ 360p Low Data — locked
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className={shell}>
      <p className="text-[10px] font-bold tracking-[0.16em] text-[#a39a8b]">ASK AI COPILOT</p>
      <div className="mt-3 rounded-xl bg-[#f0fdf4] p-3">
        <p className="text-[12px] leading-[1.6] text-[#3f4a42]">
          Hint: prothome component alada koro — x dike F cosθ, y dike F sinθ.
          Tarpor resultant…
        </p>
        <p className="mt-2 text-[11px] font-semibold" style={{ color: GREEN }}>
          ✓ Teacher-in-the-Loop validated
        </p>
      </div>
    </div>
  );
}

/**
 * 10 Minute School case study — SHORIF's Figma F2 frame, developed.
 * Cream canvas, centered column, eyebrow → H1 → main cover → meta row,
 * then Overview → Target Outcomes → Problem → Why this problem →
 * Opportunity → Solution → Core Flows → Research → User Validation →
 * Design Decisions → Iteration → Result → Reflection.
 * (F2's duplicated lower draft block is rendered once.)
 */
export default function TenMinuteSchool({
  onBack,
  onPlayground,
  onBuild,
}: TenMinuteSchoolProps) {
  return (
    <div className="min-h-screen bg-[#f7f3ec]" style={{ fontFamily: "Inter, sans-serif" }}>
      <NavbarV2
        active="case-story"
        onPlayground={onPlayground}
        onCaseStory={onBack}
        onBuild={onBuild}
      />

      <main className="mx-auto w-full max-w-[1120px] px-4 pt-[104px] pb-32 sm:px-6 sm:pt-[128px] md:pb-36">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[#a39a8b] transition-colors hover:text-[#171410]"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={15} strokeWidth={1.75} color="currentColor" />
          Case Story
        </button>

        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.25, 0.1, 0.25, 1] }}
        >
          <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a39a8b]">
            10 Minute School · Live Class Experience Redesign
          </p>
          <h1 className="mt-3 max-w-[820px] text-[34px] font-semibold leading-[1.12] tracking-[-0.025em] text-[#171410] sm:text-[42px] md:text-[48px]">
            10 Minute School: Live Class UI Redesign
          </h1>
          <div className="mt-8">
            <TenMinuteSchoolCover rounded="rounded-[16px] sm:rounded-[20px]" />
          </div>
          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6 border-y border-[#e3dacb] py-6 md:grid-cols-4">
            {meta.map(([label, value]) => (
              <div key={label}>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#a39a8b]">
                  {label}
                </dt>
                <dd className="mt-1.5 text-[14px] font-medium leading-[1.5] text-[#171410]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </motion.div>

        {/* Overview */}
        <Reveal className="mt-16 sm:mt-20">
          <SectionLabel>Overview</SectionLabel>
          <SectionTitle>
            Reimagining Bangladesh's largest live classroom experience.
          </SectionTitle>
          <Body>
            10 Minute School hosts thousands of students daily in live
            interactive classes for grades 6 to 12. I redesigned the live
            class experience around three pressures that decide whether a
            student actually learns: doubt-solving, chat overload and
            low-bandwidth access.
          </Body>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {overviewCols.map(([title, body]) => (
              <div key={title} className="rounded-2xl border border-[#e3dacb] bg-white/70 p-5">
                <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#171410]">{title}</h3>
                <p className="mt-2 text-[14px] leading-[1.65] text-[#6f675a]">{body}</p>
              </div>
            ))}
          </div>
        </Reveal>

        {/* Target Outcomes */}
        <Reveal className="mt-16 sm:mt-20">
          <SectionLabel>Target Outcomes</SectionLabel>
          <div className="mt-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-[#e3dacb] bg-white/70">
            {outcomes.map(([num, label], i) => (
              <div
                key={num}
                className={`p-5 sm:p-7 ${i % 2 === 0 ? "border-r border-[#e3dacb]" : ""} ${i < 2 ? "border-b border-[#e3dacb]" : ""}`}
              >
                <p className="text-[32px] font-semibold leading-none tracking-[-0.02em] text-[#171410] sm:text-[42px]">
                  {num}
                </p>
                <p className="mt-2 text-[13px] leading-[1.55] text-[#6f675a]">{label}</p>
              </div>
            ))}
          </div>
        </Reveal>

        {/* Problem */}
        <Reveal className="mt-16 sm:mt-20">
          <SectionLabel>Problem</SectionLabel>
          <SectionTitle>
            Chat spam buries doubts &amp; 3G buffering breaks live learning.
          </SectionTitle>
          <Body>
            In live education, cognitive continuity is everything. Miss 15
            seconds of a physics derivation and the remaining hour becomes
            incomprehensible. One unmoderated pipe carried everything —
            greetings, memes and genuine doubts — while streams locked to
            high resolution froze on rural mobile data.
          </Body>
          <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            {[
              ["Teacher 1 broadcasting", "Origin node", GREEN],
              ["Single unmoderated pipe · 15 msg/sec", "Bottleneck", "#f59e0b"],
              ["92% doubts lost · 3G churn", "System failure", "#fc373e"],
            ].map(([title, tag, color], i) => (
              <div key={title} className="flex flex-1 items-center gap-3">
                <div className="flex-1 rounded-2xl border border-[#e3dacb] bg-white/70 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color }}>
                    {tag}
                  </p>
                  <p className="mt-1 text-[14px] font-semibold leading-[1.45] text-[#171410]">{title}</p>
                </div>
                {i < 2 && <span aria-hidden="true" className="hidden text-[18px] text-[#c9bda6] sm:block">›</span>}
              </div>
            ))}
          </div>
        </Reveal>

        {/* Why this problem */}
        <Reveal className="mt-16 sm:mt-20">
          <SectionLabel>Why this problem?</SectionLabel>
          <SectionTitle>Auditing the legacy live classroom</SectionTitle>
          <h3 className="mt-10 text-[18px] font-semibold tracking-[-0.01em] text-[#171410]">
            #1 Friction across three incompatible classroom roles
          </h3>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {stickyNotes.map((note) => (
              <figure
                key={note.quote}
                className={`rounded-md p-5 shadow-[0_10px_28px_rgba(23,20,16,0.10)] ${note.rotate}`}
                style={{ background: note.bg }}
              >
                <figcaption className="flex items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-full bg-[#171410]/10 text-[11px] font-bold text-[#171410]">
                    {note.role.charAt(0)}
                  </span>
                  <span className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#171410]/70">
                    {note.role}
                  </span>
                </figcaption>
                <blockquote className="mt-3 text-[14px] leading-[1.65] text-[#3d372c]">
                  {note.quote}
                </blockquote>
              </figure>
            ))}
          </div>
          <h3 className="mt-12 text-[18px] font-semibold tracking-[-0.01em] text-[#171410]">
            #2 The legacy classroom UI failed human cognition in 5 ways
          </h3>
          <ol className="mt-6 divide-y divide-[#e3dacb] border-y border-[#e3dacb]">
            {frictions.map(([title, body], i) => (
              <li key={title} className="flex gap-4 py-4 sm:gap-6">
                <span className="text-[13px] font-bold" style={{ color: GREEN }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <p className="text-[15px] font-semibold text-[#171410]">{title}</p>
                  <p className="mt-1 max-w-[680px] text-[14px] leading-[1.65] text-[#6f675a]">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>

        {/* Opportunity + Solution */}
        <Reveal className="mt-16 sm:mt-20">
          <SectionLabel>Opportunity</SectionLabel>
          <SectionTitle>
            How might we separate social energy from academic doubts — without
            adding interface bloat?
          </SectionTitle>
          <Body>
            Distraction-free focus meets bandwidth resilience: accelerate
            Teacher 2 triage with AI, and keep rural students streaming
            smoothly, in one calm classroom.
          </Body>
        </Reveal>

        <Reveal className="mt-16 sm:mt-20">
          <SectionLabel>Solution</SectionLabel>
          <SectionTitle>
            A decoupled 3-tab classroom, engineered for calm focus.
          </SectionTitle>
          <Body>
            Rather than patching an unmoderated single chat feed, the live
            player is restructured into three dedicated cognitive modes —
            underpinned by one-tap 360p streaming.
          </Body>
          <div className="mt-10 rounded-[24px] border border-[#e3dacb] bg-[#efe8da] px-4 py-10 sm:px-8">
            <ClassroomMockup />
            <p className="mx-auto mt-6 max-w-[560px] text-center text-[13px] leading-[1.6] text-[#6f675a]">
              Redesigned mobile live classroom — Teacher Inbox active, doubt
              queue with photo attachment and Teacher 2's verified answer.
            </p>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {solutionCards.map(([title, body]) => (
              <div key={title} className="rounded-2xl border border-[#e3dacb] bg-white/70 p-5">
                <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#171410]">{title}</h3>
                <p className="mt-2 text-[14px] leading-[1.65] text-[#6f675a]">{body}</p>
              </div>
            ))}
          </div>
        </Reveal>

        {/* Core Flows */}
        <Reveal className="mt-16 sm:mt-20">
          <SectionLabel>Core Flows</SectionLabel>
          <SectionTitle>
            Interaction walkthrough across the 4 key learning moments.
          </SectionTitle>
          <div className="mt-10 space-y-12">
            {flows.map((flow, i) => (
              <div
                key={flow.title}
                className={`grid items-center gap-6 md:grid-cols-2 md:gap-10 ${i % 2 === 1 ? "md:[&>*:first-child]:order-2" : ""}`}
              >
                <div>
                  <p className="text-[13px] font-bold" style={{ color: GREEN }}>
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-1 text-[20px] font-semibold tracking-[-0.01em] text-[#171410]">
                    {flow.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-[1.7] text-[#6f675a]">{flow.body}</p>
                  <ul className="mt-3 space-y-1.5">
                    {flow.points.map((point) => (
                      <li key={point} className="flex items-center gap-2 text-[13px] font-medium text-[#171410]">
                        <span className="size-1.5 rounded-full" style={{ background: GREEN }} />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
                <FlowScreen kind={flow.screen} />
              </div>
            ))}
          </div>
        </Reveal>

        {/* Research */}
        <Reveal className="mt-16 sm:mt-20">
          <SectionLabel>Research</SectionLabel>
          <SectionTitle>How I uncovered the real classroom problems</SectionTitle>
          <Body>
            Before touching a pixel, I printed the complete legacy interface
            and audited it across 19 physical sheets — marking every
            breakdown in hierarchy, input mechanics and feedback loops. Two
            personas carried the findings: Prothom Das Turjo, the urban
            achiever who would not ask in a 1,000-person chat, and Zayed Bin
            Aslam, the rural learner on prepaid 3G whose flow state shattered
            with every buffer freeze.
          </Body>
          <h3 className="mt-10 text-[18px] font-semibold tracking-[-0.01em] text-[#171410]">
            Interesting insights
          </h3>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {insights.map(([title, body]) => (
              <div key={title} className="rounded-2xl border border-[#e3dacb] bg-white/70 p-5">
                <h4 className="text-[15px] font-semibold leading-[1.4] text-[#171410]">{title}</h4>
                <p className="mt-2 text-[14px] leading-[1.65] text-[#6f675a]">{body}</p>
              </div>
            ))}
          </div>
        </Reveal>

        {/* User Validation */}
        <Reveal className="mt-16 sm:mt-20">
          <SectionLabel>User Validation</SectionLabel>
          <SectionTitle>Testing layout A against layout B, with real students.</SectionTitle>
          <Body>
            An unmoderated A/B study compared the unified live chat overlay
            (Layout A) against the 3-tab segmented player (Layout B). 78%
            chose Layout B — “minimal cognitive load, familiar pattern, and
            intuitive interaction.” Splitting one overloaded feed into three
            familiar tabs cuts decision latency and isolates academic focus.
          </Body>
        </Reveal>

        {/* Design Decisions */}
        <Reveal className="mt-16 sm:mt-20">
          <SectionLabel>Design Decisions</SectionLabel>
          <SectionTitle>
            Every pixel engineered with psychology, business ROI, and
            ergonomics.
          </SectionTitle>
          <div className="mt-8 space-y-4">
            {decisions.map(([title, body]) => (
              <div key={title} className="rounded-2xl border border-[#e3dacb] bg-white/70 p-5 sm:p-6">
                <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#171410]">{title}</h3>
                <p className="mt-2 max-w-[760px] text-[14px] leading-[1.65] text-[#6f675a]">{body}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 rounded-2xl bg-[#131c2e] p-6 sm:p-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">
              The core trade-off
            </p>
            <p className="mt-3 max-w-[760px] text-[18px] font-medium leading-[1.55] text-white sm:text-[20px]">
              “When bandwidth collapses, continuous audio sync and readable
              notes matter 10x more than 60fps HD video. Pedagogy always
              trumps pixels.”
            </p>
          </div>
        </Reveal>

        {/* Iteration */}
        <Reveal className="mt-16 sm:mt-20">
          <SectionLabel>Iteration</SectionLabel>
          <SectionTitle>Before / after — from one noisy pipe to three calm modes.</SectionTitle>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#e3dacb] bg-white/70 p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#fc373e]">Before</p>
              <div className="mt-4 space-y-2 text-[13px] text-[#6f675a]">
                {["🔥🔥🔥", "Assalamu alaikum sir", "ke ke acho??", "😂😂😂", "sir doubt chilo… (buried)"].map((line) => (
                  <p key={line} className="rounded-xl bg-[#f7f3ec] px-3 py-2">{line}</p>
                ))}
              </div>
              <p className="mt-4 text-[14px] leading-[1.65] text-[#6f675a]">
                One universal chat: doubts, greetings and spam in a single
                15 msg/sec river. Quizzes covered the whiteboard; 3G students
                froze out.
              </p>
            </div>
            <div className="rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4] p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: GREEN }}>
                After
              </p>
              <div className="mt-4 flex gap-1.5">
                <span className="flex-1 rounded-full py-2 text-center text-[12px] font-semibold text-white" style={{ background: GREEN }}>
                  Inbox (3)
                </span>
                <span className="flex-1 rounded-full bg-white py-2 text-center text-[12px] font-medium text-[#6f675a]">
                  Discussion
                </span>
                <span className="flex-1 rounded-full bg-white py-2 text-center text-[12px] font-medium text-[#6f675a]">
                  Quiz
                </span>
              </div>
              <p className="mt-4 text-[14px] leading-[1.65] text-[#3f4a42]">
                Doubts go private to Teacher 2, social energy gets its own
                sandbox, quizzes dock below the video — and 360p lock keeps
                rural students in class.
              </p>
            </div>
          </div>
        </Reveal>

        {/* Result */}
        <Reveal className="mt-16 sm:mt-20">
          <SectionLabel>Result</SectionLabel>
          <SectionTitle>What changed for students and teachers.</SectionTitle>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <figure className="rounded-2xl border border-[#e3dacb] bg-white/70 p-6">
              <blockquote className="text-[15px] leading-[1.7] text-[#3d372c]">
                “I can finally ask complex math problems without typing.
                Ekhon math er chobi tule pathano jay, type kora lagena — bhaiya
                class er majhe amr doubt er uttor diyeche.”
              </blockquote>
              <figcaption className="mt-4 text-[13px] font-medium text-[#a39a8b]">
                HSC Science student · Turjo cohort
              </figcaption>
            </figure>
            <figure className="rounded-2xl border border-[#e3dacb] bg-white/70 p-6">
              <blockquote className="text-[15px] leading-[1.7] text-[#3d372c]">
                “My live video doesn't freeze anymore on mobile data. Buffer
                korle 360p te diye shunte pari, class miss hoy na. Ar quiz
                ashle video bondho hoy na.”
              </blockquote>
              <figcaption className="mt-4 text-[13px] font-medium text-[#a39a8b]">
                HSC Admission student · Tangail
              </figcaption>
            </figure>
          </div>
        </Reveal>

        {/* Reflection */}
        <Reveal className="mt-16 sm:mt-20">
          <SectionLabel>Reflection</SectionLabel>
          <SectionTitle>
            What I learned designing for 10,000 simultaneous learners.
          </SectionTitle>
          <Body>
            Product design in an emerging market is psychology, constraint
            engineering and ruthless intentionality. AI assists, teachers
            validate — never let a model hallucinate unchecked inside an exam
            prep room. Respect low-end hardware: no heavy blurs over live
            video on budget Android. Next horizon: offline-first doubt
            queuing, so a photo question snapped during a 30-second signal
            drop auto-syncs on reconnect.
          </Body>
          <button
            type="button"
            onClick={onBack}
            className="mt-10 inline-flex cursor-pointer items-center gap-1.5 text-[14px] font-medium text-[#999999] transition-colors hover:text-[#171410]"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={15} strokeWidth={1.75} color="currentColor" />
            Back to Case Story
          </button>
        </Reveal>
      </main>
    </div>
  );
}
