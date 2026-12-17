import { useEffect, useRef, useState } from "react";
import { FigmaIcon, Copy01Icon, File01Icon, Tick01Icon } from "hugeicons-react";
import { BorderBeam } from "border-beam";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

type PillProps = {
  label: string;
  icon: React.ReactNode;
  onClick?: () => void;
  href?: string;
  isCopied?: boolean;
};

function Pill({ label, icon, onClick, href, isCopied }: PillProps) {
  const [isHovered, setIsHovered] = useState(false);

  const content = (
    <div
      className="relative h-[38px] py-[4px] px-[14px] rounded-full shrink-0 bg-[#F4F4F4] shadow-[0_10px_30px_rgba(0,0,0,0.14)] transition-all duration-200 flex items-center justify-start gap-[6px] hover:bg-[#ebebeb] cursor-pointer select-none active:scale-95"
      data-name="PopperAnchor"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <span className="relative shrink-0 size-[14px] flex items-center justify-center">
        {icon}
      </span>
      <span className="font-medium leading-[20px] not-italic text-[#707070] text-[14px] tracking-[0.2px] whitespace-nowrap">
        {isCopied ? "Copied!" : label}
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
        className="block w-auto rounded-full overflow-visible"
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
      className="block w-auto rounded-full overflow-visible"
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
  /** Kept for compatibility — sub-buttons now live in the hamburger menu */
  showSubPills?: boolean;
};

/** Scroll distance (px) after which the bottom floating navbar takes over. */
const SCROLL_THRESHOLD = 40;

/**
 * Two-state navbar (SHORIF's spec, same on phone + desktop):
 *
 * State 1 — at the top of the page: only the 2x. logo (left) and a Contact
 * button (right). No bar, no tabs, no background/blur behind it.
 *
 * State 2 — after scrolling a little: logo + Contact fade up and away, and
 * the black floating navbar from Figma ("nev - dark": #262729, 32px radius)
 * slides up from the bottom — logo, Playground · Case Story · Build tabs,
 * and a hamburger instead of Contact. The hamburger opens the three
 * sub-buttons (View Design / Copy mail / Resume) as floating pills above
 * the bar. Scrolling back to the top returns to State 1.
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

  // Close the menu on outside click / Escape.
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

  const tabBase =
    "font-medium whitespace-nowrap transition-colors cursor-pointer select-none " +
    "text-[12px] min-[360px]:text-[13px] min-[400px]:text-[14px] sm:text-[16px] md:text-[18px] tracking-[-0.3px] sm:tracking-[-0.55px]";
  const tabActive = "text-white";
  const tabIdle = "text-[#b3b3b3] hover:text-white";

  const logo = (dark: boolean) => (
    <a
      href="/"
      aria-label="2x. home"
      className={`font-bold text-[22px] sm:text-[29px] text-center tracking-[-1.1755px] leading-none shrink-0 transition-opacity hover:opacity-80 ${
        dark ? "text-white" : "text-[#111111]"
      }`}
      style={{ fontFamily: "'Inclusive Sans', sans-serif" }}
    >
      <span>2x</span>
      <span className="text-[#ff5100]">.</span>
    </a>
  );

  return (
    <>
      {/* State 1 — top of page: logo + Contact only, no bar, no blur */}
      <div
        aria-hidden={scrolled}
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ease-out motion-reduce:transition-none ${
          scrolled
            ? "opacity-0 -translate-y-5 invisible pointer-events-none"
            : "opacity-100 translate-y-0 visible"
        }`}
      >
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-[27px] h-[68px] sm:h-[76px] flex items-center justify-between">
          {logo(false)}
          <a
            href="mailto:turashahsan8@gmail.com"
            className="shrink-0 inline-flex items-center justify-center h-[38px] px-[18px] rounded-full bg-[#111111] text-white text-[15px] sm:text-[18px] font-medium tracking-[-0.3px] sm:tracking-[-0.55px] leading-none transition-colors hover:bg-black"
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
          {/* Hamburger menu — floating sub-button pills above the bar */}
          <AnimatePresence>
            {menuOpen && scrolled && (
              <motion.div
                initial={{ opacity: 0, y: reduceMotion ? 0 : 10, scale: reduceMotion ? 1 : 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: reduceMotion ? 0 : 10, scale: reduceMotion ? 1 : 0.96 }}
                transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}
                className="absolute bottom-[calc(100%+10px)] right-0 flex flex-col items-end gap-2"
              >
                <Pill
                  label="View Design"
                  icon={<FigmaIcon size={14} strokeWidth={1.75} color="#707070" />}
                  href="https://www.figma.com/proto/UIakmdXF7sal4uNvHR9whI/Turash-Ahsan-%E2%9C%A7-Design-File?page-id=134%3A14390&node-id=180-3183&viewport=60%2C222%2C0.04&t=30tNU6cmMi4KHq28-1&scaling=min-zoom&content-scaling=fixed"
                />
                <Pill
                  label="Copy mail"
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
                  icon={<File01Icon size={14} strokeWidth={1.75} color="#707070" />}
                  href="/Turash_Ahsan_resume.pdf"
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Black bar — Figma "nev - dark" */}
          <div className="flex items-center gap-2 min-[400px]:gap-3 sm:gap-5 h-[50px] sm:h-[56px] max-w-[calc(100vw-24px)] rounded-[32px] bg-[#262729] shadow-[0_18px_44px_rgba(0,0,0,0.28)] pl-4 min-[400px]:pl-5 sm:pl-6 pr-1.5 sm:pr-2">
            {logo(true)}

            <div
              className="flex items-center gap-2.5 min-[400px]:gap-3.5 sm:gap-4 leading-normal not-italic min-w-0"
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

              {/* Case Story with animated tooltip (opens upward from the bottom bar) */}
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
                  {showCaseTooltip && scrolled && (
                    <motion.div
                      initial={{ opacity: 0, y: reduceMotion ? 0 : 6, scale: reduceMotion ? 1 : 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: reduceMotion ? 0 : 6, scale: reduceMotion ? 1 : 0.95 }}
                      transition={{ duration: reduceMotion ? 0 : 0.18, ease: "easeOut" }}
                      className="absolute bottom-[calc(100%+14px)] left-1/2 -translate-x-1/2 z-50 bg-[#1a1a1a] text-white text-[11.5px] sm:text-[12px] font-medium px-3.5 py-1.5 rounded-xl shadow-xl max-w-[calc(100vw-2rem)] whitespace-normal sm:whitespace-nowrap text-center sm:text-left pointer-events-none flex items-center gap-1.5 border border-white/10"
                    >
                      <span className="text-[#ff5100]">✨</span>
                      <span>My business story is coming soon. Stay tuned</span>
                      <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-[5px] border-x-transparent border-t-[6px] border-t-[#1a1a1a]" />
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

            {/* Hamburger — replaces Contact in the bottom bar */}
            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-haspopup="true"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="shrink-0 inline-flex items-center justify-center size-[38px] sm:size-[40px] rounded-full bg-white text-[#1a1a1a] transition-colors hover:bg-[#f0f0f0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5100]/60 cursor-pointer"
            >
              <span className="relative block w-[16px] h-[12px]" aria-hidden="true">
                <span
                  className={`absolute left-0 w-full h-[2px] rounded-full bg-current transition-all duration-200 motion-reduce:transition-none ${
                    menuOpen ? "top-[5px] rotate-45" : "top-0"
                  }`}
                />
                <span
                  className={`absolute left-0 top-[5px] w-full h-[2px] rounded-full bg-current transition-all duration-200 motion-reduce:transition-none ${
                    menuOpen ? "opacity-0" : "opacity-100"
                  }`}
                />
                <span
                  className={`absolute left-0 w-full h-[2px] rounded-full bg-current transition-all duration-200 motion-reduce:transition-none ${
                    menuOpen ? "top-[5px] -rotate-45" : "top-[10px]"
                  }`}
                />
              </span>
            </button>
          </div>
        </nav>
      </div>
    </>
  );
}
