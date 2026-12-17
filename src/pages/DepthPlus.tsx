import NavbarV2 from "@/components/Navbar/NavbarV2";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowUpRight01Icon, PlayIcon } from "@hugeicons/core-free-icons";
import {
  childPsychologyThumb,
  firstImpressionThumb,
  friendshipGapThumb,
  selfAwarenessThumb,
  sscMathThumb,
} from "./editThumbs";
import { DepthPlusPoster } from "@/components/Poster/BuildPosters";

type DepthPlusProps = {
  onBack: () => void;
};

const indexItems = [
  ["01", "Overview", "#overview"],
  ["02", "Selected edits", "#edits"],
  ["03", "Two modes", "#modes"],
  ["04", "Architecture", "#architecture"],
  ["05", "Pipeline", "#pipeline"],
  ["06", "Captions & sound", "#craft"],
  ["07", "Who it is for", "#who"],
] as const;

const driveFolder =
  "https://drive.google.com/drive/folders/1zpnyLyrNFrcSqdprAHMH4ykiH-sRNVMG";

const edits = [
  {
    title: "SSC Math — 7 Chapters for A+",
    meta: "37s · 16:9 · Bangla",
    body: "A 15-minute Rakib's Classroom class condensed to 37 seconds. The gift edit that started the outreach.",
    thumb: sscMathThumb,
  },
  {
    title: "Self-Awareness / Phone on Mute",
    meta: "16s · 16:9 · English podcast",
    body: "\u201cYou're avoiding self-awareness.\u201d Depth typography behind the speaker, flash transitions on the beat.",
    thumb: selfAwarenessThumb,
  },
  {
    title: "Friendship Gap / Loneliness Data",
    meta: "39s · 4:5 · English podcast",
    body: "Americans with zero close friends: 3% to 12%. Kinetic type and data cards carry the numbers.",
    thumb: friendshipGapThumb,
  },
  {
    title: "Child Psychology — Warning Signs",
    meta: "51s · 9:16 · Bangla podcast",
    body: "Sleep, withdrawal, and when parents should consult a psychologist — Bangla kinetic captions throughout.",
    thumb: childPsychologyThumb,
  },
  {
    title: "First Impression in 18 Seconds",
    meta: "51s · 16:9 · English podcast",
    body: "People decide in about 18 seconds. Bold graphic style built around the science of first impressions.",
    thumb: firstImpressionThumb,
  },
] as const;

const metrics = [
  ["±30ms", "caption timing, measured to the vowel onset"],
  ["99", "sound effects, extracted from real edits — zero stock"],
  ["10", "brain files of taste rules the engine follows"],
  ["2", "modes, one recognisable style"],
] as const;

const modes = [
  {
    tag: "MODE A — DEPTH",
    title: "Type behind you.",
    body: "On a dark set, the hero word goes behind the speaker — 300px red type, occluded by the person, inside the scene instead of pasted on it. This is the hook and the payoff. You feel the scale before you read the word.",
    when: "Dark set · close or medium shot · hook & payoff",
  },
  {
    tag: "MODE B — FLASH-BLOCK",
    title: "Type in front, fast.",
    body: "When the energy rises, short words fire into the negative space beside the speaker — a white-block pre-flash, then the word pops on the beat. Built for lists, methods and fast sentences.",
    when: "Bright or busy background · short words · fast beats",
  },
] as const;

const folders = [
  ["brain/", "00–09 · principles, typography, transitions, hook, sound, QA", "The taste layer. My decisions written as law, so no edit re-decides them."],
  ["engine/", "oc.js CLI · probe · lockups · renderer · audio · QA", "One command surface. Audit, cut, caption, render, check — never manual tool work."],
  ["assets/", "99 SFX WAVs · embedded fonts · music beds", "Sound extracted from real edits, fonts that travel with the project."],
  ["reference/", "Typography, transition and film-craft studies", "What the brain was trained on. New references extend one system, never fork a second style."],
  ["discovery/", "Versioned test builds, v1 → v8, contact sheets", "Where Depth Plus was proven frame by frame before it was locked."],
  ["INPUT/ → OUTPUT/", "Raw footage in, finished _vN exports out", "Raw is never modified. Versions are never overwritten."],
] as const;

const pipeline = [
  ["Audit", "Every take mapped — cuts, pauses, posture shifts.", "Know the footage before touching it."],
  ["Verbatim transcript", "Every word timed to its vowel onset, ±30ms. Names verified.", "Captions land exactly when you speak."],
  ["Retake surgery", "Cleanest take of each beat. Stumbles cut, breaths kept.", "Cuts you cannot see."],
  ["Message first", "Hook, problem, method, payoff — structure before effects.", "Effects serve the sentence."],
  ["Depth Plus type", "Hero words behind you, or flash-block in negative space.", "Typography inside the scene."],
  ["Flash transitions", "Six-frame whip-inverts at joins. Blackout on the final word.", "Punctuation, not decoration."],
  ["Designed sound", "Music edited, ducked, cut to silence before the reveal.", "You feel the beat before you notice it."],
  ["Preview, approve, QC", "Contact sheet before any full render. Sync and loudness checked.", "No surprises."],
] as const;

const perspectives = [
  ["01", "Psychology", "Hook in the first seconds. Depth and motion guide the eye to the one idea that matters."],
  ["02", "Business", "Built for creators with rich content and low distribution — one class becomes many shorts."],
  ["03", "Aesthetics", "One type system, one accent, invisible cuts. Typography sits inside the scene, never on top of it."],
] as const;

function SectionHead({ tag, title }: { tag: string; title: string }) {
  return (
    <div>
      <p className="text-[13px] font-medium tracking-[0.08em] text-[#999999] sm:text-[14px]">{tag}</p>
      <h2 className="mt-2 max-w-[820px] text-[28px] font-semibold leading-[1.12] tracking-[-0.02em] sm:text-[40px]">
        {title}
      </h2>
    </div>
  );
}

export default function DepthPlus({ onBack }: DepthPlusProps) {
  return (
    <div className="min-h-screen bg-[#fefefe] text-[#111111]" style={{ fontFamily: "Inter, sans-serif" }}>
      <NavbarV2 active="build" onBuild={onBack} />

      <main className="mx-auto w-full max-w-[1440px] px-4 pb-32 sm:px-8 sm:pb-36 lg:px-16">
        <section className="max-w-[1200px] pt-[104px] sm:pt-[132px] lg:pt-[144px]">
          <p className="text-[13px] font-medium tracking-[0.08em] text-[#999999] sm:text-[14px]">
            [ BUILD · 01 — SHORT-FORM EDITING SYSTEM ]
          </p>
          <h1 className="mt-4 max-w-[980px] text-[42px] font-semibold leading-[1.02] tracking-[-0.03em] sm:text-[72px] lg:text-[84px]">
            A class is long.
            <br />
            <span className="text-[#999999]">Attention isn’t.</span>
          </h1>
          <p className="mt-6 max-w-[760px] text-[16px] leading-[1.65] text-[#777777] sm:text-[17px]">
            Depth Plus is the editing system I built to turn one long recording —
            a class, a podcast, a talking-head video — into shorts people
            actually finish. Not with templates. With typography inside the
            scene, captions locked to the voice, and sound designed around
            the sentence.
          </p>
        </section>

        <section aria-label="Depth Plus poster" className="group mt-10 max-w-[1200px] sm:mt-14">
          <DepthPlusPoster />
        </section>

        <section className="mt-8 grid max-w-[1200px] grid-cols-2 gap-x-6 gap-y-5 border-t border-[#e6e6e6] pt-6 md:grid-cols-4">
          {[
            ["Role", "System designer · Editor"],
            ["Format", "1920×1080 · 9:16 engine"],
            ["Modes", "A Depth / B Flash-Block"],
            ["Captions", "Verbatim · ±30ms"],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-[#aaaaaa]">{label}</p>
              <p className="mt-1.5 text-[15px] font-medium leading-[1.4]">{value}</p>
            </div>
          ))}
        </section>

        <div className="mt-14 grid max-w-[1200px] gap-12 sm:mt-20 lg:grid-cols-[200px_1fr] lg:gap-16">
          <aside className="hidden lg:block">
            <nav className="sticky top-32 flex flex-col gap-3" aria-label="Depth Plus sections">
              {indexItems.map(([num, label, href]) => (
                <a
                  key={num}
                  href={href}
                  className="text-[14px] font-medium text-[#999999] transition-colors hover:text-[#111111]"
                >
                  <span className="mr-2 text-[#e02424]">{num}</span>
                  {label}
                </a>
              ))}
            </nav>
          </aside>

          <div className="min-w-0">
            <section id="overview" className="scroll-mt-28">
              <SectionHead tag="[ 01 · OVERVIEW ]" title="Great teaching dies in the first three seconds." />
              <div className="mt-6 grid grid-cols-1 gap-8 text-[16px] leading-[1.65] text-[#555555] md:grid-cols-2 md:gap-12 sm:text-[17px]">
                <p>
                  Most creators I work with don’t have a content problem. They
                  have a distribution problem — hours of rich classes, and
                  almost nobody reaching the good part. A template edit
                  doesn’t fix that. It just makes the first three seconds
                  look like everyone else’s.
                </p>
                <p>
                  So I built an orchestrator instead: a written brain of
                  taste rules, an engine that audits, cuts, captions and
                  renders from one timeline, and a locked signature style —
                  Depth Plus — proven through eight versioned test builds
                  before I called it final.
                </p>
              </div>
              <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 border-t border-[#e6e6e6] pt-8 md:grid-cols-4">
                {metrics.map(([value, label]) => (
                  <div key={label}>
                    <p className="text-[34px] font-semibold leading-none tracking-[-0.02em] sm:text-[40px]">{value}</p>
                    <p className="mt-2 text-[14px] leading-[1.5] text-[#777777]">{label}</p>
                  </div>
                ))}
              </div>
            </section>

            <section id="edits" className="mt-16 scroll-mt-28 sm:mt-24">
              <SectionHead tag="[ 02 · SELECTED EDITS ]" title="Watch the work, not the claim." />
              <p className="mt-5 max-w-[820px] text-[16px] leading-[1.65] text-[#555555] sm:text-[17px]">
                Five finished edits, made with this system. Click any card
                to watch it in the Drive folder.
              </p>
              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
                {edits.map((edit, i) => (
                  <a
                    key={edit.title}
                    href={driveFolder}
                    target="_blank"
                    rel="noreferrer"
                    className={`group block ${i === 0 ? "sm:col-span-2" : ""}`}
                  >
                    <span className="relative block overflow-hidden bg-[#111111]">
                      <img
                        src={edit.thumb}
                        alt={edit.title}
                        loading="lazy"
                        className={`w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none ${i === 0 ? "aspect-[16/9] sm:aspect-[21/9]" : "aspect-[16/10]"}`}
                      />
                      <span className="absolute bottom-3 left-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#111111] transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none">
                        <HugeiconsIcon icon={PlayIcon} size={17} strokeWidth={1.75} color="currentColor" />
                      </span>
                      <span className="absolute bottom-3 right-3 bg-[#111111]/80 px-2 py-1 text-[12px] font-medium tabular-nums text-white">
                        {edit.meta.split(" · ")[0]}
                      </span>
                    </span>
                    <span className="mt-3 flex items-baseline justify-between gap-3">
                      <span className="text-[18px] font-semibold tracking-[-0.01em] group-hover:text-[#e02424] sm:text-[20px]">
                        {edit.title}
                      </span>
                      <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} strokeWidth={1.75} color="currentColor" className="shrink-0 text-[#999999]" />
                    </span>
                    <span className="mt-1 block text-[13px] font-medium uppercase tracking-[0.08em] text-[#999999]">
                      {edit.meta}
                    </span>
                    <span className="mt-1.5 block max-w-[640px] text-[15px] leading-[1.6] text-[#666666]">
                      {edit.body}
                    </span>
                  </a>
                ))}
              </div>
            </section>

            <section id="modes" className="mt-16 scroll-mt-28 sm:mt-24">
              <SectionHead tag="[ 03 · THE SOLUTION ]" title="Two modes. One recognisable edit." />
              <p className="mt-5 max-w-[820px] text-[16px] leading-[1.65] text-[#555555] sm:text-[17px]">
                The poster above is the diagram: type behind the subject,
                type in front, caption on one baseline. Every Depth Plus
                edit is built from those three planes.
              </p>
              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                {modes.map((mode) => (
                  <article key={mode.tag} className="border border-[#e6e6e6] p-5 sm:p-9">
                    <p className="text-[13px] font-medium tracking-[0.1em] text-[#e02424]">{mode.tag}</p>
                    <h3 className="mt-3 text-[26px] font-semibold tracking-[-0.02em] sm:text-[28px]">{mode.title}</h3>
                    <p className="mt-3 text-[16px] leading-[1.6] text-[#666666]">{mode.body}</p>
                    <p className="mt-5 border-t border-[#e6e6e6] pt-4 text-[13px] font-medium uppercase tracking-[0.08em] text-[#999999]">
                      {mode.when}
                    </p>
                  </article>
                ))}
              </div>
              <p className="mt-6 max-w-[820px] text-[16px] leading-[1.65] text-[#555555] sm:text-[17px]">
                Modes switch only on a flash-whip join — never mid-sentence.
                The host is never removed or cropped out, no B-roll covers
                the words being spoken, and mouth, voice and captions stay
                locked together. That restraint is the brand.
              </p>
            </section>

            <section id="architecture" className="mt-16 scroll-mt-28 sm:mt-24">
              <SectionHead tag="[ 04 · ARCHITECTURE ]" title="Not templates. An orchestrator." />
              <p className="mt-5 max-w-[820px] text-[16px] leading-[1.65] text-[#555555] sm:text-[17px]">
                This is the folder behind every edit — the Video
                Orchestrator. Each part exists for a reason, and the reason
                is written down, so the system makes the same good decision
                on video fifty as it did on video one.
              </p>
              <div className="mt-8 border-t border-[#111111]">
                {folders.map(([name, what, why]) => (
                  <div
                    key={name}
                    className="grid grid-cols-1 gap-2 border-b border-[#e6e6e6] py-5 sm:grid-cols-[180px_1fr] sm:gap-8"
                  >
                    <p className="font-mono text-[15px] font-medium">{name}</p>
                    <div>
                      <p className="text-[15px] font-medium leading-[1.5]">{what}</p>
                      <p className="mt-1 text-[15px] leading-[1.6] text-[#777777]">{why}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-6 max-w-[820px] text-[15px] leading-[1.65] text-[#777777]">
                Honestly: the engine was built for 9:16 vertical edits with
                no music, and Depth Plus is the locked 16:9 style proven on
                top of it through versioned builds. Two generations, one
                taste — I would rather show you that than pretend it fell
                from the sky finished.
              </p>
            </section>

            <section id="pipeline" className="mt-16 scroll-mt-28 sm:mt-24">
              <SectionHead tag="[ 05 · PIPELINE ]" title="How a raw video becomes a short." />
              <div className="mt-8 border-t border-[#e6e6e6]">
                {pipeline.map(([title, body, reason], i) => (
                  <div
                    key={title}
                    className="grid grid-cols-[44px_1fr] gap-4 border-b border-[#e6e6e6] py-6 sm:grid-cols-[64px_240px_1fr] sm:gap-8"
                  >
                    <p className="text-[14px] font-medium text-[#e02424]">
                      {String(i + 1).padStart(2, "0")}
                    </p>
                    <h3 className="text-[19px] font-semibold tracking-[-0.01em] sm:text-[21px]">{title}</h3>
                    <p className="col-span-2 text-[16px] leading-[1.6] text-[#666666] sm:col-span-1">
                      {body}{" "}
                      <span className="font-medium text-[#111111]">{reason}</span>
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section id="craft" className="mt-16 scroll-mt-28 sm:mt-24">
              <SectionHead tag="[ 06 · CRAFT ]" title="Words you can trust. Sound you can feel." />
              <div className="mt-8 grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-12">
                <div>
                  <h3 className="text-[21px] font-semibold tracking-[-0.01em]">Caption system</h3>
                  <p className="mt-3 text-[16px] leading-[1.65] text-[#555555] sm:text-[17px]">
                    Captions are verbatim — never paraphrased, never
                    re-timed to look tidy. Each word is measured to its
                    vowel onset, sits on one baseline, and pops in with a
                    two-frame white-block pre-flash. No boxes, no pills.
                    If the caption and the mouth ever disagree, the edit is
                    wrong, full stop.
                  </p>
                </div>
                <div>
                  <h3 className="text-[21px] font-semibold tracking-[-0.01em]">Sound design</h3>
                  <p className="mt-3 text-[16px] leading-[1.65] text-[#555555] sm:text-[17px]">
                    Music is edited, not placed — section-cut, ducked under
                    the voice, swelled into the reveal, then cut to
                    near-silence so the biggest word lands alone. Impacts
                    only on act changes. The 99 effects in the library were
                    extracted from real sound design, not downloaded stock.
                  </p>
                </div>
              </div>
            </section>

            <section id="who" className="mt-16 scroll-mt-28 sm:mt-24">
              <SectionHead tag="[ 07 · WHO IT IS FOR ]" title="Rich content, low distribution." />
              <p className="mt-5 max-w-[820px] text-[16px] leading-[1.65] text-[#555555] sm:text-[17px]">
                Depth Plus is for EdTech and education creators first —
                people sitting on hours of classes that deserve a bigger
                audience — and for any creator whose ideas are stronger
                than their reach. One recording in, a system of shorts
                out, each one recognisably yours. It works in English and
                in Bangla, because the rules are about the sentence, not
                the language.
              </p>
              <div className="mt-10 grid grid-cols-1 gap-8 border-t border-[#e6e6e6] pt-8 md:grid-cols-3">
                {perspectives.map(([num, title, body]) => (
                  <div key={num}>
                    <p className="text-[14px] font-medium text-[#e02424]">{num}</p>
                    <h3 className="mt-2 text-[24px] font-semibold tracking-[-0.02em]">{title}</h3>
                    <p className="mt-2 text-[16px] leading-[1.6] text-[#777777]">{body}</p>
                  </div>
                ))}
              </div>
              <p className="mt-12 max-w-[820px] text-[22px] font-medium leading-[1.4] tracking-[-0.01em] sm:text-[26px]">
                Message first. Effects second. That order is the whole system.
              </p>
            </section>

            <section className="mt-14 flex flex-wrap items-center gap-4 sm:mt-20">
              <button
                type="button"
                onClick={onBack}
                className="cursor-pointer rounded-full bg-[#111111] px-6 py-3 text-[15px] font-medium text-white transition-colors hover:bg-black"
              >
                <span className="inline-flex items-center gap-2">
                  <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={1.75} color="currentColor" />
                  Back to Build
                </span>
              </button>
              <a
                href="mailto:turashahsan8@gmail.com"
                className="inline-flex items-center gap-1.5 text-[15px] font-medium transition-colors hover:text-[#e02424]"
              >
                Want this for your content? Book a meeting
                <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} strokeWidth={1.75} color="currentColor" />
              </a>
            </section>
          </div>
        </div>

        <footer className="mt-16 flex max-w-[1200px] flex-wrap justify-between gap-3 border-t border-[#e6e6e6] pt-6 text-[15px] sm:mt-24">
          <span className="font-medium">Turash Ahsan ✦ 2x</span>
          <span className="text-[#999999]">turashahsan.vercel.app</span>
          <a
            href="mailto:turashahsan8@gmail.com"
            className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[#e02424]"
          >
            Book a meeting
            <HugeiconsIcon icon={ArrowUpRight01Icon} size={15} strokeWidth={1.75} color="currentColor" />
          </a>
        </footer>
      </main>
    </div>
  );
}
