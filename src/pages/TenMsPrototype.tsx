import React, { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import TenMsClassroomApp from "@/components/TenMs/TenMsClassroomApp";
import {
  SCREEN_PRESETS,
  type TenMsScreenId,
  isLandscapeScreen,
} from "@/components/TenMs/types";

type DesktopViewMode = "interactive" | "canvas";

/** Authentic iPhone 16 Pro Max hardware frame wrapping the 393×852 (or 852×393) viewport */
function Iphone16ProMaxFrame({
  landscape,
  children,
  scale = 1,
}: {
  landscape: boolean;
  children: React.ReactNode;
  scale?: number;
}) {
  // Exact bezel image is 445×893 around the 393×852 inner screen
  const frameW = landscape ? 893 : 445;
  const frameH = landscape ? 445 : 893;

  return (
    <div
      className="relative shrink-0 transition-transform duration-300 ease-out"
      style={{
        width: frameW * scale,
        height: frameH * scale,
      }}
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          width: frameW,
          height: frameH,
          transform: `scale(${scale})`,
        }}
      >
        {/* Screen Viewport (tucked 1.5-2px beneath the opaque titanium bezel PNG with zero gaps) */}
        <div
          className="absolute overflow-hidden bg-white shadow-2xl"
          style={
            landscape
              ? {
                  left: 15,
                  top: 21,
                  width: 860,
                  height: 399,
                  borderRadius: 54,
                }
              : {
                  left: 25,
                  top: 15,
                  width: 399,
                  height: 860,
                  borderRadius: 54,
                }
          }
        >
          {children}
        </div>

        {/* Authentic iPhone 16 Pro Max Titanium Bezel PNG overlay (exported from Figma 1946:1888, includes Dynamic Island + lens) */}
        <img
          src="/10ms/iphone-16-pro-max.png"
          alt="iPhone 16 Pro Max Frame"
          className="absolute pointer-events-none select-none z-40"
          draggable={false}
          style={
            landscape
              ? {
                  width: 445,
                  height: 893,
                  left: (893 - 445) / 2,
                  top: (445 - 893) / 2,
                  transform: "rotate(-90deg)",
                }
              : {
                  width: 445,
                  height: 893,
                  left: 0,
                  top: 0,
                }
          }
        />
      </div>
    </div>
  );
}

const CANVAS_ROWS: TenMsScreenId[][] = [
  ["loading", "fullscreen-controls", "fullscreen-clean"],
  ["teacher-inbox", "teacher-inbox-upload"],
  ["discussion", "discussion-input"],
  ["quiz", "quiz-popup", "fullscreen-quiz"],
  ["leave-alert", "class-rating"],
];

/* Animated oceanic blue-green gradient — same vibe as the case-study videos */
function OceanicGradientBg() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ background: "linear-gradient(180deg,#060a1c 0%,#0a1430 55%,#0d1b3d 100%)" }}>
      <motion.div className="absolute rounded-full"
        style={{ width: 720, height: 720, right: "-12%", top: "-28%",
          background: "radial-gradient(circle, rgba(0,190,95,0.42) 0%, rgba(0,190,95,0) 65%)",
          willChange: "transform" }}
        animate={{ x: [0, -190, 0], y: [0, 130, 0], scale: [1, 1.14, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div className="absolute rounded-full"
        style={{ width: 820, height: 820, left: "-16%", bottom: "-34%",
          background: "radial-gradient(circle, rgba(0,95,235,0.45) 0%, rgba(0,95,235,0) 65%)",
          willChange: "transform" }}
        animate={{ x: [0, 170, 0], y: [0, -120, 0], scale: [1, 1.1, 1] }}
        transition={{ duration: 17, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div className="absolute rounded-full"
        style={{ width: 560, height: 560, left: "38%", top: "34%",
          background: "radial-gradient(circle, rgba(0,170,190,0.26) 0%, rgba(0,170,190,0) 65%)",
          willChange: "transform" }}
        animate={{ x: [0, -240, 120, 0], y: [0, 150, -90, 0] }}
        transition={{ duration: 21, repeat: Infinity, ease: "easeInOut" }} />
    </div>
  );
}

function ChromeToggle({ show, onToggle }: { show: boolean; onToggle: () => void }) {
  return (
    <button type="button" aria-label={show ? "Hide controls" : "Show controls"}
      onClick={onToggle}
      className="fixed bottom-4 right-4 z-[70] size-9 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 flex items-center justify-center cursor-pointer opacity-40 hover:opacity-100 transition-all active:scale-90">
      <span className={`size-1.5 rounded-full transition-colors ${show ? "bg-[#37d675]" : "bg-white/80"}`} />
    </button>
  );
}

export default function TenMsPrototype() {
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => {
    if (typeof window === "undefined") return { w: 1440, h: 900 };
    return { w: window.innerWidth, h: window.innerHeight };
  });

  const [screen, setScreen] = useState<TenMsScreenId>(() => {
    if (typeof window === "undefined") return "teacher-inbox";
    const s = new URLSearchParams(window.location.search).get("screen") as TenMsScreenId | null;
    if (s && SCREEN_PRESETS.some((p) => p.id === s)) return s;
    return "loading";
  });

  const [desktopMode, setDesktopMode] = useState<DesktopViewMode>("interactive");
  const [showChrome, setShowChrome] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const update = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  // Update document title for clean link preview/tabs
  useEffect(() => {
    const prev = document.title;
    document.title = "10MS Live Class · Real-Time Prototype";
    return () => {
      document.title = prev;
    };
  }, []);

  const isDesktop = viewport.w >= 768;
  const isPhonePortrait = !isDesktop && viewport.w < viewport.h;
  const landscape = isLandscapeScreen(screen);

  const handleScreenChange = useCallback((next: TenMsScreenId) => {
    setScreen(next);
  }, []);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  // =========================================================================
  // PHONE VIEW (< 768px) — Exact Figma 1946:1043 ("UI's") frameless native UI
  // =========================================================================
  if (!isDesktop) {
    const shouldRotateLandscape = landscape && isPhonePortrait;

    return (
      <div className="fixed inset-0 w-full h-dvh overflow-hidden">
        <OceanicGradientBg />
        {shouldRotateLandscape ? (
          <div
            className="fixed top-1/2 left-1/2 overflow-hidden bg-white"
            style={{
              width: "100dvh",
              height: "100dvw",
              transform: "translate(-50%, -50%) rotate(90deg)",
              transformOrigin: "center center",
            }}
          >
            <TenMsClassroomApp
              screen={screen}
              onScreenChange={handleScreenChange}
              isFramedDesktop={false}
              instanceId="mobile"
            />
          </div>
        ) : (
          <div className="w-full h-full overflow-hidden bg-white">
            <TenMsClassroomApp
              screen={screen}
              onScreenChange={handleScreenChange}
              isFramedDesktop={false}
              instanceId="mobile"
            />
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // DESKTOP VIEW (>= 768px) — Exact Figma 1946:1542 ("Main Ui's") framed UI
  // =========================================================================
  const activePreset = SCREEN_PRESETS.find((p) => p.id === screen) ?? SCREEN_PRESETS[0];

  // Auto-scale iPhone bezel so it always fits cleanly inside desktop viewport without clipping
  const availH = Math.max(420, viewport.h - (showChrome ? 148 : 40));
  const availW = Math.max(520, viewport.w - 64);
  const baseW = landscape ? 893 : 445;
  const baseH = landscape ? 445 : 893;
  const deviceScale = Math.min(1, availH / baseH, availW / baseW);

  return (
    <div
      className="relative min-h-dvh w-full text-white flex flex-col justify-between overflow-x-hidden"
      style={{ fontFamily: "Inter, sans-serif" }}
    >
      <OceanicGradientBg />
      <ChromeToggle show={showChrome} onToggle={() => setShowChrome((v) => !v)} />
      {/* Subtle Desktop Studio Header */}
      {showChrome && (
      <header className="relative z-50 w-full px-5 sm:px-7 py-3 flex items-center justify-between gap-4 bg-black/25 backdrop-blur-md border-b border-white/[0.08]">
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="/"
            className="text-[18px] font-bold tracking-[-0.04em] text-white hover:opacity-80 transition-opacity shrink-0"
            style={{ fontFamily: "'Inclusive Sans', sans-serif" }}
            title="Back to 2x Portfolio"
          >
            2x<span className="text-[#ff5100]">.</span>
          </a>
          <span className="w-px h-4 bg-white/15 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-[13.5px] font-semibold text-white truncate flex items-center gap-2">
              <span>10MS Live Class</span>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#26c163]/15 text-[#37d675] text-[10.5px] font-medium">
                <span className="size-1.5 rounded-full bg-[#26c163]" />
                Real-Time Prototype
              </span>
            </h1>
            <p className="text-[11px] text-white/45 truncate hidden md:block">
              Desktop frame: Figma 1946:1542 · Phone native view: Figma 1946:1043
            </p>
          </div>
        </div>

        {/* Center Mode Switch */}
        <div className="flex items-center bg-white/[0.07] p-0.5 rounded-full border border-white/[0.08] shrink-0">
          <button
            type="button"
            onClick={() => setDesktopMode("interactive")}
            className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-all cursor-pointer ${
              desktopMode === "interactive"
                ? "bg-white text-[#1a1a1a] shadow-xs"
                : "text-white/70 hover:text-white"
            }`}
          >
            Interactive
          </button>
          <button
            type="button"
            onClick={() => setDesktopMode("canvas")}
            className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-all cursor-pointer ${
              desktopMode === "canvas"
                ? "bg-white text-[#1a1a1a] shadow-xs"
                : "text-white/70 hover:text-white"
            }`}
          >
            All 12 Screens
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden lg:inline-flex px-2.5 py-1 rounded-full bg-white/[0.06] text-white/60 text-[11px] font-medium tabular-nums">
            {landscape ? "852 × 393" : "393 × 852"} · {activePreset.label}
          </span>
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="px-3.5 py-1.5 rounded-full bg-[#26c163] hover:bg-[#1fa855] text-white text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedLink ? "Link Copied!" : "Copy Link"}
          </button>
        </div>
      </header>
      )}

      {/* Main Stage */}
      {desktopMode === "interactive" ? (
        <main className="relative z-10 flex-1 w-full flex flex-col items-center justify-center px-6 py-4 gap-4">
          <motion.div
            key={landscape ? "land" : "port"}
            initial={{ opacity: 0.7, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            className="flex items-center justify-center"
          >
            <Iphone16ProMaxFrame landscape={landscape} scale={deviceScale}>
              <TenMsClassroomApp
                screen={screen}
                onScreenChange={handleScreenChange}
                isFramedDesktop
                instanceId="desktop-live"
              />
            </Iphone16ProMaxFrame>
          </motion.div>
        </main>
      ) : (
        /* All 12 Screens Canvas Overview (Mirroring Figma Section 1946:1542 "Main Ui's") */
        <main className="relative z-10 flex-1 w-full px-8 py-10 overflow-y-auto">
          <div className="max-w-[1440px] mx-auto flex flex-col gap-12">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-[18px] font-semibold text-white">
                  Main Ui&apos;s · All 12 Framed Screens
                </h2>
                <p className="text-[12.5px] text-white/55 mt-0.5">
                  Mirrors Figma section 1946:1542. Click any screen to jump directly into its live interactive state.
                </p>
              </div>
              <span className="text-[11.5px] font-mono text-white/50 bg-black/25 px-3 py-1 rounded-full">
                Open on a phone for frameless native view (1946:1043)
              </span>
            </div>

            {CANVAS_ROWS.map((row, rIdx) => (
              <div
                key={rIdx}
                className="flex flex-wrap items-center justify-start gap-8 lg:gap-10"
              >
                {row.map((screenId) => {
                  const preset = SCREEN_PRESETS.find((p) => p.id === screenId)!;
                  const isLand = isLandscapeScreen(screenId);
                  const previewScale = isLand ? 0.42 : 0.48;
                  return (
                    <div
                      key={screenId}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setScreen(screenId);
                        setDesktopMode("interactive");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setScreen(screenId);
                          setDesktopMode("interactive");
                        }
                      }}
                      className="group flex flex-col items-start gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#26c163] rounded-[28px] cursor-pointer"
                    >
                      <div className="rounded-[26px] ring-1 ring-white/10 group-hover:ring-[#26c163] group-hover:ring-2 transition-all p-1 bg-black/15">
                        <Iphone16ProMaxFrame landscape={isLand} scale={previewScale}>
                          <div className="w-full h-full pointer-events-none">
                            <TenMsClassroomApp
                              screen={screenId}
                              onScreenChange={() => {}}
                              isFramedDesktop
                              staticPreview
                              instanceId={`canvas-${screenId}`}
                            />
                          </div>
                        </Iphone16ProMaxFrame>
                      </div>
                      <div className="flex items-center justify-between w-full px-1">
                        <span className="text-[12.5px] font-medium text-white/90 group-hover:text-[#37d675] transition-colors">
                          {preset.label}
                        </span>
                        <span className="text-[10.5px] font-mono text-white/40">
                          {preset.figmaNodeId}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </main>
      )}

      {/* Bottom Quick-Jump Screen Strip (Interactive Mode) */}
      {showChrome && desktopMode === "interactive" && (
        <footer className="relative z-50 w-full px-4 py-2.5 bg-black/25 backdrop-blur-md border-t border-white/[0.08]">
          <div className="max-w-[1400px] mx-auto flex items-center justify-center gap-1.5 overflow-x-auto no-scrollbar">
            {SCREEN_PRESETS.map((preset) => {
              const active = screen === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setScreen(preset.id)}
                  className={`px-3 py-1.5 rounded-full text-[11.5px] font-medium whitespace-nowrap transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? "bg-[#26c163] text-white shadow-sm"
                      : "bg-white/[0.06] text-white/70 hover:bg-white/[0.12] hover:text-white"
                  }`}
                >
                  <span>{preset.shortLabel}</span>
                  <span
                    className={`text-[9px] uppercase tracking-wider px-1 py-0.2 rounded ${
                      active ? "bg-white/20 text-white" : "bg-white/10 text-white/45"
                    }`}
                  >
                    {preset.orientation === "landscape" ? "L" : "P"}
                  </span>
                </button>
              );
            })}
          </div>
        </footer>
      )}
    </div>
  );
}
