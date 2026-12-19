import { motion } from "framer-motion";
import NavbarV2 from "@/components/Navbar/NavbarV2";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import SolutionVideo from "@/components/SolutionVideo";

type CaseStoryProps = {
  onOpenTenMinuteSchool: () => void;
  onPlayground: () => void;
  onBuild: () => void;
};

const INTRO =
  "In early 2025, while I started writing my case study, I realised something differently. I believe great design sits at the intersection of Psychology, Business, and Aesthetics. I wanted to think differently — solving problems, thinking, designing, and innovating.";

/* Same CSS system as the F2 case study page: bg #F4F3EF, DM Sans body,
   Archivo headings, Geist Mono eyebrows, ink #1A1A19, grey #6B6962/#6C6962,
   green #00A63D, hairline #E3DFD6, placeholder #E9E7DF dashed #D6D1C6. */
const INK = "#1a1a19";
const GREY = "#6b6962";
const LABEL = "#6c6962";
const GREEN = "#00a63d";
const MONO = "'Geist Mono', monospace";
const ARCHIVO = "'Archivo', sans-serif";

function Eyebrow({ children }: { children: string }) {
  return (
    <p
      className="flex items-center gap-2 text-[13px] uppercase leading-[18px] tracking-[0.06em] text-[#908c83]"
      style={{ fontFamily: MONO }}
    >
      <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full" style={{ background: GREEN }} />
      {children}
    </p>
  );
}

function Title({ children }: { children: string }) {
  return (
    <h2
      className="mt-3 text-[28px] font-bold leading-[36px] tracking-[-1.6px] sm:text-[36px] sm:leading-[44px]"
      style={{ color: INK, fontFamily: ARCHIVO }}
    >
      {children}
    </h2>
  );
}

function Meta({ children }: { children: string }) {
  return (
    <p className="mt-3 max-w-[820px] text-[16px] font-medium leading-[26px] tracking-[-0.3px] sm:text-[17px] sm:leading-[28px]" style={{ color: LABEL }}>
      {children}
    </p>
  );
}

function Caption({ children }: { children: string }) {
  return (
    <p className="mt-7 max-w-[900px] text-[19px] font-medium leading-[30px] tracking-[-0.3px] sm:text-[21px] sm:leading-[32px]" style={{ color: INK }}>
      {children}
    </p>
  );
}

function Body({ children }: { children: string }) {
  return (
    <p className="mt-3 max-w-[820px] text-[16px] font-medium leading-[27px] tracking-[-0.3px] sm:text-[17px] sm:leading-[28px]" style={{ color: GREY }}>
      {children}
    </p>
  );
}

/**
 * Case Story — SHORIF's Figma "Desktop - 6" screen, in the F2 CSS system.
 * Intro paragraph is the heading block, then stacked project entries:
 * eyebrow, title, meta, wide cover, caption + paragraph.
 */
export default function CaseStory({
  onOpenTenMinuteSchool,
  onPlayground,
  onBuild,
}: CaseStoryProps) {
  return (
    <div className="min-h-screen bg-[#f4f3ef]" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <NavbarV2
        active="case-story"
        onPlayground={onPlayground}
        onCaseStory={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        onBuild={onBuild}
      />

      <main className="mx-auto w-full max-w-[1440px] px-5 pb-32 pt-[120px] sm:px-8 sm:pt-[160px]">
        <div className="mx-auto w-full max-w-[1100px]">
          {/* Intro — the heading block, as designed in Desktop - 6 */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <Eyebrow>Case Story</Eyebrow>
            <p className="mt-4 max-w-[920px] text-[20px] font-medium leading-[32px] tracking-[-0.4px] text-[#2e4150] sm:text-[24px] sm:leading-[36px]">
              {INTRO}
            </p>
          </motion.div>

          {/* 01 — 10 Minute School */}
          <motion.article
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
            className="mt-20 border-t border-[#e3dfd6] pt-14 sm:mt-24"
          >
            <Eyebrow>2025 — Present · Live Class Experience Redesign</Eyebrow>
            <Title>10 Minute School: Live Class UI Redesign</Title>
            <Meta>
              Product Designer · Separating social energy from academic doubts, and keeping rural students streaming on 3G.
            </Meta>
            <button
              type="button"
              onClick={onOpenTenMinuteSchool}
              aria-label="Open the 10 Minute School case study"
              className="group mt-8 block w-full cursor-pointer rounded-[12px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00a63d]/60"
            >
              <div className="overflow-hidden rounded-[12px] shadow-[0_18px_44px_rgba(26,26,25,0.14)] transition-transform duration-300 ease-out group-hover:scale-[1.008]">
                <SolutionVideo className="pointer-events-none aspect-[16/9] w-full bg-[#0b0f1e] object-cover" />
              </div>
            </button>
            <Caption>
              When 1,000+ students share one chat pipe, learning — and retention — break. I redesigned the live classroom around focus, doubt-solving and low bandwidth.
            </Caption>
            <Body>
              A decoupled 3-tab classroom — Teacher Inbox, Discussion Box and non-blocking Quiz — with photo doubts, Ask AI fallback and a manual 360p lock for rural 3G learners.
            </Body>
            <button
              type="button"
              onClick={onOpenTenMinuteSchool}
              className="mt-5 inline-flex cursor-pointer items-center gap-1.5 text-[16px] font-bold leading-[24px] transition-opacity hover:opacity-70"
              style={{ color: GREEN }}
            >
              Read the full case study{" "}
              <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} color="currentColor" />
            </button>
          </motion.article>

          {/* 02 — Ahsania (cover pending) */}
          <motion.article
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
            className="mt-20 border-t border-[#e3dfd6] pt-14 sm:mt-24"
          >
            <Eyebrow>2025 — Present · Product Growth</Eyebrow>
            <Title>Product Growth Lead of UI/UX Design @ Ahsania</Title>
            <Meta>
              Leading UI/UX design with a product-growth lens — solving business problems beyond the design layer.
            </Meta>
            <div
              className="mt-8 flex aspect-[16/9] w-full flex-col items-center justify-center gap-[10px] rounded-[12px] border border-dashed border-[#d6d1c6] bg-[#e9e7df] px-6 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]"
              role="img"
              aria-label="Ahsania case study cover — coming soon"
            >
              <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#b7b0a1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="16" rx="2.5" />
                <circle cx="9" cy="10" r="1.8" />
                <path d="m4.5 18 4.8-4.8 3.2 3.2 3-3 4 4" />
              </svg>
              <span
                className="rounded-[6px] bg-[#f9f8f5] px-[10px] py-1 text-[11px] leading-[16px] tracking-[0.04em] text-[#908c83]"
                style={{ fontFamily: MONO }}
              >
                AHSANIA · COVER SLOT
              </span>
              <p className="text-[15px] font-semibold leading-[22px] tracking-[-0.2px] text-[#4c4a44] sm:text-[16px]">
                Ahsania case study cover
              </p>
              <p className="text-[11px] leading-[16px] tracking-[0.02em] text-[#a39d8f]" style={{ fontFamily: MONO }}>
                Drop image or video
              </p>
            </div>
            <Caption>
              I earned a leadership role early because I was solving business problems beyond the design layer.
            </Caption>
            <Body>{INTRO}</Body>
          </motion.article>
        </div>
      </main>
    </div>
  );
}
