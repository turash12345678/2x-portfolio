import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  FigmaIcon,
  Copy01Icon,
  File01Icon,
  Tick01Icon,
  Menu01Icon,
  Cancel01Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { BorderBeam } from "border-beam";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

const FIGMA_URL =
  "https://www.figma.com/proto/UIakmdXF7sal4uNvHR9whI/Turash-Ahsan-%E2%9C%A7-Design-File?page-id=134%3A14390&node-id=180-3183&viewport=60%2C222%2C0.04&t=30tNU6cmMi4KHq28-1&scaling=min-zoom&content-scaling=fixed";

type PillProps = {
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  onClick?: () => void;
  href?: string;
  isCopied?: boolean;
  /** Dark variant for the mobile floating menu (no white background) */
  dark?: boolean;
};

function Pill({ label, shortLabel, icon, onClick, href, isCopied, dark }: PillProps) {
  const [isHovered, setIsHovered] = useState(false);

  const base = dark
    ? "relative h-[38px] py-[4px] px-[14px] rounded-full shrink-0 " +
      "bg-[#262729] border border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.28)] transition-all duration-200 flex items-center gap-[6px] " +
      "hover:bg-[#333436] cursor-pointer select-none active:scale-95"
    : "relative h-[34px] sm:h-[36px] py-[3px] sm:py-[4px] px-[8px] sm:px-[14px] rounded-full shrink-0 " +
      "bg-[#F4F4F4] transition-all duration-200 flex items-center gap-[4px] sm:gap-[6px] " +
      "hover:bg-[#ebebeb] cursor-pointer select-none active:scale-95";

  const labelClass =
    "font-medium leading-[20px] not-italic text-[12px] sm:text-[14px] tracking-[0.2px] whitespace-nowrap " +
    (dark ? "text-white" : "text-[#707070]");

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
            <span className="inline sm:hidden">{shortLabel || label}</span>
            <span className="hidden sm:inline">{label}</span>
          </>
        )}
      </span>
    </div>
  );

  const beam = (child: React.ReactNode) => (
    <BorderBeam
      size="sm"
      colorVariant="sunset"
      theme={dark ? "dark" : "light"}
      borderRadius={999}
      duration={1.0}
      brightness={1.85}
      saturation={1.6}
      strength={1.0}
      active={isHovered}
      className="block w-auto rounded-full overflow-visible"
    >
      {child}
    </BorderBeam>
  );

  if (href) {
    return beam(
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5100]/50"
      >
        {content}
      </a>
    );
  }

  return beam(
    <button
      type="button"
      onClick={onClick}
      className="block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5100]/50"
    >
      {content}
    </button>
  );
}

type NavbarV2Props = {
  /** Which tab is active: "playground" on home, "build" on Build + detail pages */
  active?: "playground" | "build" | "none";
  /** In-app navigation handlers; fall back to plain links when not provided */
  onPlayground?: () => void;
  onBuild?: () => void;
  /** Kept for compatibility */
  showSubPills?: boolean;
};

/** Scroll distance (px) after which the mobile bottom navbar takes over. */
const SCROLL_THRESHOLD = 40;

/**
 * Navbar — two behaviours, split by breakpoint:
 *
 * Desktop (sm and up): SHORIF's original navbar, exactly as it was before
 * Muse touched it — fixed top header (translucent, softens on scroll),
 * 2x. logo, Playground · Case Story · Build tabs (Case Story grey with its
 * tooltip), and the View Design / Copy mail / Resume pills on the right.
 *
 * Mobile (below sm): the two-state navbar SHORIF asked for — State 1 at the
 * top shows only the 2x. logo + Contact; after a small scroll those fade up
 * and the black floating bar ("nev - dark") slides up from the bottom with
 * logo, tabs and a hamburger that opens the three sub-buttons as dark
 * floating pills (no white background).
 */
export default function NavbarV2({
  active = "playground",
  onPlayground,
  onBuild,
}: NavbarV2Props) {
  const [copied, setCopied] = useState(false);
  const [showCaseTooltip, setShowCaseTooltip] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      setScrolled(window.scrollY > SCROLL_THRESHOLD);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Back at the top: close the hamburger menu + tooltip.
  useEffect(() => {
    if (!scrolled) {
      setMenuOpen(false);
      setShowCaseTooltip(false);
    }
  }, [scrolled]);

  // Close the mobile menu on outside click / Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText("turashahsan8@gmail.com");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const pillIcon = (icon: typeof FigmaIcon, dark?: boolean) => (
    <HugeiconsIcon
      icon={icon}
      size={14}
      strokeWidth={1.75}
      color={dark ? "#b3b3b3" : "#707070"}
    />
  );

  const subPills = (dark?: boolean) => (
    <>
      <Pill
        dark={dark}
        label="View Design"
        shortLabel="Design"
        icon={pillIcon(FigmaIcon, dark)}
        href={FIGMA_URL}
      />
      <Pill
        dark={dark}
        label="Copy mail"
        shortLabel="Mail"
        icon={
          copied ? (
            <HugeiconsIcon icon={Tick01Icon} size={14} strokeWidth={2} color="#16a34a" />
          ) : (
            pillIcon(Copy01Icon, dark)
          )
        }
        onClick={handleCopyEmail}
        isCopied={copied}
      />
      <Pill
        dark={dark}
        label="Resume"
        shortLabel="CV"
        icon={pillIcon(File01Icon, dark)}
        href="/Turash_Ahsan_resume.pdf"
      />
    </>
  );

  const caseStoryTab = (className: string, tooltipBelow: boolean) => (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onMouseEnter={() => setShowCaseTooltip(true)}
        onMouseLeave={() => setShowCaseTooltip(false)}
        onClick={() => setShowCaseTooltip((prev) => !prev)}
        className={className}
      >
        Case Story
      </button>

      <AnimatePresence>
        {showCaseTooltip && (
          <motion.div
            initial={{ opacity: 0, y: reduceMotion ? 0 : tooltipBelow ? 6 : -6, scale: reduceMotion ? 1 : 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : tooltipBelow ? 6 : -6, scale: reduceMotion ? 1 : 0.95 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: "easeOut" }}
            className={`absolute ${
              tooltipBelow ? "top-[calc(100%+8px)]" : "bottom-[calc(100%+14px)]"
            } left-1/2 -translate-x-1/2 z-50 bg-[#1a1a1a] text-white text-[11.5px] sm:text-[12px] font-medium px-3.5 py-1.5 rounded-xl shadow-xl max-w-[calc(100vw-2rem)] whitespace-normal sm:whitespace-nowrap text-center sm:text-left pointer-events-none flex items-center gap-1.5 border border-white/10`}
          >
            <HugeiconsIcon icon={SparklesIcon} size={14} strokeWidth={1.75} color="#ff5100" />
            <span>My business story is coming soon. Stay tuned</span>
            <div
              className={`absolute ${
                tooltipBelow
                  ? "bottom-full border-b-[6px] border-b-[#1a1a1a]"
                  : "top-full border-t-[6px] border-t-[#1a1a1a]"
              } left-1/2 -translate-x-1/2 w-0 h-0 border-x-[5px] border-x-transparent`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const logo = (dark: boolean, sizeClass: string) => (
    <a
      href="/"
      aria-label="2x. home"
      className={`font-bold ${sizeClass} text-center tracking-[-1.1755px] leading-none shrink-0 transition-opacity hover:opacity-80 ${
        dark ? "text-white" : "text-black"
      }`}
      style={{ fontFamily: "'Inclusive Sans', sans-serif" }}
    >
      <span>2x</span>
      <span className="text-[#ff5100]">.</span>
    </a>
  );

  /* ---------------- Desktop: original navbar (pre-Muse design) ---------------- */
  const desktopNav = (
    <header
      className={`hidden sm:block fixed top-0 left-0 right-0 w-full z-50 transition-all duration-300 ${
        scrolled
          ? "bg-[#fefefe]/88 backdrop-blur-md border-b border-black/[0.06] shadow-xs py-3.5"
          : "bg-[#fefefe]/40 backdrop-blur-xs py-5"
      }`}
    >
      <div className="w-full max-w-[1600px] mx-auto px-6 md:px-8 lg:px-12 flex items-center">
        <nav
          className="w-full flex items-center justify-between gap-6"
          data-name="default-version-2"
          aria-label="Main Navigation"
        >
          {/* Left: Brand Monogram + Navigation Links */}
          <div className="flex items-center gap-6 md:gap-8 min-w-0">
            {logo(false, "text-[29px]")}

            <div
              className="flex font-medium gap-5 items-center leading-normal not-italic text-[16px] md:text-[18px] tracking-[-0.5516px] whitespace-nowrap"
              style={{ fontFamily: "Inter, sans-serif" }}
            >
              {onPlayground ? (
                <button
                  type="button"
                  onClick={onPlayground}
                  className="text-black transition-colors hover:text-[#ff5100] cursor-pointer select-none font-medium"
                >
                  Playground
                </button>
              ) : (
                <a href="/#playground" className="text-black transition-colors hover:text-[#ff5100]">
                  Playground
                </a>
              )}

              {caseStoryTab(
                "text-[#999] hover:text-[#555] cursor-pointer transition-colors select-none font-medium",
                true
              )}

              {onBuild ? (
                <button
                  type="button"
                  onClick={onBuild}
                  className="text-black transition-colors hover:text-[#ff5100] cursor-pointer select-none font-medium"
                >
                  Build
                </button>
              ) : (
                <a href="/build" className="text-black transition-colors hover:text-[#ff5100]">
                  Build
                </a>
              )}
            </div>
          </div>

          {/* Right: Action Pills (View Design, Copy mail, Resume) */}
          <div className="flex items-center gap-3 shrink-0">{subPills()}</div>
        </nav>
      </div>
    </header>
  );

  /* ---------------- Mobile: two-state navbar ---------------- */
  const tabBase =
    "font-medium whitespace-nowrap transition-colors cursor-pointer select-none " +
    "text-[12px] min-[360px]:text-[13px] min-[400px]:text-[14px] tracking-[-0.3px]";
  const tabActive = "text-white";
  const tabIdle = "text-[#b3b3b3] hover:text-white";

  const mobileNav = (
    <div className="sm:hidden">
      {/* State 1 — top of page: logo + Contact only, no bar, no blur */}
      <div
        aria-hidden={scrolled}
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ease-out motion-reduce:transition-none ${
          scrolled
            ? "opacity-0 -translate-y-5 invisible pointer-events-none"
            : "opacity-100 translate-y-0 visible"
        }`}
      >
        <div className="w-full mx-auto px-4 h-[68px] flex items-center justify-between">
          {logo(false, "text-[22px]")}
          <a
            href="mailto:turashahsan8@gmail.com"
            className="shrink-0 inline-flex items-center justify-center h-[38px] px-[18px] rounded-full bg-[#111111] text-white text-[15px] font-medium tracking-[-0.3px] leading-none transition-colors hover:bg-black"
            style={{ fontFamily: "Inter, sans-serif" }}
          >
            Contact
          </a>
        </div>
      </div>

      {/* State 2 — scrolled: black floating navbar rises from the bottom */}
      <div
        className="fixed inset-x-0 z-50 flex justify-center px-3 pointer-events-none"
        style={{ bottom: "max(14px, env(safe-area-inset-bottom))" }}
      >
        <nav
          ref={navRef}
          aria-label="Main Navigation"
          aria-hidden={!scrolled}
          data-name="nev - dark"
          className={`relative pointer-events-auto transition-all duration-300 ease-out motion-reduce:transition-none ${
            scrolled
              ? "opacity-100 translate-y-0 visible"
              : "opacity-0 translate-y-[160%] invisible pointer-events-none"
          }`}
        >
          {/* Hamburger menu — dark floating sub-button pills above the bar */}
          <AnimatePresence>
            {menuOpen && scrolled && (
              <motion.div
                initial={{ opacity: 0, y: reduceMotion ? 0 : 10, scale: reduceMotion ? 1 : 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: reduceMotion ? 0 : 10, scale: reduceMotion ? 1 : 0.96 }}
                transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}
                className="absolute bottom-[calc(100%+10px)] right-0 flex flex-col items-end gap-2"
              >
                {subPills(true)}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Black bar — Figma "nev - dark" */}
          <div className="flex items-center gap-2 min-[400px]:gap-3 h-[50px] max-w-[calc(100vw-24px)] rounded-[32px] bg-[#262729] shadow-[0_18px_44px_rgba(0,0,0,0.28)] pl-4 min-[400px]:pl-5 pr-1.5">
            {logo(true, "text-[22px]")}

            <div
              className="flex items-center gap-2.5 min-[400px]:gap-3.5 leading-normal not-italic min-w-0"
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

              {caseStoryTab(`${tabBase} ${tabIdle}`, false)}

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

            {/* Hamburger — transparent, no white background */}
            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-haspopup="true"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="shrink-0 inline-flex items-center justify-center size-[38px] rounded-full bg-transparent text-white transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5100]/60 cursor-pointer"
            >
              <HugeiconsIcon
                icon={menuOpen ? Cancel01Icon : Menu01Icon}
                size={20}
                strokeWidth={1.75}
                color="currentColor"
              />
            </button>
          </div>
        </nav>
      </div>
    </div>
  );

  return (
    <>
      {desktopNav}
      {mobileNav}
    </>
  );
}
