import { useState } from "react";
import { FigmaIcon, Copy01Icon, File01Icon, Tick01Icon } from "hugeicons-react";
import { BorderBeam } from "border-beam";
import { motion, AnimatePresence } from "framer-motion";

type PillProps = {
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  onClick?: () => void;
  href?: string;
  isCopied?: boolean;
};

function Pill({ label, shortLabel, icon, onClick, href, isCopied }: PillProps) {
  const [isHovered, setIsHovered] = useState(false);

  const base =
    "relative w-full sm:w-auto h-[38px] sm:h-[36px] py-[3px] sm:py-[4px] px-[10px] sm:px-[14px] rounded-full shrink-0 " +
    "bg-[#F4F4F4] transition-all duration-200 flex items-center justify-center sm:justify-start gap-[5px] sm:gap-[6px] " +
    "hover:bg-[#ebebeb] cursor-pointer select-none active:scale-95";

  const labelClass =
    "font-medium leading-[20px] not-italic text-[#707070] text-[12.5px] sm:text-[14px] tracking-[0.2px] " +
    "whitespace-nowrap";

  const content = (
    <div
      className={base}
      data-name="PopperAnchor"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <span className="relative shrink-0 size-[14px] flex items-center justify-center">
        {icon}
      </span>
      <span className={labelClass}>
        {isCopied ? "Copied!" : (
          <>
            <span className="inline min-[400px]:hidden">{shortLabel || label}</span>
            <span className="hidden min-[400px]:inline">{label}</span>
          </>
        )}
      </span>
    </div>
  );

  if (href) {
    return (
      <BorderBeam
        size="sm"
        colorVariant="sunset"
        theme="light"
        borderRadius={999}
        duration={1.0}
        brightness={1.85}
        saturation={1.6}
        strength={1.0}
        active={isHovered}
        className="block w-full sm:w-auto rounded-full overflow-visible"
      >
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5100]/50"
        >
          {content}
        </a>
      </BorderBeam>
    );
  }

  return (
    <BorderBeam
      size="sm"
      colorVariant="sunset"
      theme="light"
      borderRadius={999}
      duration={1.0}
      brightness={1.85}
      saturation={1.6}
      strength={1.0}
      active={isHovered}
      className="block w-full sm:w-auto rounded-full overflow-visible"
    >
      <button
        type="button"
        onClick={onClick}
        className="block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5100]/50"
      >
        {content}
      </button>
    </BorderBeam>
  );
}

type NavbarV2Props = {
  /** Which tab is active: "playground" on home, "build" on Build + detail pages */
  active?: "playground" | "build" | "none";
  /** In-app navigation handlers; fall back to plain links when not provided */
  onPlayground?: () => void;
  onBuild?: () => void;
  /** Sub-button pills row under the black bar (home + Build page) */
  showSubPills?: boolean;
};

/**
 * Black navbar from SHORIF's Figma design ("nev - dark" / "nev (Scroll down)"):
 * #262729 pill bar, 56px tall, 32px radius, soft drop shadow.
 * 2x. logo (Inclusive Sans Bold, white + orange dot), Inter Medium tabs —
 * active white, inactive #b3b3b3 — and a white Contact pill on the right.
 * Phone: same bar scaled down so logo + three tabs + Contact fit one line;
 * sub-button pills move to a compact row under the bar.
 */
export default function NavbarV2({
  active = "playground",
  onPlayground,
  onBuild,
  showSubPills = true,
}: NavbarV2Props) {
  const [copied, setCopied] = useState(false);
  const [showCaseTooltip, setShowCaseTooltip] = useState(false);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText("turashahsan8@gmail.com");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const tabBase =
    "font-medium whitespace-nowrap transition-colors cursor-pointer select-none " +
    "text-[12px] min-[360px]:text-[13px] min-[400px]:text-[14px] sm:text-[16px] md:text-[18px] tracking-[-0.3px] sm:tracking-[-0.55px]";
  const tabActive = "text-white";
  const tabIdle = "text-[#b3b3b3] hover:text-white";

  return (
    <nav className="w-full" data-name="nev - dark" aria-label="Main Navigation">
      {/* Black bar — Figma "nev - dark" */}
      <div className="flex items-center justify-between gap-2 sm:gap-6 h-[48px] sm:h-[56px] rounded-[32px] bg-[#262729] shadow-[0_18px_44px_rgba(0,0,0,0.18)] pl-4 min-[400px]:pl-5 sm:pl-6 pr-1.5 sm:pr-2">
        <div className="flex items-center gap-2.5 min-[400px]:gap-4 sm:gap-10 md:gap-20 min-w-0">
          <a
            href="/"
            aria-label="2x. home"
            className="font-bold text-[19px] min-[400px]:text-[22px] sm:text-[29px] text-white text-center tracking-[-1.1755px] leading-none shrink-0 transition-opacity hover:opacity-80"
            style={{ fontFamily: "'Inclusive Sans', sans-serif" }}
          >
            <span>2x</span>
            <span className="text-[#ff5100]">.</span>
          </a>

          <div
            className="flex items-center gap-2.5 min-[400px]:gap-3.5 sm:gap-4 leading-normal not-italic"
            style={{ fontFamily: "Inter, sans-serif" }}
          >
            {onPlayground ? (
              <button
                type="button"
                onClick={onPlayground}
                className={`${tabBase} ${active === "playground" ? tabActive : tabIdle}`}
              >
                Playground
              </button>
            ) : (
              <a
                href="/#playground"
                className={`${tabBase} ${active === "playground" ? tabActive : tabIdle}`}
              >
                Playground
              </a>
            )}

            {/* Case Story with animated tooltip */}
            <div className="relative inline-flex items-center">
              <button
                type="button"
                onMouseEnter={() => setShowCaseTooltip(true)}
                onMouseLeave={() => setShowCaseTooltip(false)}
                onClick={() => setShowCaseTooltip((prev) => !prev)}
                className={`${tabBase} ${tabIdle}`}
              >
                Case Story
              </button>

              <AnimatePresence>
                {showCaseTooltip && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.95 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="absolute top-[calc(100%+14px)] left-1/2 -translate-x-1/2 z-50 bg-[#1a1a1a] text-white text-[11.5px] sm:text-[12px] font-medium px-3.5 py-1.5 rounded-xl shadow-xl max-w-[calc(100vw-2rem)] whitespace-normal sm:whitespace-nowrap text-center sm:text-left pointer-events-none flex items-center gap-1.5 border border-white/10"
                  >
                    <span className="text-[#ff5100]">✨</span>
                    <span>My business story is coming soon. Stay tuned</span>
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-[5px] border-x-transparent border-b-[6px] border-b-[#1a1a1a]" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {onBuild ? (
              <button
                type="button"
                onClick={onBuild}
                className={`${tabBase} ${active === "build" ? tabActive : tabIdle}`}
              >
                Build
              </button>
            ) : (
              <a
                href="/build"
                className={`${tabBase} ${active === "build" ? tabActive : tabIdle}`}
              >
                Build
              </a>
            )}
          </div>
        </div>

        {/* Contact — white pill, as in the Figma design */}
        <a
          href="mailto:turashahsan8@gmail.com"
          className="shrink-0 inline-flex items-center justify-center h-[34px] sm:h-[38px] px-3 min-[400px]:px-4 sm:px-[18px] rounded-full bg-white text-[#1a1a1a] text-[13px] min-[400px]:text-[14px] sm:text-[18px] font-medium tracking-[-0.3px] sm:tracking-[-0.55px] leading-none transition-colors hover:bg-[#f0f0f0]"
          style={{ fontFamily: "Inter, sans-serif" }}
        >
          Contact
        </a>
      </div>

      {/* Sub-button pills — compact row under the black bar */}
      {showSubPills && (
        <div className="mt-2 sm:mt-2.5 grid grid-cols-3 sm:flex sm:justify-end items-center gap-2 sm:gap-3 w-full">
          <Pill
            label="View Design"
            shortLabel="Design"
            icon={<FigmaIcon size={14} strokeWidth={1.75} color="#707070" />}
            href="https://www.figma.com/proto/UIakmdXF7sal4uNvHR9whI/Turash-Ahsan-%E2%9C%A7-Design-File?page-id=134%3A14390&node-id=180-3183&viewport=60%2C222%2C0.04&t=30tNU6cmMi4KHq28-1&scaling=min-zoom&content-scaling=fixed"
          />
          <Pill
            label="Copy mail"
            shortLabel="Mail"
            icon={
              copied ? (
                <Tick01Icon size={14} strokeWidth={2.2} color="#16a34a" />
              ) : (
                <Copy01Icon size={14} strokeWidth={1.75} color="#707070" />
              )
            }
            onClick={handleCopyEmail}
            isCopied={copied}
          />
          <Pill
            label="Resume"
            shortLabel="CV"
            icon={<File01Icon size={14} strokeWidth={1.75} color="#707070" />}
            href="/Turash_Ahsan_resume.pdf"
          />
        </div>
      )}
    </nav>
  );
}
