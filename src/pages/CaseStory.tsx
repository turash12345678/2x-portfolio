import { motion } from "framer-motion";
import NavbarV2 from "@/components/Navbar/NavbarV2";
import SolutionVideo from "@/components/SolutionVideo";

type CaseStoryProps = {
  onOpenTenMinuteSchool: () => void;
  onPlayground: () => void;
  onBuild: () => void;
};

/* Exact Desktop - 6 CSS (1440 frame): bg #FEFEFE, padding 24/44/96, gap 64,
   content column 1050 centered, Inter throughout, eyebrow/meta #808080
   18.388px, title 32/39 ls -0.02em, cover 1050 × 589, caption 24/29. */
const INTRO =
  "In early 2025, while I started writing my case study, I realized how often designers rely on templates. I wanted to think differently. I believe great design sits at the intersection of Psychology, Business, and Aesthetics. Balancing all three helps me solve problems with clarity and create solutions that feel truly original. Over time, this approach has become my own way of thinking, designing, and innovating.";

const META_SHORT =
  "In early 2025, while writing my case study, I realized how often designers rely on templates. I wanted to think differently. I believe great design sits at the intersection of Psychology, Business, and Aesthetics.";

function Eyebrow() {
  return (
    <p className="text-[16px] font-medium leading-[22px] tracking-[-0.03em] text-[#808080] sm:text-[18.3882px]">
      2025 - PRESENT
    </p>
  );
}

function Title({ children, semibold = false }: { children: string; semibold?: boolean }) {
  return (
    <h2
      className={`text-[26px] leading-[34px] tracking-[-0.02em] text-black sm:text-[32px] sm:leading-[39px] ${
        semibold ? "font-semibold" : "font-medium"
      }`}
    >
      {children}
    </h2>
  );
}

function Caption({ children, wide = false }: { children: string; wide?: boolean }) {
  return (
    <p
      className={`text-[20px] font-medium leading-[26px] tracking-[-0.03em] text-black sm:text-[24px] sm:leading-[29px] ${
        wide ? "max-w-[1050px]" : "max-w-[725px]"
      }`}
    >
      {children}
    </p>
  );
}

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

      <main className="mx-auto flex w-full max-w-[1440px] flex-col items-center gap-16 px-5 pb-24 pt-[120px] sm:px-11 sm:pt-[140px]">
        {/* Intro Philosophy — 1050 wide, Inter 500 18.388/26 #808080 */}
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.25, 0.1, 0.25, 1] }}
          className="w-full max-w-[1050px] text-[16px] font-medium leading-[24px] tracking-[-0.03em] text-[#808080] sm:text-[18.3882px] sm:leading-[26px]"
        >
          {INTRO}
        </motion.p>

        {/* Case Stories Feed — gap 64 */}
        <div className="flex w-full max-w-[1050px] flex-col gap-16">
          {/* Card 1 — 10 Minute School (first cover, per SHORIF) */}
          <motion.article
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
            className="flex flex-col gap-5"
          >
            <div className="flex flex-col gap-2">
              <Eyebrow />
              <Title>How I Turned a 1,000-Student Chat Flood into Focus — 78% Chose a Calmer Live Classroom</Title>
            </div>
            <button
              type="button"
              onClick={onOpenTenMinuteSchool}
              aria-label="Open the 10 Minute School case study"
              className="group block w-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-black/40"
            >
              <div className="transition-transform duration-300 ease-out group-hover:scale-[1.005]">
                <SolutionVideo variant="cover" className="pointer-events-none aspect-[1050/589] w-full bg-[#0b0f1e] object-cover" />
              </div>
            </button>
            <Caption>
              When 1,000+ students share one chat pipe, learning — and retention — break. I redesigned the live classroom around focus, doubt-solving and low bandwidth.
            </Caption>
          </motion.article>

          {/* Card 2 — Ahsania, as in Desktop - 6 */}
          <motion.article
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
            className="flex flex-col gap-5"
          >
            <div className="flex flex-col gap-2">
              <Eyebrow />
              <Title semibold>Product Growth Lead of UI/UX Design @ Ahsania</Title>
              <p className="max-w-[737px] text-[16px] font-medium leading-[22px] tracking-[-0.03em] text-[#808080] sm:text-[18.3882px]">
                {META_SHORT}
              </p>
            </div>
            <div
              className="aspect-[1050/589] w-full bg-[#d9d9d9]"
              role="img"
              aria-label="Ahsania case study cover — coming soon"
            />
            <div className="flex flex-col gap-1.5">
              <p className="text-[17px] font-normal leading-[21px] tracking-[-0.03em] text-[#b3b3b3]">
                Product Designer
              </p>
              <Caption wide>
                I earned a leadership role early because I was solving business problems beyond the design layer.
              </Caption>
            </div>
          </motion.article>
        </div>
      </main>
    </div>
  );
}
