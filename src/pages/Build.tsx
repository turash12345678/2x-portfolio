import { motion } from "framer-motion";
import NavbarV2 from "@/components/Navbar/NavbarV2";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

type BuildProps = {
  onOpenDepthPlus: () => void;
  onOpenMinecraftDetail: () => void;
  onPlayground: () => void;
};

/**
 * Build — its own page (/build), separate from the home page.
 * Holds the Depth Plus + Minecraft covers; each opens its detail document.
 */
export default function Build({
  onOpenDepthPlus,
  onOpenMinecraftDetail,
  onPlayground,
}: BuildProps) {
  const openDepthPlus = onOpenDepthPlus;
  const openMinecraftDetail = onOpenMinecraftDetail;

  return (
    <div className="min-h-screen bg-[#fefefe]" style={{ fontFamily: "Inter, sans-serif" }}>
      <NavbarV2 active="build" onPlayground={onPlayground} onBuild={() => window.scrollTo({ top: 0, behavior: "smooth" })} />

      {/* Build section — things I built, with full detail pages */}
      <main className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 pt-[104px] sm:pt-[116px] pb-32 md:pb-36">
        <div className="max-w-[1200px] mx-auto mb-8 sm:mb-10 md:mb-14">
          <p className="text-[13px] md:text-[14px] font-medium tracking-[0.08em] text-[#999999]">BUILD ✦</p>
          <h2 className="mt-2 text-[28px] sm:text-[32px] md:text-[44px] font-semibold tracking-[-0.02em] leading-[1.1] text-black">Things I built.</h2>
          <p className="mt-3 max-w-[720px] text-[15px] sm:text-[16px] md:text-[17px] leading-[1.6] text-[#777777]">Systems and tools I designed and shipped. Open a cover to read the full detail — what it is, how it works, and why.</p>
        </div>
        {/* Build covers — Depth Plus + Minecraft */}
        <div className="max-w-[1200px] mx-auto flex flex-col gap-12 sm:gap-14 md:gap-20 mb-12 sm:mb-14 md:mb-20">
          <motion.article
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <p className="text-[13px] md:text-[14px] font-medium tracking-[0.08em] text-[#999999]">
              BUILD ✦ SHORT-FORM EDITING SYSTEM
            </p>
            <h2 className="mt-2 text-[24px] sm:text-[26px] md:text-[34px] font-medium tracking-[-0.02em] leading-[1.15] text-black">
              Depth Plus — editing system for creators
            </h2>
            <button
              type="button"
              onClick={openDepthPlus}
              aria-label="Open Depth Plus detail page"
              className="group mt-5 relative block w-full overflow-hidden aspect-[2/1] min-h-[240px] sm:min-h-[280px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5100]/60"
              style={{
                background:
                  "radial-gradient(ellipse 60% 80% at 12% 0%, rgba(183,166,232,0.95) 0%, rgba(183,166,232,0) 60%), radial-gradient(ellipse 55% 75% at 88% 8%, rgba(242,167,195,0.95) 0%, rgba(242,167,195,0) 62%), radial-gradient(ellipse 55% 80% at 92% 100%, rgba(255,209,134,0.95) 0%, rgba(255,209,134,0) 60%), radial-gradient(ellipse 70% 90% at 38% 108%, rgba(237,125,49,0.95) 0%, rgba(237,125,49,0) 65%), linear-gradient(135deg, #f59a4e 0%, #f28c4b 55%, #ed7d31 100%)",
              }}
            >
              <span className="absolute inset-0 flex flex-col items-center justify-center px-4 sm:px-6 text-center transition-transform duration-500 group-hover:scale-[1.02]">
                <span className="text-white text-[34px] sm:text-[56px] md:text-[64px] font-semibold tracking-[-0.02em] leading-none">
                  Depth Plus ✦
                </span>
                <span className="mt-3 sm:mt-4 text-white/95 text-[10px] sm:text-[13px] md:text-[15px] font-medium tracking-[0.08em] sm:tracking-[0.12em] leading-[1.7]">
                  MODE A — DEPTH&nbsp;&nbsp;·&nbsp;&nbsp;MODE B — FLASH-BLOCK
                </span>
              </span>
            </button>
            <p className="mt-4 sm:mt-5 max-w-[820px] text-[17px] sm:text-[19px] md:text-[22px] font-medium leading-[1.4] tracking-[-0.01em] text-black">
              I built a repeatable editing system so a creator's best ideas
              travel further — message first, effects second.
            </p>
            <p className="mt-3 text-[14px] font-medium text-[#999999] inline-flex items-center gap-1.5">Click the cover for the full detail <HugeiconsIcon icon={ArrowRight01Icon} size={15} strokeWidth={1.75} color="currentColor" /></p>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <p className="text-[13px] md:text-[14px] font-medium tracking-[0.08em] text-[#999999]">
              BUILD ✦ INFINITE CANVAS
            </p>
            <h2 className="mt-2 text-[24px] sm:text-[26px] md:text-[34px] font-medium tracking-[-0.02em] leading-[1.15] text-black">
              Minecraft — draw, build and play on an endless canvas
            </h2>
            <button
              type="button"
              onClick={openMinecraftDetail}
              aria-label="Open Minecraft detail page"
              className="group mt-5 relative block w-full overflow-hidden aspect-[2/1] min-h-[240px] sm:min-h-[280px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5100]/60"
              style={{
                background:
                  "radial-gradient(ellipse 60% 80% at 10% 0%, rgba(167,232,183,0.95) 0%, rgba(167,232,183,0) 60%), radial-gradient(ellipse 55% 75% at 90% 10%, rgba(134,239,172,0.9) 0%, rgba(134,239,172,0) 62%), radial-gradient(ellipse 55% 80% at 92% 100%, rgba(253,224,171,0.95) 0%, rgba(253,224,171,0) 60%), radial-gradient(ellipse 70% 90% at 38% 108%, rgba(22,163,74,0.95) 0%, rgba(22,163,74,0) 65%), linear-gradient(135deg, #4ade80 0%, #22c55e 55%, #15803d 100%)",
              }}
            >
              <span className="absolute inset-0 flex flex-col items-center justify-center px-4 sm:px-6 text-center transition-transform duration-500 group-hover:scale-[1.02]">
                <span className="text-white text-[34px] sm:text-[56px] md:text-[64px] font-semibold tracking-[-0.02em] leading-none">
                  Minecraft ✦
                </span>
                <span className="mt-3 sm:mt-4 text-white/95 text-[10px] sm:text-[13px] md:text-[15px] font-medium tracking-[0.08em] sm:tracking-[0.12em] leading-[1.7]">
                  INFINITE CANVAS&nbsp;&nbsp;·&nbsp;&nbsp;DRAW&nbsp;&nbsp;·&nbsp;&nbsp;BUILD&nbsp;&nbsp;·&nbsp;&nbsp;PLAY
                </span>
              </span>
            </button>
            <p className="mt-4 sm:mt-5 max-w-[820px] text-[17px] sm:text-[19px] md:text-[22px] font-medium leading-[1.4] tracking-[-0.01em] text-black">
              An Excalidraw-inspired creative suite — hand-drawn shapes,
              sticky notes, frames and a laser pointer, right in the browser.
            </p>
            <p className="mt-3 text-[14px] font-medium text-[#999999] inline-flex items-center gap-1.5">Click the cover for the full detail <HugeiconsIcon icon={ArrowRight01Icon} size={15} strokeWidth={1.75} color="currentColor" /></p>
          </motion.article>
        </div>

      </main>
    </div>
  );
}
