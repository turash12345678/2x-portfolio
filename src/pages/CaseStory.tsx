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

/**
 * Case Story — SHORIF's Figma "Desktop - 6" screen, developed.
 * No big page heading: the intro paragraph is the heading block, then
 * stacked project entries — eyebrow, title, meta line, wide 16:9 cover,
 * bold caption + grey paragraph. First cover is the 10 Minute School
 * case study (F2 frame); clicking it opens the full case study.
 */
export default function CaseStory({
  onOpenTenMinuteSchool,
  onPlayground,
  onBuild,
}: CaseStoryProps) {
  return (
    <div className="min-h-screen bg-[#fefefe]" style={{ fontFamily: "Inter, sans-serif" }}>
      <NavbarV2
        active="case-story"
        onPlayground={onPlayground}
        onCaseStory={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        onBuild={onBuild}
      />

      <main className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 pt-[104px] sm:pt-[128px] pb-32 md:pb-36">
        <div className="max-w-[880px]">
          {/* Intro — the heading block, as designed in Desktop - 6 */}
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.25, 0.1, 0.25, 1] }}
            className="max-w-[720px] text-[16px] sm:text-[18px] md:text-[20px] leading-[1.65] tracking-[-0.01em] text-[#777777]"
          >
            {INTRO}
          </motion.p>

          {/* 01 — 10 Minute School (first cover) */}
          <motion.article
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
            className="mt-14 sm:mt-16 md:mt-20"
          >
            <p className="text-[12px] md:text-[13px] font-medium tracking-[0.14em] text-[#999999]">
              2025 - PRESENT
            </p>
            <h2 className="mt-2 text-[22px] sm:text-[24px] md:text-[28px] font-semibold tracking-[-0.02em] leading-[1.2] text-black">
              10 Minute School: Live Class UI Redesign
            </h2>
            <p className="mt-2 max-w-[720px] text-[14px] sm:text-[15px] leading-[1.6] text-[#888888]">
              Product Designer · Live class experience redesign — separating
              social energy from academic doubts, and keeping rural students
              streaming on 3G.
            </p>
            <button
              type="button"
              onClick={onOpenTenMinuteSchool}
              aria-label="Open the 10 Minute School case study"
              className="group mt-5 block w-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#26c163]/60"
            >
              <div className="transition-transform duration-300 ease-out group-hover:scale-[1.01]">
                <SolutionVideo className="pointer-events-none aspect-[16/9] w-full bg-[#0b0f1e] object-cover" />
              </div>
            </button>
            <p className="mt-5 max-w-[760px] text-[16px] sm:text-[18px] md:text-[20px] font-medium leading-[1.45] tracking-[-0.01em] text-black">
              When 1,000+ students share one chat pipe, learning — and
              retention — break. I redesigned the live classroom around
              focus, doubt-solving and low bandwidth.
            </p>
            <p className="mt-3 max-w-[720px] text-[14px] sm:text-[15px] leading-[1.65] text-[#888888]">
              A decoupled 3-tab classroom — Teacher Inbox, Discussion Box and
              non-blocking Quiz — with photo doubts, Ask AI fallback and a
              manual 360p lock for rural 3G learners.
            </p>
            <button
              type="button"
              onClick={onOpenTenMinuteSchool}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-[14px] font-medium text-[#999999] transition-colors hover:text-black"
            >
              Click the cover for the full case study{" "}
              <HugeiconsIcon icon={ArrowRight01Icon} size={15} strokeWidth={1.75} color="currentColor" />
            </button>
          </motion.article>

          {/* 02 — Ahsania (second entry, as in Desktop - 6; cover pending) */}
          <motion.article
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
            className="mt-16 sm:mt-20 md:mt-24"
          >
            <p className="text-[12px] md:text-[13px] font-medium tracking-[0.14em] text-[#999999]">
              2025 - PRESENT
            </p>
            <h2 className="mt-2 text-[22px] sm:text-[24px] md:text-[28px] font-semibold tracking-[-0.02em] leading-[1.2] text-black">
              Product Growth Lead of UI/UX Design @ Ahsania
            </h2>
            <p className="mt-2 max-w-[720px] text-[14px] sm:text-[15px] leading-[1.6] text-[#888888]">
              {INTRO}
            </p>
            <div
              className="mt-5 aspect-[16/9] w-full rounded-[8px] bg-[#f0f0f0]"
              role="img"
              aria-label="Ahsania case study cover — coming soon"
            />
            <p className="mt-5 max-w-[760px] text-[16px] sm:text-[18px] md:text-[20px] font-medium leading-[1.45] tracking-[-0.01em] text-black">
              I earned a leadership role early because I was solving business
              problems beyond the design layer.
            </p>
            <p className="mt-3 max-w-[720px] text-[14px] sm:text-[15px] leading-[1.65] text-[#888888]">
              {INTRO}
            </p>
          </motion.article>
        </div>
      </main>
    </div>
  );
}
