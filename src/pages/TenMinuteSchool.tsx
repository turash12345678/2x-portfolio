import { motion } from "framer-motion";
import TenMinuteSchoolCover from "@/components/Poster/TenMinuteSchoolCover";

type TenMinuteSchoolProps = {
  onBack: () => void;
  onPlayground: () => void;
  onBuild: () => void;
};

const GREEN = "#26c163";
const INK = "#171410";
const GREY = "#6f675a";
const LABEL = "#a39a8b";
const BORDER = "#e3dacb";

/* ------------------------------------------------------------------ */
/*  F2 frame helpers — same-to-same with SHORIF's Figma F2 frame.     */
/*  Image/video spots stay EMPTY placeholders (he adds media later).  */
/* ------------------------------------------------------------------ */

function Placeholder({
  pill,
  caption,
  aspect = "aspect-[16/9]",
  ratio = "16:9",
  underline,
}: {
  pill: string;
  caption: string;
  aspect?: string;
  ratio?: string;
  underline?: string;
}) {
  return (
    <div
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-[14px] border bg-[#e9e2d6] px-5 py-8 text-center ${aspect}`}
      style={{ borderColor: BORDER }}
      role="img"
      aria-label={caption}
    >
      <span className="absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[#8a8071]">
        {pill}
      </span>
      <p className="max-w-[420px] text-[13px] font-medium leading-[1.55] text-[#5c5546]">
        {caption}
      </p>
      <p className="mt-2 text-[10px] tracking-[0.04em] text-[#a39a8b]">
        {ratio} · Drop image or video
      </p>
      {underline && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[3px]"
          style={{ background: underline }}
        />
      )}
    </div>
  );
}

function Label({ children }: { children: string }) {
  return (
    <p className="text-[12px] font-medium tracking-[0.02em]" style={{ color: LABEL }}>
      {children}
    </p>
  );
}

function H2({ children }: { children: string }) {
  return (
    <h2
      className="mt-2 max-w-[860px] text-[24px] font-semibold leading-[1.22] tracking-[-0.02em] sm:text-[28px] md:text-[30px]"
      style={{ color: INK }}
    >
      {children}
    </h2>
  );
}

function Body({ children }: { children: string }) {
  return (
    <p className="mt-3 max-w-[820px] text-[14px] leading-[1.65] sm:text-[15px]" style={{ color: GREY }}>
      {children}
    </p>
  );
}

function Section({
  children,
  className = "mt-20 sm:mt-24",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

function Cols3({ items }: { items: readonly (readonly [string, string])[] }) {
  return (
    <div className="mt-8 grid gap-6 md:grid-cols-3 md:gap-8">
      {items.map(([title, body]) => (
        <div key={title}>
          <h3 className="text-[15px] font-semibold tracking-[-0.01em] sm:text-[16px]" style={{ color: INK }}>
            {title}
          </h3>
          <p className="mt-1.5 text-[13.5px] leading-[1.65] sm:text-[14px]" style={{ color: GREY }}>
            {body}
          </p>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------- data ------------------------------ */

const meta = [
  ["ROLE", ["Product Designer"]],
  ["TIMELINE", ["January - February", "2025"]],
  ["TEAM", ["Solo Designer"]],
  ["SKILLS", ["Product Design", "Product Strategy", "Prototyping"]],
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
  ["Teacher 1 teaches live derivation", "#dbeafe", false],
  ["Single 15 msg/s chat & HD-locked 3G stream", "#fbcfe8", true],
  ["Teacher 2 hunts for buried doubts", "#dbeafe", false],
  ["92% doubts lost & 28% 3G churn", "#dbeafe", false],
] as const;

const stickyNotes = [
  {
    bg: "#fdf3c4", pin: "#2563eb", avatarBg: "#f9a8d4", initial: "T", rotate: "-rotate-2",
    role: "Doubt solver", sub: "Teacher 2",
    quote: "I’m scanning 15 messages a second of emojis and greetings trying to rescue real math doubts before Teacher 1 moves on.",
    caption: "Cognitive Overload",
  },
  {
    bg: "#dbeafe", pin: "#26c163", avatarBg: "#86efac", initial: "S", rotate: "rotate-0",
    role: "Student", sub: "Introverted - persona 1",
    quote: "I won’t ask my question in a 1,000-person spam chat - people will troll me, so I just stay quiet.",
    caption: "Social Anxiety & Self-Preservation",
  },
  {
    bg: "#dcfce7", pin: "#f59e0b", avatarBg: "#fde68a", initial: "S", rotate: "rotate-2",
    role: "Student", sub: "Rural Ambition - persona 2",
    quote: "Every time my 3G freezes for 15 seconds, I lose the whole derivation and have to wait 24 hours for the recording.",
    caption: "Connectivity Dropout",
  },
] as const;

const frictions = [
  ["01", "Chat Velocity Flood", "Unmoderated greetings, memes, and emojis swallow real conceptual doubts in seconds before Teacher 2 can spot them."],
  ["02", "Zero Rich Input", "No photo capture or Drive upload forces students to type complex calculus and chemistry formulas in plain text—so they give up asking."],
  ["03", "Whiteboard-Blocking Polls", "Live quizzes pop directly over the video player, covering Teacher 1’s active derivations at the exact moment students need them."],
  ["04", "No Manual Quality / 10s Rewind", "HD-locked streams with no manual 360p fallback or 10-second rewind turn minor rural 3G drops into unrecoverable dropouts."],
  ["05", "No Instant Doubt Fallback", "When Teacher 2’s queue backs up during dense proofs, students wait helplessly with zero conceptual hints to stay on track."],
] as const;

const opportunityCols = [
  ["Cognitive Segregation", "Separating private 1-on-1 teacher inquiries from the public community discussion feed."],
  ["Bandwidth Autonomy", "Manual 360p video downscaling and a 5-second quick seek buffer for instant playback."],
  ["In-Stream AI Copilot", "Empowering both Teacher 2 and students with GPT-4.0 instant doubt assistance during peak spikes."],
] as const;

const solutionCols = [
  ["01", "AI Mode + Photo Upload"],
  ["02", "Self-Only Chat + Admin Toggle"],
  ["03", "Live Seek + Quality Selector"],
  ["04", "Compact Bottom-Sheet Poll"],
] as const;

const flows = [
  {
    pill: "01 · Teacher Inbox",
    caption: "Zoomed Teacher Inbox crop showing the AI Mode button + uploaded image upload UI",
    label: "01 · TEACHER INBOX · AI MODE + PHOTO UPLOAD",
    title: "On-Demand AI Mode & Upgraded Upload",
    body: "Students snap handwritten math problems easily and tap AI Mode for instant help whenever Teacher 2’s replies lag.",
  },
  {
    pill: "02 · Discussion Feed",
    caption: "Filter split visual: Student View (Self) vs Admin Panel Toggle & Self-Only (Discussion)",
    label: "02 · DISCUSSION FEED · SELF-ONLY + ADMIN TOGGLE",
    title: "Self-Only Chat with Admin Toggle",
    body: "Students see only their own messages by default, while Teacher toggles Everyone visibility from the Admin Panel anytime.",
  },
  {
    pill: "03 · Player HUD",
    caption: "Zoomed player HUD highlighting 5s seek controls + manual quality menu",
    label: "03 · PLAYER HUD · PLAYBACK & QUALITY",
    title: "Live Seek & Manual Quality Switcher",
    body: "Rewind missed live playback and manual resolution switching keep rural 3G students synced—no 24-hour wait for recordings.",
  },
  {
    pill: "04 · Live Polls",
    caption: "Before (screen blocked) → After (compact sheet + visible whiteboard) comparison",
    label: "04 · LIVE POLLS",
    title: "Non-Blocking Poll Sheet",
    body: "Stays inside the Poll tab and opens as a compact bottom sheet, keeping Teacher 1’s whiteboard 100% visible.",
  },
] as const;

const auditSheets = [
  ["SHEET 02 / 19", "Chat Flood", "15 msg/sec buries doubts before Teacher 2 sees them."],
  ["SHEET 04 / 19", "No Photo Input", "Students can’t type math or Bangla formulas."],
  ["SHEET 10 / 19", "Blocking Polls", "Fullscreen modal covers Teacher 1’s board."],
  ["SHEET 16 / 19", "Locked HD Stream", "No 360p or live seek breaks 3G sessions."],
] as const;

const personas = [
  {
    badge: "Silent Achiever", badgeBg: GREEN, name: "Turjo · 17, Chattogram",
    bullets: ["High-speed Wi-Fi, prepping for HSC / BUET", "Avoids 1,000-person spam chat for fear of trolling"],
    needs: "Needs: Private inbox, photo upload & AI fallback",
  },
  {
    badge: "Rural Fighter", badgeBg: "#2563eb", name: "Zayed · 17, Tangail",
    bullets: ["Budget Android on prepaid 3G data", "Buffers on 1080p, loses the thread mid-derivation"],
    needs: "Needs: Manual 360p, 5s seek & non-blocking polls",
  },
  {
    badge: "Live Moderator", badgeBg: "#6f675a", name: "Teacher 1 & Teacher 2 · Hosts",
    bullets: ["Runs 1,000+ students in one live room", "Can’t separate spam from real math doubts fast"],
    needs: "Needs: Admin chat-visibility toggle & clean queue",
  },
] as const;

const validationStats = [
  ["78%", "Preferred the 3-Tab Layout", "Cited minimal cognitive load & familiar navigation"],
  ["3.2×", "Faster Doubt Triage", "Clean inbox lets Teacher 2 spot real questions instantly"],
  ["100%", "Whiteboard Visibility", "Zero board blocking during timed live polls"],
] as const;

const decisions = [
  {
    caption: "Exit Confirmation Modal & 2-Second Emoji Rating UI",
    title: "Adding friction instead of removing it",
    body: "We usually cut extra steps, but leaving a live class shouldn’t be impulsive. Adding a gentle exit pause and a 2-second emoji rating trades a 1-tap exit for better retention and honest feedback.",
  },
  {
    caption: "Teacher 1 Live Discussion Visibility Toggle UI",
    title: "Controllable chat over total silence",
    body: "Turning off the Discussion Box completely kills classroom energy. Letting Teacher 1 toggle visibility live trades permanent quiet for focus exactly when the lesson needs it.",
  },
  {
    caption: "Opt-in Ask AI Interaction in Teacher Inbox",
    title: "AI as a backup, not a replacement",
    body: "During exam prep, students trust human teachers over bots. Keeping Ask AI opt-in trades automated replies for academic trust.",
  },
  {
    caption: "Manual 360p Quality Selector & Quick Rewind Controls",
    title: "Uninterrupted class over HD clarity",
    body: "Flawless 1080p breaks on rural 3G. Prioritizing manual quality control and quick rewind trades crisp pixels for staying synced with the teacher.",
  },
] as const;

const iterations = [
  {
    label: "ASKING DOUBTS", group: "Asking Doubts",
    before: "Students solved doubts inside a single crowded chat feed, typing complex formulas while peer spam buried their questions.",
    after: "Segmented doubts into a private Teacher Inbox with photo/file upload and an Ask AI fallback—chosen by 78% of tested students.",
  },
  {
    label: "LIVE POLLS", group: "Live Polls",
    before: "Full-screen quiz pop-ups covered the entire video player, hiding Teacher 1’s whiteboard right when students needed it to answer.",
    after: "Moving polls into a compact bottom sheet keeps the whiteboard 100% visible while voting.",
  },
  {
    label: "DISCUSSION BOX", group: "Discussion Box",
    before: "An endless public chat flooded with greetings and emojis, pulling serious learners away from live derivations.",
    after: "Defaulting to Self-Only visibility with a live Teacher 1 Admin Toggle removed spam while keeping class energy controllable.",
  },
  {
    label: "VIDEO PLAYER", group: "Video Player",
    before: "HD-locked streams froze on rural 3G with no rewind, forcing students to wait up to 24 hours for the recording.",
    after: "Adding manual quality switching (down to 360p) and 5-second live seek kept low-bandwidth students synced in real time.",
  },
] as const;

/* ------- Research → Reflection (appears twice in the F2 frame) ------- */

function ResearchToReflection() {
  return (
    <>
      {/* Research */}
      <Section>
        <Label>Research</Label>
        <H2>How I uncovered what was really breaking live classes.</H2>
        <Body>
          Before designing a single screen, I audited the existing player on
          paper, spoke with active 10MS students, and tested my layout
          direction to make sure every fix solved a real pain point.
        </Body>
        <p className="mt-10 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: LABEL }}>
          01 · Audit Snapshot
        </p>
        <Body>
          I printed out 19 screens of the legacy player (Scanned_20250310) and
          marked where students lost focus or dropped off.
        </Body>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {auditSheets.map(([sheet, title, body]) => (
            <div key={sheet}>
              <Placeholder
                pill="Audit Sheet"
                caption={sheet}
                aspect="aspect-[3/4]"
                ratio="3:4"
              />
              <h3 className="mt-3 text-[14px] font-semibold" style={{ color: INK }}>{title}</h3>
              <p className="mt-1 text-[13px] leading-[1.6]" style={{ color: GREY }}>{body}</p>
            </div>
          ))}
        </div>

        <h3 className="mt-14 text-[19px] font-semibold tracking-[-0.01em] sm:text-[20px]" style={{ color: INK }}>
          Interesting insights
        </h3>
        <Body>
          Auditing the UI showed what was broken—talking to real students
          showed who it hurt. The exact same live room serves three very
          different realities.
        </Body>
        <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: LABEL }}>
          Profiles from user conversations
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {personas.map((persona) => (
            <div
              key={persona.badge}
              className="flex flex-col rounded-[14px] border bg-white/80 p-5"
              style={{ borderColor: BORDER }}
            >
              <span
                className="w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold text-white"
                style={{ background: persona.badgeBg }}
              >
                {persona.badge}
              </span>
              <p className="mt-3 text-[15px] font-semibold" style={{ color: INK }}>{persona.name}</p>
              <ul className="mt-2 space-y-1.5">
                {persona.bullets.map((bullet) => (
                  <li key={bullet} className="text-[13.5px] leading-[1.6]" style={{ color: GREY }}>
                    • {bullet}
                  </li>
                ))}
              </ul>
              <p className="mt-4 rounded-[10px] bg-[#efe8da] px-3 py-2.5 text-[13px] font-medium leading-[1.55]" style={{ color: INK }}>
                {persona.needs}
              </p>
            </div>
          ))}
        </div>
      </Section>

      {/* User Validation */}
      <Section>
        <Label>User Validation</Label>
        <H2>Testing the layout with real students.</H2>
        <Body>
          Having strong ideas wasn’t enough—I needed to know students felt the
          same. I ran a quick A/B test on Google Forms comparing the legacy
          single feed (Layout A) against the 3-tab classroom (Layout B).
        </Body>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {validationStats.map(([num, title, body]) => (
            <div key={title} className="rounded-[14px] border bg-white/80 p-5" style={{ borderColor: BORDER }}>
              <p className="text-[30px] font-semibold leading-none tracking-[-0.02em]" style={{ color: INK }}>{num}</p>
              <p className="mt-2.5 text-[14px] font-semibold" style={{ color: INK }}>{title}</p>
              <p className="mt-1 text-[13px] leading-[1.6]" style={{ color: GREY }}>{body}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          <figure>
            <p className="text-[15px] font-semibold" style={{ color: INK }}>No more typing equations</p>
            <blockquote className="mt-2 text-[14.5px] italic leading-[1.7]" style={{ color: GREY }}>
              “Ekhon math er chobi tule pathano jay, type kora lagena—eta shotti
              onek bhalo hoyeche. Bhaiya class er majhe amr doubt er uttor
              diyeche.”
            </blockquote>
            <figcaption className="mt-2 text-[13px]" style={{ color: LABEL }}>
              - Turjo · HSC, Chattogram
            </figcaption>
          </figure>
          <figure>
            <p className="text-[15px] font-semibold" style={{ color: INK }}>Smooth on 3G + clear board</p>
            <blockquote className="mt-2 text-[14.5px] italic leading-[1.7]" style={{ color: GREY }}>
              “Buffer korle 360p te diye shunte pari, class miss hoy na. Ar quiz
              ashle video bondho hoy na.”
            </blockquote>
            <figcaption className="mt-2 text-[13px]" style={{ color: LABEL }}>
              - Zayed · Tangail
            </figcaption>
          </figure>
        </div>
      </Section>

      {/* Design Decisions & Trade-offs */}
      <Section>
        <Label>Design Decisions &amp; Trade-offs</Label>
        <H2>What I chose—and what I intentionally gave up.</H2>
        <Body>
          Designing for thousands of live students—from city Wi-Fi to shaky
          rural 3G—meant every solution came with a trade-off.
        </Body>
        <div className="mt-8 grid gap-x-6 gap-y-10 md:grid-cols-2">
          {decisions.map((decision) => (
            <div key={decision.title}>
              <Placeholder
                pill="Design Decision"
                caption={decision.caption}
                aspect="aspect-[4/3]"
                ratio="4:3"
              />
              <h3 className="mt-4 text-[16px] font-semibold tracking-[-0.01em]" style={{ color: INK }}>
                {decision.title}
              </h3>
              <p className="mt-1.5 text-[14px] leading-[1.65]" style={{ color: GREY }}>
                {decision.body}
              </p>
            </div>
          ))}
        </div>
      </Section>

      {/* Iteration */}
      <Section>
        <Label>Iteration</Label>
        <H2>Refining the classroom through student feedback</H2>
        <Body>
          I tested early layouts with active 10MS students to evaluate focus,
          clarity, and how smoothly they could ask doubts during a live
          lecture.
        </Body>
        <div className="mt-10 space-y-14">
          {iterations.map((item) => (
            <div key={item.label}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: LABEL }}>
                {item.label}
              </p>
              <div className="mt-4 grid gap-6 md:grid-cols-2">
                <div>
                  <Placeholder
                    pill="Before"
                    caption={`${item.group} — Before`}
                    aspect="aspect-[4/3]"
                    ratio="4:3"
                    underline="#fc373e"
                  />
                  <p className="mt-3 text-[14px] font-semibold" style={{ color: INK }}>Before</p>
                  <p className="mt-1 text-[14px] leading-[1.65]" style={{ color: GREY }}>{item.before}</p>
                </div>
                <div>
                  <Placeholder
                    pill="After"
                    caption={`${item.group} — After`}
                    aspect="aspect-[4/3]"
                    ratio="4:3"
                    underline={GREEN}
                  />
                  <p className="mt-3 text-[14px] font-semibold" style={{ color: INK }}>After</p>
                  <p className="mt-1 text-[14px] leading-[1.65]" style={{ color: GREY }}>{item.after}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Result */}
      <Section>
        <Label>Result</Label>
        <H2>Creating a calmer, more reliable live classroom</H2>
        <Body>
          With the redesigned 3-tab classroom, students moved from a single
          chaotic feed to dedicated spaces for learning, doubts, and polls.
          Testing the new flow with active 10MS learners validated clear gains
          in focus, speed, and rural reliability.
        </Body>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-[14px] border bg-white/80 p-5" style={{ borderColor: BORDER }}>
            <span aria-hidden="true" className="text-[18px]" style={{ color: GREEN }}>♥</span>
            <p className="mt-2 text-[16px] font-semibold" style={{ color: INK }}>78% preference rate</p>
            <p className="mt-1 text-[13.5px] leading-[1.6]" style={{ color: GREY }}>
              from student A/B usability testing (Layout B over legacy)
            </p>
          </div>
          <div className="rounded-[14px] border bg-white/80 p-5" style={{ borderColor: BORDER }}>
            <span aria-hidden="true" className="text-[18px] text-[#f59e0b]">⚡</span>
            <p className="mt-2 text-[16px] font-semibold" style={{ color: INK }}>
              3.2× faster triage · 100% visibility
            </p>
            <p className="mt-1 text-[13.5px] leading-[1.6]" style={{ color: GREY }}>
              Increased Teacher 2 triage speed by 3.2× with 100% whiteboard
              visibility during polls.
            </p>
          </div>
        </div>
        <blockquote
          className="mt-10 border-l-2 pl-5 text-[18px] font-medium leading-[1.55] sm:text-[20px]"
          style={{ borderColor: INK, color: INK }}
        >
          I could see that these changes didn’t just tidy up the UI—they made
          live classes feel calmer and genuinely accessible across Bangladesh.
        </blockquote>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {[
            {
              quote: "“Now I can just snap a photo of my math problem instead of typing it out—this feels so much better. Bhaiya actually answered my doubt right in the middle of class.”",
              by: "— Turjo, HSC Science Student (Chittagong)",
            },
            {
              quote: "“Whenever my data buffers, I just switch to 360p and keep listening without missing class—and polls don’t block the video anymore!”",
              by: "— Zayed, HSC Admission Student (Tangail)",
            },
          ].map((item) => (
            <figure key={item.by} className="rounded-[14px] border bg-white/80 p-5" style={{ borderColor: BORDER }}>
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: LABEL }}>
                <span className="size-1.5 rounded-full" style={{ background: GREEN }} />
                Student Feedback
              </p>
              <blockquote className="mt-3 text-[14.5px] leading-[1.7]" style={{ color: "#3d372c" }}>
                {item.quote}
              </blockquote>
              <figcaption className="mt-3 text-[13px]" style={{ color: LABEL }}>{item.by}</figcaption>
            </figure>
          ))}
        </div>
      </Section>

      {/* Reflection */}
      <Section>
        <Label>Reflection</Label>
        <H2>What designing for real students taught me</H2>
        <div className="mt-8 grid gap-6 md:grid-cols-2 md:gap-8">
          <div>
            <h3 className="text-[15px] font-semibold sm:text-[16px]" style={{ color: INK }}>
              Real constraints make better products.
            </h3>
            <p className="mt-1.5 text-[14px] leading-[1.65]" style={{ color: GREY }}>
              Designing around shaky rural 3G and small Android screens forced
              simpler choices that improved the classroom for city Wi-Fi users
              too.
            </p>
          </div>
          <div>
            <h3 className="text-[15px] font-semibold sm:text-[16px]" style={{ color: INK }}>
              Separation beats deletion.
            </h3>
            <p className="mt-1.5 text-[14px] leading-[1.65]" style={{ color: GREY }}>
              Students didn’t want chat or polls removed—they just needed each
              moment in its own calm space.
            </p>
          </div>
        </div>
        <p className="mt-12 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: LABEL }}>
          What I’d explore next
        </p>
        <p
          className="mt-3 border-l-2 pl-5 text-[15px] leading-[1.65] sm:text-[16px]"
          style={{ borderColor: INK, color: "#3d372c" }}
        >
          Offline-first doubt queuing—letting students snap a math photo during
          a 3G drop and auto-send it once reconnected.
        </p>
      </Section>
    </>
  );
}

/* ------------------------------ main ------------------------------- */

/**
 * 10 Minute School case study — SHORIF's Figma F2 frame (node 644:1669)
 * developed same-to-same: centered pill nav, centered eyebrow, one-line
 * H1, main cover, meta row, then the frame's sections in order with its
 * exact copy. Image/video spots are empty placeholders for him to fill.
 * The frame repeats Research → Reflection at the bottom; kept as-is.
 */
export default function TenMinuteSchool({
  onBack,
  onPlayground,
  onBuild,
}: TenMinuteSchoolProps) {
  return (
    <div className="min-h-screen bg-[#f7f3ec] pb-24 sm:pb-28" style={{ fontFamily: "Inter, sans-serif" }}>
      {/* F2 top nav — centered floating pill */}
      <header className="flex justify-center px-4 pt-5">
        <nav
          aria-label="Case study"
          className="flex items-center gap-1 rounded-full border bg-white/90 p-1 shadow-[0_6px_24px_rgba(23,20,16,0.06)]"
          style={{ borderColor: BORDER }}
        >
          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer rounded-full bg-[#171410] px-4 py-1.5 text-[13px] font-medium text-white"
          >
            Work
          </button>
          <button
            type="button"
            onClick={onPlayground}
            className="cursor-pointer rounded-full px-4 py-1.5 text-[13px] font-medium text-[#3d372c] transition-colors hover:bg-[#efe8da]"
          >
            About
          </button>
          <button
            type="button"
            onClick={onBuild}
            className="cursor-pointer rounded-full px-4 py-1.5 text-[13px] font-medium text-[#3d372c] transition-colors hover:bg-[#efe8da]"
          >
            Play
          </button>
          <a
            href="/Turash_Ahsan_resume.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full px-4 py-1.5 text-[13px] font-medium text-[#3d372c] transition-colors hover:bg-[#efe8da]"
          >
            Resume
          </a>
        </nav>
      </header>

      <main className="mx-auto w-[92%] max-w-[1220px] sm:w-[85%]">
        {/* Eyebrow + H1 + cover + meta */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
        >
          <p
            className="mt-12 text-center text-[11px] font-medium uppercase tracking-[0.18em]"
            style={{ color: LABEL }}
          >
            10 Minute School - Live Class Experience Redesign
          </p>
          <h1
            className="mt-4 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[38px] lg:whitespace-nowrap lg:text-[44px]"
            style={{ color: INK }}
          >
            10 Minute School: Live Class UI Redesign
          </h1>
          <div className="mt-7">
            <TenMinuteSchoolCover rounded="rounded-[14px]" />
          </div>
          <dl
            className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6 border-y py-6 md:grid-cols-4"
            style={{ borderColor: BORDER }}
          >
            {meta.map(([label, values]) => (
              <div key={label}>
                <dt className="text-[11px] font-medium uppercase tracking-[0.14em]" style={{ color: LABEL }}>
                  {label}
                </dt>
                <dd className="mt-1.5 text-[14px] font-medium leading-[1.55]" style={{ color: INK }}>
                  {values.map((value) => (
                    <span key={value} className="block">{value}</span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </motion.div>

        {/* Overview */}
        <Section className="mt-16 sm:mt-20">
          <Label>Overview</Label>
          <H2>Reimagining Bangladesh’s largest live classroom experience.</H2>
          <Body>
            10 Minute School is Bangladesh’s leading EdTech platform, hosting
            thousands of students daily in live interactive classes for grades
            6 to 12. Operating under a unique ‘Two-Teacher’ architecture—where
            Teacher 1 presents the live lecture on stream while Teacher 2
            resolves student queries in real time—the live classroom faced
            massive cognitive and technical bottlenecks as active cohort
            volumes surged.
          </Body>
          <Cols3 items={overviewCols} />
        </Section>

        {/* Target Outcomes */}
        <Section>
          <Label>Target Outcomes</Label>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {outcomes.map(([label, num]) => (
              <div key={num} className="rounded-[14px] border bg-white/80 p-5 sm:p-6" style={{ borderColor: BORDER }}>
                <p className="text-[13px]" style={{ color: GREY }}>{label}</p>
                <p className="mt-2 text-[32px] font-semibold leading-none tracking-[-0.02em] sm:text-[36px]" style={{ color: INK }}>
                  {num}
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* Problem */}
        <Section>
          <Label>Problem</Label>
          <H2>Chat spam buries doubts &amp; 3G buffering breaks live learning.</H2>
          <Body>
            In live education, cognitive continuity is everything—miss 15
            seconds of a physics derivation and the remaining hour collapses.
            In 10MS’s legacy mobile classroom, 1,000+ students shared a single
            unmoderated chat pipe (15 msg/sec) on an HD-locked stream. Genuine
            academic doubts vanished before Teacher 2 could respond, while
            rural 3G learners hit constant freezes—forcing 92% doubt loss, 28%
            rural drop-off, and up to a 24-hour wait for a passive recording.
          </Body>
          <p className="mt-10 text-center text-[12px] font-medium" style={{ color: GREY }}>
            Continuity breaks here!
          </p>
          <div className="mx-auto mt-2 h-3 w-px bg-[#c9bda6]" aria-hidden="true" />
          <div className="mt-1 grid gap-2 sm:grid-cols-4">
            {chevrons.map(([text, bg, bold]) => (
              <div
                key={text}
                className="flex items-center justify-center px-5 py-4 text-center"
                style={{
                  background: bg,
                  clipPath:
                    "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%)",
                }}
              >
                <p
                  className={`text-[12px] leading-[1.5] ${bold ? "font-bold" : "font-medium"}`}
                  style={{ color: INK }}
                >
                  {text}
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* Why this problem? */}
        <Section>
          <Label>Why this problem?</Label>
          <H2>Auditing the legacy live classroom</H2>
          <Body>
            To validate why serious students were going silent or dropping out
            mid-lecture, I audited the existing mobile and desktop classroom
            across 19 physical scanned audit sheets, mapped real student mental
            models, and tested layout cognition with a live cohort.
          </Body>

          <h3 className="mt-12 text-[17px] font-semibold tracking-[-0.01em] sm:text-[18px]" style={{ color: INK }}>
            #1 Friction across three incompatible classroom roles
          </h3>
          <Body>
            The legacy classroom forced three distinct roles—each with
            conflicting cognitive and emotional needs—into one chaotic feed.
          </Body>
          <div className="mt-8 grid gap-8 sm:grid-cols-3 sm:gap-5">
            {stickyNotes.map((note) => (
              <div key={note.caption}>
                <figure
                  className={`relative rounded-[4px] p-5 pt-7 shadow-[0_10px_28px_rgba(23,20,16,0.10)] ${note.rotate}`}
                  style={{ background: note.bg }}
                >
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 top-2.5 size-2.5 -translate-x-1/2 rounded-full shadow"
                    style={{ background: note.pin }}
                  />
                  <figcaption className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-bold"
                      style={{ background: note.avatarBg, color: INK }}
                    >
                      {note.initial}
                    </span>
                    <span>
                      <span className="block text-[14px] font-bold leading-tight" style={{ color: INK }}>
                        {note.role}
                      </span>
                      <span className="block text-[11.5px]" style={{ color: GREY }}>{note.sub}</span>
                    </span>
                  </figcaption>
                  <blockquote className="mt-3.5 text-[13.5px] leading-[1.65]" style={{ color: "#3d372c" }}>
                    “{note.quote}”
                  </blockquote>
                </figure>
                <p className="mt-3 text-center text-[12px]" style={{ color: LABEL }}>
                  {note.caption}
                </p>
              </div>
            ))}
          </div>

          <h3 className="mt-14 text-[17px] font-semibold tracking-[-0.01em] sm:text-[18px]" style={{ color: INK }}>
            #2 The legacy classroom UI failed human cognition in 5 ways
          </h3>
          <Body>
            Reviewing existing classroom workflows across 19 physical scanned
            audit sheets, I uncovered five recurring usability and bandwidth
            failures:
          </Body>
          <ol className="mt-6 divide-y border-y" style={{ borderColor: BORDER }}>
            {frictions.map(([num, title, body]) => (
              <li key={num} className="flex gap-5 py-4" style={{ borderColor: BORDER }}>
                <span className="text-[12px] font-medium" style={{ color: LABEL }}>{num}</span>
                <div>
                  <p className="text-[15px] font-semibold" style={{ color: INK }}>{title}</p>
                  <p className="mt-1 max-w-[760px] text-[14px] leading-[1.65]" style={{ color: GREY }}>{body}</p>
                </div>
              </li>
            ))}
          </ol>

          <h3 className="mt-14 text-[17px] font-semibold tracking-[-0.01em] sm:text-[18px]" style={{ color: INK }}>
            #3 Validating the breakdown with cognitive laws &amp; cohort testing
          </h3>
          <Body>
            To prove this wasn’t just a visual clutter issue, but a structural
            mental-model failure, I grounded the audit in cognitive psychology
            and ran a live A/B preference test.
          </Body>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="flex flex-col rounded-[14px] border bg-white/80 p-5 sm:p-6" style={{ borderColor: BORDER }}>
              <p className="text-[16px] font-semibold" style={{ color: INK }}>
                Hick-Hyman Law + Jakob’s Law
              </p>
              <p className="mt-2 text-[14px] leading-[1.65]" style={{ color: GREY }}>
                Combining social banter, private doubts, and timed quizzes in
                one stream multiplies choice latency and mental fatigue.
                Decoupling them into 3 familiar tabs (Inbox · Discussion ·
                Quiz) matches existing mental models and eliminates decision
                friction.
              </p>
              <div className="mt-5 rounded-[10px] bg-[#f3efe6] p-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#fc373e] px-2.5 py-1 text-[11px] font-semibold text-white">
                    1 Chaotic Feed
                  </span>
                  <span className="text-[12px]" style={{ color: GREY }}>Cognitive overload</span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {["Inbox", "Discussion", "Quiz"].map((tab) => (
                    <span
                      key={tab}
                      className="rounded-full px-3 py-1 text-[11.5px] font-semibold text-white"
                      style={{ background: GREEN }}
                    >
                      {tab}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex flex-col rounded-[14px] border bg-white/80 p-5 sm:p-6" style={{ borderColor: BORDER }}>
              <p className="text-[16px] font-semibold" style={{ color: INK }}>
                <span style={{ color: GREEN }}>78%</span> chose Layout B
              </p>
              <p className="mt-2 text-[14px] leading-[1.65]" style={{ color: GREY }}>
                78% chose Layout B over the single-feed legacy pattern, directly
                validating the problem hypothesis.
              </p>
              <div className="mt-5 space-y-3.5">
                <div>
                  <div className="flex justify-between text-[12px]" style={{ color: GREY }}>
                    <span>Layout A - Single Feed</span>
                    <span>22%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#efe8da]">
                    <div className="h-full w-[22%] rounded-full bg-[#fc373e]" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[12px] font-medium" style={{ color: INK }}>
                    <span>Layout B - 3-Tab Model</span>
                    <span>78%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#efe8da]">
                    <div className="h-full w-[78%] rounded-full" style={{ background: GREEN }} />
                  </div>
                </div>
              </div>
              <p className="mt-5 rounded-[10px] bg-[#f0fdf4] px-3.5 py-3 text-[13.5px] italic leading-[1.6]" style={{ color: "#3f4a42" }}>
                “Minimal cognitive load, familiar pattern, intuitive
                interaction.”
              </p>
            </div>
          </div>
        </Section>

        {/* Opportunity */}
        <Section>
          <Label>Opportunity</Label>
          <H2>Distraction-free focus meets bandwidth resilience.</H2>
          <Body>
            How might we design a live classroom environment that separates
            social camaraderie from academic rigor, accelerates Teacher 2
            response time with AI, and guarantees streaming continuity even in
            low-bandwidth rural conditions?
          </Body>
          <Cols3 items={opportunityCols} />
        </Section>

        {/* Solution */}
        <Section>
          <Label>Solution</Label>
          <H2>Turning live classroom chaos into calm, controllable focus.</H2>
          <Body>
            Targeted upgrades across four core surfaces—keeping students
            focused, connected, and in control.
          </Body>
          <div className="mt-8">
            <Placeholder
              pill="Hero UI · 16:9"
              caption="Redesigned Mobile Live Classroom UI (with 01-04 callout tags pointing directly to the UI)"
              aspect="aspect-[16/9]"
              ratio="16:9"
            />
          </div>
          <div className="mt-8 grid grid-cols-2 gap-6 lg:grid-cols-4">
            {solutionCols.map(([num, title]) => (
              <div key={num}>
                <p className="text-[13px] font-bold" style={{ color: GREEN }}>{num}</p>
                <p className="mt-1 text-[14.5px] font-semibold leading-[1.45]" style={{ color: INK }}>
                  {title}
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* Core Flows */}
        <Section>
          <Label>Core Flows</Label>
          <H2>Four upgrades, one calmer classroom.</H2>
          <div className="mt-10 space-y-12">
            {flows.map((flow) => (
              <div key={flow.title} className="grid items-center gap-6 md:grid-cols-[55%_1fr] md:gap-10">
                <Placeholder
                  pill={flow.pill}
                  caption={flow.caption}
                  aspect="aspect-[4/3]"
                  ratio="4:3"
                />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: LABEL }}>
                    {flow.label}
                  </p>
                  <h3 className="mt-2 text-[18px] font-semibold tracking-[-0.01em] sm:text-[19px]" style={{ color: INK }}>
                    {flow.title}
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.7]" style={{ color: GREY }}>
                    {flow.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Research → Reflection, then the frame's duplicate sequence */}
        <ResearchToReflection />
        <ResearchToReflection />
      </main>
    </div>
  );
}
