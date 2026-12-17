import { motion } from "framer-motion";
import NavbarV2 from "@/components/Navbar/NavbarV2";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { DepthPlusPoster, MinecraftPoster } from "@/components/Poster/BuildPosters";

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
              className="group mt-5 relative block w-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e02424]/60"
            >
              <DepthPlusPoster />
            </button>
            <p className="mt-4 sm:mt-5 max-w-[820px] text-[17px] sm:text-[19px] md:text-[22px] font-medium leading-[1.4] tracking-[-0.01em] text-black">
              A class is long. Attention isn't. Depth Plus turns one recording
              into shorts people finish — message first, type inside the scene.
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
              className="group mt-5 relative block w-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f9e44]/60"
            >
              <MinecraftPoster />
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
