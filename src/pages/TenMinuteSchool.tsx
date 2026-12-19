import { motion } from "framer-motion";
import TenMinuteSchoolCover from "@/components/Poster/TenMinuteSchoolCover";

type TenMinuteSchoolProps = {
  onBack: () => void;
  onPlayground: () => void;
  onBuild: () => void;
};

/* Exact tokens from SHORIF's Figma F2 CSS export (1852 × 23893 frame):
   bg #F4F3EF · main 1248 (pad 192/24) · inner 1200 · text column 880/904
   ink #1A1A19 · grey #6B6962/#6C6962 · green #00A63D · hairline #E3DFD6
   placeholder #E9E7DF, 1px dashed #D6D1C6, radius 8 — left EMPTY for media. */
const GREEN = "#00a63d";
const INK = "#1a1a19";
const GREY = "#6b6962";
const LABEL = "#6c6962";
const MONO = "'Geist Mono', monospace";
const ARCHIVO = "'Archivo', sans-serif";
const GEIST = "'Geist', sans-serif";

function Placeholder({
  pill,
  caption,
  dims,
  aspect,
  underline,
}: {
  pill: string;
  caption: string;
  dims: string;
  aspect: string;
  underline?: string;
}) {
  return (
    <div
      className={`relative flex w-full flex-col items-center justify-center gap-[10px] overflow-hidden rounded-[12px] border border-dashed border-[#d6d1c6] bg-[#e9e7df] px-5 py-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] text-center sm:px-7 ${aspect}`}
      role="img"
      aria-label={caption}
    >
      <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#b7b0a1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="2.5" />
        <circle cx="9" cy="10" r="1.8" />
        <path d="m4.5 18 4.8-4.8 3.2 3.2 3-3 4 4" />
      </svg>
      <span
        className="whitespace-nowrap rounded-[6px] bg-[#f9f8f5] px-[10px] py-1 text-[11px] leading-[16px] tracking-[0.04em] text-[#908c83]"
        style={{ fontFamily: MONO }}
      >
        {pill}
      </span>
      <p className="max-w-[822px] text-[15px] font-semibold leading-[22px] tracking-[-0.2px] sm:text-[16px] sm:leading-[24px]" style={{ color: "#4c4a44" }}>
        {caption}
      </p>
      <p className="whitespace-nowrap text-[11px] leading-[16px] tracking-[0.02em] text-[#a39d8f]" style={{ fontFamily: MONO }}>
        {dims}
      </p>
      {underline && (
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: underline }} />
      )}
    </div>
  );
}

function Label({ children }: { children: string }) {
  return (
    <p className="text-[18px] font-medium leading-[28px] tracking-[-0.36px]" style={{ color: LABEL }}>
      {children}
    </p>
  );
}

function H2({ children }: { children: string }) {
  return (
    <h2
      className="text-[26px] font-bold leading-[34px] tracking-[-1.6px] sm:text-[32px] sm:leading-[40px]"
      style={{ color: INK, fontFamily: ARCHIVO }}
    >
      {children}
    </h2>
  );
}

function Body({ children }: { children: string }) {
  return (
    <p className="text-[17px] font-medium leading-[28px] tracking-[-0.4px] sm:text-[20px] sm:leading-[32px]" style={{ color: LABEL }}>
      {children}
    </p>
  );
}

function Section({
  children,
  width = "max-w-[1040px]",
  className = "py-12",
}: {
  children: React.ReactNode;
  width?: string;
  className?: string;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
      className={`mx-auto flex w-full flex-col gap-4 ${width} ${className}`}
    >
      {children}
    </motion.section>
  );
}

function H3({ children }: { children: string }) {
  return (
    <h3
      className="text-[20px] font-bold leading-[28px] tracking-[-1.2px] sm:text-[24px]"
      style={{ color: INK, fontFamily: ARCHIVO }}
    >
      {children}
    </h3>
  );
}

/* ------------------------------- data ------------------------------ */

const meta = [
  ["Role", ["Product Designer"]],
  ["Timeline", ["January - February 2025"]],
  ["Team", ["Solo Designer"]],
  ["Skills", ["Product Design", "Product Strategy", "Prototyping"]],
] as const;

const overviewCols = [
  ["The 2-Teacher Model", "Teacher 1 delivers the whiteboard lecture on camera; Teacher 2 operates in the chat backend to resolve doubts live."],
  ["Cognitive Pollution", "Over 1,000 students in a single unmoderated chat feed flooded the stream with spam, burying genuine academic questions."],
  ["Bandwidth Disparity", "Rural students on fluctuating 3G had no manual resolution controls, causing unrecoverable buffering and lost concepts."],
] as const;

const outcomes = [
  ["faster doubt triage for Teacher 2", "3.2×"],
  ["reduce doubts buried chat floods", "92%"],
  ["Live class and quiz visibility on weak 3G.", "100%"],
  ["Satisfaction Rate from Post-survey", "9.8/10.0"],
] as const;

const chevrons = [
  ["Teacher 1 teaches live derivation", "#d7ebff", false],
  ["Single 15 msg/s chat & HD-locked 3G stream", "#ffe1e1", true],
  ["Teacher 2 hunts for buried doubts", "#d7ebff", false],
  ["92% doubts lost & 28% 3G churn", "#d7ebff", false],
] as const;

const stickyNotes = [
  {
    bg: "#ffe8a3", rotate: "rotate-[4deg]", captionRotate: "rotate-[3.5deg]", initial: "T",
    role: "Doubt solver", sub: "Teacher 2", subItalic: false,
    quote: "I’m scanning 15 messages a second of emojis and greetings trying to rescue real math doubts before Teacher 1 moves on.",
    caption: "Cognitive Overload",
  },
  {
    bg: "#bddffa", rotate: "rotate-[0.65deg]", captionRotate: "rotate-0", initial: "S",
    role: "Student", sub: "Introverted - persona 1", subItalic: true,
    quote: "I won’t ask my question in a 1,000-person spam chat - people will troll me, so I just stay quiet.",
    caption: "Social Anxiety & Self-Preservation",
  },
  {
    bg: "#ddfca1", rotate: "rotate-[-3.6deg]", captionRotate: "rotate-[-3.14deg]", initial: "S",
    role: "Student", sub: "Rural Ambition - persona 2", subItalic: true,
    quote: "Every time my 3G freezes for 15 seconds, I lose the whole derivation and have to wait 24 hours for the recording.",
    caption: "Doherty Threshold Broken (<400ms)",
  },
] as const;

const frictions = [
  ["01", "Chat Velocity Flood", "15 msg/sec", "Unmoderated greetings, memes, and emojis swallow real conceptual doubts in seconds before Teacher 2 can spot them."],
  ["02", "Zero Rich Input", "", "No photo capture or Drive upload forces students to type complex calculus and chemistry formulas in plain text—so they give up asking."],
  ["03", "Whiteboard-Blocking Polls", "", "Live quizzes pop directly over the video player, covering Teacher 1’s active derivations at the exact moment students need them."],
  ["04", "No Manual Quality / 10s Rewind", "360p", "HD-locked streams with no manual 360p fallback or 10-second rewind turn minor rural 3G drops into unrecoverable dropouts."],
  ["05", "No Instant Doubt Fallback", "", "When Teacher 2’s queue backs up during dense proofs, students wait helplessly with zero conceptual hints to stay on track."],
] as const;

const opportunityCols = [
  ["Cognitive Segregation", "Separating private 1-on-1 teacher inquiries from the public community discussion feed."],
  ["Bandwidth Autonomy", "Manual 360p video downscaling and a 5-second quick seek buffer for instant playback."],
  ["In-Stream AI Copilot", "Empowering both Teacher 2 and students with GPT-4.0 instant doubt assistance during peak spikes."],
] as const;

const solutionCols = [
  ["01", "· Teacher Inbox", "AI Mode + Photo Upload"],
  ["02", "· Discussion Box", "Self-Only Chat + Admin Toggle"],
  ["03", "· Video Player", "Live Seek + Quality Selector"],
  ["04", "· Poll Tab", "Compact Bottom-Sheet Poll"],
] as const;

const flows = [
  {
    pill: "01 · TEACHER INBOX · IMAGE / VIDEO",
    caption: "Zoomed Teacher Inbox crop showing the AI Mode button + upgraded image upload UI",
    label: "01 · TEACHER INBOX",
    sub: "Delayed replies & typing friction → AI Mode + Photo Snap",
    title: "On-Demand AI Mode & Upgraded Upload",
    body: "Students snap handwritten math problems easily and tap AI Mode for instant help whenever Teacher 2’s replies lag.",
  },
  {
    pill: "02 · DISCUSSION BOX · IMAGE / VIDEO",
    caption: "Mini split visual: Student View (Calm) ↔ Admin Panel Toggle [ Self-Only ● | Everyone ]",
    label: "02 · DISCUSSION BOX",
    sub: "15 msg/sec spam → Teacher-Controlled Visibility",
    title: "Self-Only Chat with Admin Toggle",
    body: "Students see only their own messages by default, while Teacher 1 toggles Everyone visibility from the Admin Panel anytime.",
  },
  {
    pill: "03 · LIVE VIDEO PLAYER · IMAGE / VIDEO",
    caption: "Zoomed player HUD highlighting ⏪ / ⏩ seek controls + manual quality menu",
    label: "03 · LIVE VIDEO PLAYER",
    sub: "Unrecoverable 3G freezes → Playback & Quality Control",
    title: "Live Seek & Manual Quality Switcher",
    body: "Backward/forward live playback and manual resolution switching keep rural 3G students synced—no 24-hour wait for recordings.",
  },
  {
    pill: "04 · LIVE POLLS · IMAGE / VIDEO",
    caption: "Before (screen blocked) → After (compact sheet + visible whiteboard) comparison",
    label: "04 · LIVE POLLS",
    sub: "Fullscreen takeover → Compact Bottom Sheet",
    title: "Non-Blocking Poll Sheet",
    body: "Stays inside the Poll tab and opens as a compact bottom sheet, keeping Teacher 1’s whiteboard 100% visible.",
  },
] as const;

const auditSheets = [
  ["SHEET 02 / 19", "Chat Flood", "15 msg/sec buries doubts before Teacher 2 sees them."],
  ["SHEET 06 / 19", "No Photo Input", "Students can’t type math or Bangla formulas."],
  ["SHEET 10 / 19", "Blocking Polls", "Fullscreen modal covers Teacher 1’s board."],
  ["SHEET 14 / 19", "Locked HD Stream", "No 360p or live seek breaks 3G sessions."],
] as const;

const personas = [
  {
    badge: "Silent Achiever", badgeBg: "#d4fde5", name: "Prothom Das Turjo · 17, Chittagong",
    bullets: ["• High-speed Wi-Fi, prepping for HSC / BUET", "• Avoids 1,000-person spam chat for fear of trolling"],
    needs: "Needs: Private inbox, photo upload & AI fallback",
  },
  {
    badge: "Rural Fighter", badgeBg: "#d7ebff", name: "Zayed Bin Aslam · 17, Tangail",
    bullets: ["• Budget Android on prepaid 3G data", "• Buffers on 1080p; loses the thread mid-derivation"],
    needs: "Needs: Manual 360p, 5s seek & non-blocking polls",
  },
  {
    badge: "Live Moderator", badgeBg: "#eceae3", name: "Teacher 1 & Teacher 2 · Hosts",
    bullets: ["• Runs 1,000+ students in one live room", "• Can’t separate spam from real math doubts fast"],
    needs: "Needs: Admin chat-visibility toggle & clean queue",
  },
] as const;

const validationStats = [
  ["78%", "Preferred the 3-Tab Layout", "Cited minimal cognitive load & familiar navigation"],
  ["3.2×", "Faster Doubt Triage", "Clean inbox lets Teacher 2 spot real questions instantly"],
  ["100%", "Whiteboard Visibility", "Zero board blocking during timed live polls"],
] as const;

const decisions = [
  ["DECISION 01 · IMAGE / VIDEO", "Exit Confirmation Modal & 2-Second Emoji Rating UI", "Adding friction instead of removing it", "We usually cut extra steps, but leaving a live class shouldn’t be impulsive. Adding a gentle exit pause and a 2-second emoji rating trades a 1-tap exit for better retention and honest feedback."],
  ["DECISION 02 · IMAGE / VIDEO", "Teacher 1 Live Discussion Visibility Toggle UI", "Controllable chat over total silence", "Turning off the Discussion Box completely kills classroom energy. Letting Teacher 1 toggle visibility live trades permanent quiet for focus exactly when the lesson needs it."],
  ["DECISION 03 · IMAGE / VIDEO", "Opt-in Ask AI Backup Interaction in Teacher Inbox", "AI as a backup, not a replacement", "During exam prep, students trust human teachers over bots. Keeping Ask AI opt-in trades automatic replies for academic trust."],
  ["DECISION 04 · IMAGE / VIDEO", "Manual 360p Quality Switcher & Quick Rewind Controls", "Uninterrupted class over HD clarity", "Flawless 1080p breaks on rural 3G. Prioritizing manual quality control and quick rewind trades crisp pixels for staying synced with the teacher."],
] as const;

const iterations = [
  ["ASKING DOUBTS", "Asking Doubts", "Students asked doubts inside a single crowded chat feed, typing complex formulas while peer spam buried their questions.", "I separated doubts into a private Teacher Inbox with photo/Drive upload and an Ask AI fallback—chosen by 78% of tested students."],
  ["LIVE POLLS", "Live Polls", "Full-screen quiz pop-ups covered the entire video player, hiding Teacher 1’s whiteboard right when students needed it to answer.", "Moving polls into a compact bottom sheet (and slim landscape A–D bar) kept the whiteboard 100% visible while voting."],
  ["DISCUSSION BOX", "Discussion Box", "An always-public chat flooded with greetings and emojis, pulling serious learners away from live derivations.", "Defaulting to Self-Only visibility with a live Teacher 1 Admin toggle removed spam while keeping class energy controllable."],
  ["VIDEO PLAYER", "Video Player", "HD-locked streams froze on rural 3G with no rewind, forcing students to wait up to 24 hours for the recording.", "Adding manual quality switching (down to 360p) and 5-second live seek kept low-bandwidth students synced in real time."],
] as const;

/* ----------------------------- sections ---------------------------- */

function ResearchToReflection() {
  return (
    <>
      <Section>
        <Label>Research</Label>
        <H2>How I uncovered what was really breaking live classes.</H2>
        <Body>
          Before designing a single screen, I audited the existing player on paper, spoke with active 10MS students, and validated the problem before jumping to solutions.
        </Body>
        <p className="mt-4 text-[13px] leading-[20px] text-[#908c83]" style={{ fontFamily: MONO }}>
          01 · HEURISTIC SNAPSHOT
        </p>
        <p className="text-[17px] font-medium leading-[28px] sm:text-[19px] sm:leading-[30px]" style={{ color: LABEL }}>
          I printed out 19 screens of the legacy player (Scanned_20250213) and marked where students lost focus or dropped off. Four failure points kept repeating:
        </p>
        <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {auditSheets.map(([sheet, title, body]) => (
            <div key={sheet} className="flex flex-col gap-3">
              <Placeholder pill="AUDIT SHEET" caption={sheet} dims="206 × 260px · Drop media" aspect="aspect-[206/260]" />
              <div>
                <p className="text-[11px] leading-[16px] text-[#908c83]" style={{ fontFamily: MONO }}>{sheet}</p>
                <p className="mt-1.5 text-[19px] font-semibold leading-[25px] tracking-[-0.3px]" style={{ color: INK }}>{title}</p>
                <p className="mt-1 text-[15px] font-medium leading-[22px]" style={{ color: GREY }}>{body}</p>
              </div>
            </div>
          ))}
        </div>

        <h3 className="mt-10 text-[24px] font-bold leading-[32px] tracking-[-1.2px] sm:text-[28px] sm:leading-[36px]" style={{ color: INK, fontFamily: ARCHIVO }}>
          Interesting insights
        </h3>
        <p className="text-[17px] font-medium leading-[28px] sm:text-[19px] sm:leading-[30px]" style={{ color: LABEL }}>
          Auditing the UI showed what was broken—talking to real students showed who it hurt. The exact same live room served three completely different realities:
        </p>
        <p className="text-[12px] leading-[18px] text-[#908c83]" style={{ fontFamily: MONO }}>
          PROFILES FROM USER CONVERSATIONS
        </p>
        <div className="grid gap-5 md:grid-cols-3">
          {personas.map((persona) => (
            <article key={persona.badge} className="flex flex-col gap-[14px] rounded-[22px] border border-black/[0.04] bg-white px-[22px] py-6 shadow-[0_10px_30px_rgba(26,26,25,0.05)]">
              <span
                className="w-fit rounded-full px-3 py-[5px] text-[12px] font-bold leading-[16px]"
                style={{ background: persona.badgeBg, color: INK }}
              >
                {persona.badge}
              </span>
              <p className="text-[16px] font-bold leading-[23px]" style={{ color: INK }}>{persona.name}</p>
              <div className="flex flex-col gap-2">
                {persona.bullets.map((bullet) => (
                  <p key={bullet} className="text-[14px] font-medium leading-[21px]" style={{ color: GREY }}>{bullet}</p>
                ))}
              </div>
              <p className="mt-auto rounded-[12px] bg-[#f4f3ef] px-[14px] py-3 text-[13px] font-bold leading-[19px]" style={{ color: INK }}>
                {persona.needs}
              </p>
            </article>
          ))}
        </div>
      </Section>

      <Section>
        <Label>User Validation</Label>
        <H2>Testing the layout with real students.</H2>
        <Body>
          Having strong ideas wasn’t enough—I needed to know students felt the same. I ran a quick A/B test on Google Forms comparing the legacy single-feed pattern against the 3-tab model.
        </Body>
        <div className="mt-2 grid gap-5 md:grid-cols-3">
          {validationStats.map(([num, title, body]) => (
            <article key={title} className="flex flex-col gap-2 rounded-[22px] border border-black/[0.04] bg-white p-6 shadow-[0_10px_30px_rgba(26,26,25,0.05)]">
              <p className="text-[34px] font-bold leading-[38px] tracking-[-1.2px]" style={{ color: INK, fontFamily: ARCHIVO }}>{num}</p>
              <p className="text-[17px] font-bold leading-[24px]" style={{ color: INK }}>{title}</p>
              <p className="text-[14px] font-medium leading-[21px]" style={{ color: GREY }}>{body}</p>
            </article>
          ))}
        </div>
        <div className="grid gap-8 pt-2 md:grid-cols-2">
          <figure className="flex flex-col gap-2">
            <p className="text-[19px] font-medium leading-[26px]" style={{ color: INK }}>No more typing equations</p>
            <blockquote className="text-[16px] font-medium leading-[25px]" style={{ color: GREY }}>
              “Ekhon math er chobi tule pathano jay, type kora lagena... Bhaiya class er majhe amr doubt er uttor diyeche.”
            </blockquote>
            <figcaption className="text-[12px] leading-[18px] text-[#908c83]" style={{ fontFamily: MONO }}>
              — Turjo cohort · HSC Science
            </figcaption>
          </figure>
          <figure className="flex flex-col gap-2">
            <p className="text-[19px] font-medium leading-[26px]" style={{ color: INK }}>Smooth on 3G + clear board</p>
            <blockquote className="text-[16px] font-medium leading-[25px]" style={{ color: GREY }}>
              “Buffer korle 360p te diye shunte pari, class miss hoy na. Ar quiz ashle video bondho hoy na.”
            </blockquote>
            <figcaption className="text-[12px] leading-[18px] text-[#908c83]" style={{ fontFamily: MONO }}>
              — Zayed cohort · Tangail
            </figcaption>
          </figure>
        </div>
      </Section>

      <Section className="py-[72px]">
        <Label>Design Decisions &amp; Trade-offs</Label>
        <H2>What I chose—and what I intentionally gave up.</H2>
        <Body>
          Designing for thousands of live students—from city Wi-Fi to shaky rural 3G—meant every solution came with a trade-off I had to own.
        </Body>
        <div className="mt-6 grid gap-x-6 gap-y-12 md:grid-cols-2">
          {decisions.map(([pill, caption, title, body]) => (
            <article key={pill} className="flex flex-col gap-[14px]">
              <Placeholder pill={pill} caption={caption} dims="426 × 440px · Drop media" aspect="aspect-[426/440]" />
              <div className="flex flex-col gap-[6px]">
                <p className="text-[20px] font-medium leading-[28px]" style={{ color: INK }}>{title}</p>
                <p className="text-[16px] font-medium leading-[25px]" style={{ color: GREY }}>{body}</p>
              </div>
            </article>
          ))}
        </div>
      </Section>

      <Section>
        <Label>Iteration</Label>
        <H2>Refining the classroom through student feedback</H2>
        <Body>
          I tested early layouts with active 10MS students to evaluate focus, clarity, and how smoothly they could ask doubts without losing the lecture.
        </Body>
        {iterations.map(([group, name, before, after]) => (
          <div key={group} className="mt-6 flex flex-col gap-[14px]">
            <p className="text-[12px] leading-[18px] text-[#908c83]" style={{ fontFamily: MONO }}>{group}</p>
            <div className="grid gap-6 md:grid-cols-2">
              {[
                ["BEFORE · IMAGE / VIDEO", `${name} — Before`, "Before", before, "#ff2b3a"],
                ["AFTER · IMAGE / VIDEO", `${name} — After`, "After", after, GREEN],
              ].map(([pill, caption, heading, text, line]) => (
                <article key={pill} className="flex flex-col gap-[14px]">
                  <Placeholder pill={pill} caption={caption} dims="428 × 340px · Drop media" aspect="aspect-[428/340]" underline={line} />
                  <div className="flex flex-col gap-[6px]">
                    <p className="text-[20px] font-bold leading-[26px] tracking-[-0.8px]" style={{ color: INK, fontFamily: ARCHIVO }}>{heading}</p>
                    <p className="text-[16px] font-medium leading-[25px]" style={{ color: GREY }}>{text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ))}
      </Section>

      <Section>
        <Label>Result</Label>
        <H2>Creating a calmer, more reliable live classroom</H2>
        <Body>
          With the redesigned 3-tab classroom, students moved from a single chaotic feed to dedicated spaces for learning, discussion, and polls—without losing Teacher 1’s board or Teacher 2’s doubt queue.
        </Body>
        <div className="mt-2 grid gap-6 md:grid-cols-2">
          <article className="flex flex-col gap-3 rounded-[24px] border border-black/[0.04] bg-white p-[26px] shadow-[0_10px_30px_rgba(26,26,25,0.05)]">
            <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#d4fde5] text-[18px]">💚</span>
            <p className="text-[22px] font-bold leading-[28px] tracking-[-0.8px]" style={{ color: INK, fontFamily: ARCHIVO }}>78% preference rate</p>
            <p className="text-[16px] font-medium leading-[25px]" style={{ color: GREY }}>from student A/B usability testing (Layout B over legacy)</p>
          </article>
          <article className="flex flex-col gap-3 rounded-[24px] border border-black/[0.04] bg-white p-[26px] shadow-[0_10px_30px_rgba(26,26,25,0.05)]">
            <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#fff3c2] text-[18px]">⚡</span>
            <p className="text-[22px] font-bold leading-[28px] tracking-[-0.8px]" style={{ color: INK, fontFamily: ARCHIVO }}>3.2× faster triage · 100% visibility</p>
            <p className="text-[16px] font-medium leading-[25px]" style={{ color: GREY }}>Increased Teacher 2 triage speed by 3.2× with 100% whiteboard visibility during polls</p>
          </article>
        </div>
        <div className="flex items-center gap-5 py-3">
          <span aria-hidden="true" className="w-[3px] shrink-0 self-stretch" style={{ background: INK }} />
          <p className="text-[19px] font-medium leading-[30px] sm:text-[21px] sm:leading-[32px]" style={{ color: INK }}>
            I could see that these changes didn’t just tidy up the UI—they made live classes feel calmer and genuinely accessible, even on weak 3G.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <figure className="flex flex-col gap-[14px] rounded-[24px] border border-black/[0.04] bg-white p-[26px] shadow-[0_10px_30px_rgba(26,26,25,0.05)]">
            <span className="w-fit rounded-full bg-[#f4f3ef] px-[10px] py-1 text-[12px] font-medium leading-[16px]" style={{ color: INK }}>
              ❤️ Student Feedback
            </span>
            <blockquote className="text-[17px] font-medium leading-[26px]" style={{ color: GREY }}>
              “Now I can just snap a photo of my math problem instead of typing it out—this feels so much better. Bhaiya actually answered my doubt during class.”
            </blockquote>
            <figcaption className="mt-auto text-[14px] font-bold leading-[20px]" style={{ color: INK }}>
              — Turjo Cohort, HSC Science Student (Chittagong)
            </figcaption>
          </figure>
          <figure className="flex flex-col gap-[14px] rounded-[24px] border border-black/[0.04] bg-white p-[26px] shadow-[0_10px_30px_rgba(26,26,25,0.05)]">
            <span className="w-fit rounded-full bg-[#f4f3ef] px-[10px] py-1 text-[12px] font-medium leading-[16px]" style={{ color: INK }}>
              👍 Student Feedback
            </span>
            <blockquote className="text-[17px] font-medium leading-[26px]" style={{ color: GREY }}>
              “Whenever my data buffers, I just switch to 360p and keep listening without missing class—and polls don’t block the board anymore.”
            </blockquote>
            <figcaption className="mt-auto text-[14px] font-bold leading-[20px]" style={{ color: INK }}>
              — Zayed Cohort, HSC Admission Student (Tangail)
            </figcaption>
          </figure>
        </div>
      </Section>

      <Section className="pb-32 pt-[72px]">
        <Label>Reflection</Label>
        <H2>What designing for real students taught me</H2>
        <div className="mt-2 grid gap-9 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <p className="text-[21px] font-medium leading-[28px]" style={{ color: INK }}>Real constraints make better products.</p>
            <p className="text-[17px] font-medium leading-[26px]" style={{ color: GREY }}>
              Designing around shaky rural 3G and small Android screens forced simpler choices that improved the classroom for everyone.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-[21px] font-medium leading-[28px]" style={{ color: INK }}>Separation beats deletion.</p>
            <p className="text-[17px] font-medium leading-[26px]" style={{ color: GREY }}>
              Students didn’t want chat or polls removed—they just needed each moment in its own calm space.
            </p>
          </div>
        </div>
        <div className="mt-4 flex gap-5 py-3">
          <span aria-hidden="true" className="w-[3px] shrink-0 self-stretch" style={{ background: INK }} />
          <div className="flex flex-col gap-[6px]">
            <p className="text-[12px] leading-[18px] text-[#908c83]" style={{ fontFamily: MONO }}>WHAT I’D EXPLORE NEXT</p>
            <p className="text-[19px] font-medium leading-[30px] sm:text-[21px] sm:leading-[32px]" style={{ color: INK }}>
              Offline-first doubt queuing—letting students snap a math photo during a 3G drop and auto-send it once reconnected.
            </p>
          </div>
        </div>
      </Section>
    </>
  );
}

export default function TenMinuteSchool({ onBack, onPlayground, onBuild }: TenMinuteSchoolProps) {
  const navItems = [
    { label: "Work", active: true, onClick: onBack },
    { label: "About", active: false, onClick: onPlayground },
    { label: "Play", active: false, onClick: onBuild },
  ];
  return (
    <div
      className="relative min-h-screen w-full bg-[#f4f3ef] text-left"
      style={{ fontFamily: "'DM Sans', sans-serif" }}
    >
      {/* F2 pill nav: 353 × 49, rgba(231,227,220,.9), top 31, Work = black pill */}
      <header className="absolute left-1/2 top-[31px] z-20 -translate-x-1/2">
        <nav
          aria-label="Case study"
          className="flex items-center gap-1 rounded-full bg-[rgba(231,227,220,0.9)] p-2 backdrop-blur-md"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`h-[33px] rounded-[24px] px-5 text-[16px] font-medium leading-[25px] transition-colors ${
                item.active ? "bg-[#1a1a19] text-white" : "text-[#1a1a19] hover:bg-white/60"
              }`}
            >
              {item.label}
            </button>
          ))}
          <a
            href="/Turash_Ahsan_resume.pdf"
            target="_blank"
            rel="noreferrer"
            className="flex h-[33px] items-center rounded-[24px] px-5 text-[16px] font-medium leading-[25px] text-[#1a1a19] transition-colors hover:bg-white/60"
          >
            Resume
          </a>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[1440px] px-5 pt-[140px] sm:px-8 sm:pt-[192px]">
        {/* Hero — F2 container: gap 48, cover 1200 × 671, meta pad 0 156 */}
        <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-12 py-12">
          <div className="flex flex-col gap-4">
            <p
              className="text-[14px] uppercase leading-[20px] text-[rgba(46,65,80,0.584)] sm:text-[18px] sm:leading-[22px]"
              style={{ fontFamily: MONO }}
            >
              10 Minute School • Live Class Experience Redesign
            </p>
            <h1 className="text-[36px] font-medium leading-[42px] tracking-[-1.12px] text-[#2e4150] sm:text-[56px] sm:leading-[64px]">
              10 Minute School: Live Class UI Redesign
            </h1>
          </div>
          <div className="aspect-[1200/671] w-full overflow-hidden">
            <TenMinuteSchoolCover />
          </div>
          <div className="grid grid-cols-2 gap-9 lg:grid-cols-4 lg:px-[120px]">
            {meta.map(([label, values]) => (
              <div key={label} className="flex flex-col gap-2">
                <p
                  className="text-[18px] uppercase leading-[22px] text-[rgba(46,65,80,0.584)]"
                  style={{ fontFamily: MONO }}
                >
                  {label}
                </p>
                <div style={{ fontFamily: GEIST }}>
                  {values.map((value) => (
                    <p key={value} className="text-[18px] leading-[22px] text-[rgba(46,65,80,0.584)]">
                      {value}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Overview + Target Outcomes — 904 column */}
        <Section width="max-w-[1064px]">
          <p className="text-[20px] font-medium capitalize leading-[22px]" style={{ color: GREY }}>
            Overview
          </p>
          <h2 className="text-[26px] font-medium leading-[34px] tracking-[-0.64px] text-[#2e4150] sm:text-[32px] sm:leading-[38px]">
            Reimagining Bangladesh’s largest live classroom experience.
          </h2>
          <p className="text-[18px] leading-[22px] text-[rgba(46,65,80,0.584)]" style={{ fontFamily: GEIST }}>
            As a team of 3 product designers, our goal was to redesign the live class experience so students could focus on learning instead of fighting the interface—separating doubts from discussion, keeping polls off the whiteboard, and making playback work on weak 3G.
          </p>
          <div className="mt-4 grid gap-[50px] md:grid-cols-3">
            {overviewCols.map(([title, body]) => (
              <div key={title} className="flex flex-col gap-1">
                <p className="text-[19.2px] font-medium leading-[32px] tracking-[-0.424px] text-[#2e4150]">{title}</p>
                <p className="text-[18px] leading-[22px] text-[rgba(46,65,80,0.584)]" style={{ fontFamily: GEIST }}>
                  {body}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-[20px] font-medium leading-[32px] tracking-[-0.4px]" style={{ color: LABEL }}>
            Target Outcomes
          </p>
          <div className="grid gap-6 md:grid-cols-2">
            {outcomes.map(([label, num]) => (
              <article key={num} className="flex flex-col gap-2 rounded-[24px] border border-white/60 bg-white/50 px-7 py-6 shadow-[0_10px_30px_rgba(26,26,25,0.04)]">
                <p className="text-[18px] font-medium leading-[28px] tracking-[-0.32px]" style={{ color: LABEL }}>
                  {label}
                </p>
                <p
                  className="text-[28px] font-bold leading-[28px] tracking-[-1.2px]"
                  style={{ color: INK, fontFamily: ARCHIVO }}
                >
                  {num}
                </p>
              </article>
            ))}
          </div>
        </Section>

        {/* Problem */}
        <Section>
          <Label>Problem</Label>
          <H2>Chat spam buries doubts &amp; 3G buffering breaks live learning.</H2>
          <Body>
            In a 1,000-student live room, one unmoderated chat carried greetings, memes, doubts and quiz answers at 15 messages a second—while HD-locked video froze on rural 3G with no way to rewind. Students weren’t failing to learn; the classroom was failing to let them.
          </Body>
          <div className="mt-2">
            <div className="relative grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-0">
              {chevrons.map(([text, bg, hot], i) => (
                <div
                  key={text}
                  className={`relative flex min-h-[112px] items-center px-6 py-5 text-center text-[14px] font-bold leading-[20px] tracking-[-0.2px] sm:text-[15px] sm:leading-[22px] ${
                    i > 0 ? "lg:-ml-4 lg:pl-9" : ""
                  }`}
                  style={{
                    background: bg,
                    color: hot ? "#ca0008" : INK,
                    clipPath:
                      "polygon(0 0, calc(100% - 18px) 0, 100% 50%, calc(100% - 18px) 100%, 0 100%, 18px 50%)",
                  }}
                >
                  <span className="w-full">{text}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-center text-[14px] font-medium italic leading-[21px]" style={{ color: "#ca0008" }}>
              Continuity breaks here!
            </p>
          </div>
        </Section>

        {/* Why this problem? */}
        <Section>
          <Label>Why this problem?</Label>
          <H2>Auditing the legacy live classroom</H2>
          <Body>
            To better know the reasons behind this problem, my team and I audited the existing live player, mapped where the experience broke for each role, and validated the findings with real students.
          </Body>

          <div className="mt-6 flex flex-col gap-6">
            <H3>#1 Friction across three incompatible classroom roles</H3>
            <Body>
              I first consulted our PM, who closely interacts with Teacher 1, Teacher 2 and students every day. Three roles were sharing one stream—and each one’s needs were breaking the others’.
            </Body>
            <div className="grid justify-items-center gap-12 px-2 py-6 md:grid-cols-3 md:gap-8">
              {stickyNotes.map((note) => (
                <figure key={note.caption} className="flex w-full max-w-[320px] flex-col items-center gap-6">
                  <div
                    className={`relative flex min-h-[348px] w-full max-w-[300px] flex-col items-center gap-1 px-6 pb-7 pt-9 text-center shadow-[0_14px_34px_rgba(26,26,25,0.10)] ${note.rotate}`}
                    style={{ background: note.bg }}
                  >
                    <span aria-hidden="true" className="absolute left-1/2 top-3 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-black/15 shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)]" />
                    <span
                      aria-hidden="true"
                      className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-white/85 text-[27px] font-bold shadow-[inset_0_0_0_1px_rgba(26,26,25,0.06),0_4px_14px_rgba(26,26,25,0.08)]"
                      style={{ color: INK }}
                    >
                      {note.initial}
                    </span>
                    <p className="mt-3 text-[21px] font-bold leading-[28px] tracking-[-0.4px]" style={{ color: INK }}>
                      {note.role}
                    </p>
                    <p
                      className={`text-[14px] font-medium leading-[20px] tracking-[-0.36px] ${note.subItalic ? "italic" : ""}`}
                      style={{ color: LABEL }}
                    >
                      {note.sub}
                    </p>
                    <blockquote className="mt-3 text-[15.5px] font-medium leading-[23px] tracking-[-0.25px]" style={{ color: INK }}>
                      “{note.quote}”
                    </blockquote>
                  </div>
                  <figcaption
                    className={`text-center text-[14px] font-medium italic leading-[20px] tracking-[-0.36px] text-[#a8a8a8] ${note.captionRotate}`}
                  >
                    {note.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-6">
            <H3>#2 Excel, the primary tool, was unsuitable for labeling</H3>
            <Body>
              Reviewing existing Excel-based workflows, I identified five cognitive failures that made the legacy live classroom break under real student load:
            </Body>
            <div>
              {frictions.map(([num, title, pill, body], i) => (
                <article
                  key={num}
                  className={`flex gap-6 py-5 ${i < frictions.length - 1 ? "border-b border-[#e3dfd6]" : ""}`}
                >
                  <span className="pt-[2px] text-[14px] leading-[26px] text-[#908c83]" style={{ fontFamily: MONO }}>
                    {num}
                  </span>
                  <div className="flex flex-col gap-[6px]">
                    <div className="flex flex-wrap items-center gap-[10px]">
                      <p className="text-[19px] font-bold leading-[26px] tracking-[-0.35px]" style={{ color: INK }}>
                        {title}
                      </p>
                      {pill && (
                        <span
                          className="rounded-[6px] bg-[#ebe7df] px-[9px] py-[3px] text-[12px] leading-[16px] text-[#2e4150]"
                          style={{ fontFamily: MONO }}
                        >
                          {pill}
                        </span>
                      )}
                    </div>
                    <p className="text-[17px] font-medium leading-[26px] tracking-[-0.3px]" style={{ color: GREY }}>
                      {body}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-6">
            <H3>#3 Validating the problem before designing the solution</H3>
            <Body>
              Before sketching a single screen, I checked the diagnosis against cognitive laws and a quick A/B test with active students.
            </Body>
            <div className="grid gap-6 md:grid-cols-2">
              <article className="flex flex-col gap-4 rounded-[24px] border border-black/[0.04] bg-white p-7 shadow-[0_10px_30px_rgba(26,26,25,0.05)]">
                <span
                  className="w-fit rounded-[6px] bg-[#edf2f6] px-[10px] py-1 text-[11px] leading-[16px] text-[#2e4150]"
                  style={{ fontFamily: MONO }}
                >
                  COGNITIVE LAWS
                </span>
                <p className="text-[22px] font-bold leading-[28px] tracking-[-0.8px]" style={{ color: INK, fontFamily: ARCHIVO }}>
                  Hick-Hyman Law + Jakob’s Law
                </p>
                <p className="text-[16px] font-medium leading-[25px]" style={{ color: GREY }}>
                  Combining social banter, private doubts, and timed quizzes in one stream multiplies choice latency and mental load. Students already know tabbed patterns from every other app—separating Inbox, Discussion and Quiz into familiar tabs removes decisions instead of adding them.
                </p>
                <div className="mt-auto flex items-center justify-between gap-2 rounded-[14px] bg-[#f4f3ef] p-[14px]">
                  <div className="rounded-[8px] bg-[#ffe1e1] px-[11px] py-2">
                    <p className="text-[12px] font-bold leading-[16px]" style={{ color: INK }}>1 Chaotic Feed</p>
                    <p className="text-[11px] font-medium leading-[14px]" style={{ color: GREY }}>Cognitive overload</p>
                  </div>
                  <span aria-hidden="true" className="text-[16px] font-bold" style={{ color: INK }}>→</span>
                  <div className="flex items-center gap-[6px] rounded-[10px] bg-white px-[10px] py-[7px] text-[11px] font-medium">
                    <span className="rounded-[6px] px-[9px] py-1 font-bold text-white" style={{ background: GREEN }}>Inbox</span>
                    <span style={{ color: INK }}>Discussion</span>
                    <span style={{ color: INK }}>Quiz</span>
                  </div>
                </div>
              </article>
              <article className="flex flex-col gap-4 rounded-[24px] border border-black/[0.04] bg-white p-7 shadow-[0_10px_30px_rgba(26,26,25,0.05)]">
                <span
                  className="w-fit rounded-[6px] bg-[#d4fde5] px-[10px] py-1 text-[11px] leading-[16px] text-[#008234]"
                  style={{ fontFamily: MONO }}
                >
                  GOOGLE FORM A/B TEST
                </span>
                <p className="flex items-end gap-[10px]">
                  <span className="text-[36px] font-bold leading-[38px] tracking-[-1.2px]" style={{ color: INK, fontFamily: ARCHIVO }}>
                    78%
                  </span>
                  <span className="pb-1 text-[22px] font-bold leading-[30px] tracking-[-0.8px]" style={{ color: INK, fontFamily: ARCHIVO }}>
                    chose Layout B
                  </span>
                </p>
                <p className="text-[16px] font-medium leading-[25px]" style={{ color: GREY }}>
                  78% chose Layout B over the single-feed legacy pattern, directly validating the problem hypothesis:
                </p>
                <div className="flex flex-col gap-[6px]">
                  <div className="flex items-center justify-between text-[14px] leading-[18px]">
                    <span className="font-medium" style={{ color: GREY }}>Layout A · Single Feed</span>
                    <span className="font-bold" style={{ color: INK }}>22%</span>
                  </div>
                  <div className="h-[9px] overflow-hidden rounded-full bg-[#ebe7df]">
                    <div className="h-full w-[22%] rounded-full bg-[#eeb2ae]" />
                  </div>
                </div>
                <div className="flex flex-col gap-[6px]">
                  <div className="flex items-center justify-between text-[14px] leading-[18px]">
                    <span className="font-medium" style={{ color: GREY }}>Layout B · 3-Tab Model</span>
                    <span className="font-bold" style={{ color: INK }}>78%</span>
                  </div>
                  <div className="h-[9px] overflow-hidden rounded-full bg-[#ebe7df]">
                    <div className="h-full w-[78%] rounded-full" style={{ background: GREEN }} />
                  </div>
                </div>
                <blockquote className="mt-auto rounded-[10px] bg-[#f1faf6] px-[14px] py-3 text-[14px] font-medium leading-[21px]" style={{ color: INK }}>
                  “Minimal cognitive load, familiar pattern, intuitive interaction.”
                </blockquote>
              </article>
            </div>
          </div>
        </Section>

        {/* Opportunity */}
        <Section className="pb-[72px] pt-14">
          <Label>Opportunity</Label>
          <H2>Distraction-free focus meets bandwidth resilience.</H2>
          <Body>
            How might we design a live classroom environment that separates social camaraderie from academic rigor, accelerates doubt resolution, and stays watchable on weak 3G?
          </Body>
          <div className="mt-4 grid gap-7 md:grid-cols-3">
            {opportunityCols.map(([title, body]) => (
              <div key={title} className="flex flex-col gap-[6px]">
                <p className="text-[20px] font-medium leading-[28px]" style={{ color: INK }}>{title}</p>
                <p className="text-[16px] font-medium leading-[24px]" style={{ color: GREY }}>{body}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* Solution + Core Flows */}
        <Section className="pb-[72px] pt-16">
          <div className="flex flex-col gap-4">
            <Label>Solution</Label>
            <H2>Turning live classroom chaos into calm, controllable focus.</H2>
            <Body>
              Targeted upgrades across four core surfaces—keeping students focused, connected, and in control.
            </Body>
          </div>
          <div className="mt-6 flex flex-col gap-5">
            <Placeholder
              pill="HERO UI · IMAGE / VIDEO SLOT"
              caption="Redesigned Mobile Live Classroom UI (with 01–04 callout tags pointing directly to the UI)"
              dims="880 × 500px · Drop image or video"
              aspect="aspect-[880/500]"
            />
            <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
              {solutionCols.map(([num, where, title]) => (
                <div key={num} className="border-t border-[#e3dfd6] pt-3">
                  <p className="flex items-center gap-[6px] pt-2 text-[12px] leading-[16px] text-[#908c83]" style={{ fontFamily: MONO }}>
                    <span style={{ color: GREEN }}>{num}</span>
                    <span>{where}</span>
                  </p>
                  <p className="mt-1 text-[16px] font-bold leading-[22px] tracking-[-0.2px]" style={{ color: INK }}>{title}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-14 flex flex-col gap-10">
            <Label>Core Flows</Label>
            {flows.map((flow) => (
              <article key={flow.label} className="grid items-end gap-9 lg:grid-cols-[620px_1fr]">
                <Placeholder
                  pill={flow.pill}
                  caption={flow.caption}
                  dims="520 × 500px · Drop image or video"
                  aspect="aspect-[520/500]"
                />
                <div className="flex flex-col items-start gap-[10px] pb-2">
                  <p className="text-[12px] leading-[16px] text-[#908c83]" style={{ fontFamily: MONO }}>
                    {flow.label}
                  </p>
                  <p
                    className="rounded-[6px] bg-[#ebe7df] px-[10px] py-[5px] text-[11px] leading-[16px] text-[#2e4150]"
                    style={{ fontFamily: MONO }}
                  >
                    {flow.sub}
                  </p>
                  <p className="text-[22px] font-bold leading-[28px] tracking-[-0.8px]" style={{ color: INK, fontFamily: ARCHIVO }}>
                    {flow.title}
                  </p>
                  <p className="text-[16px] font-medium leading-[25px]" style={{ color: GREY }}>
                    {flow.body}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </Section>

        <ResearchToReflection />
      </main>
    </div>
  );
}
