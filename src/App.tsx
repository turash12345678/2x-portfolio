import { useState, useEffect, lazy, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Lenis from "lenis";
import { animate, stagger } from "animejs";
import DotGrid from "@/components/DotGrid/DotGrid";
import VideoCard from "@/components/VideoCard/VideoCard";
import VideoLightboxModal from "@/components/VideoLightbox/VideoLightboxModal";
import Component from "@/imports/Component1/index";
import Component1_1 from "@/imports/Component1-1/index";
import Dashboard, { type SiteContent } from "@/pages/Dashboard";
import { getCachedContent, fetchGlobalContent, saveGlobalContent } from "@/services/db";
import { siteConfig, NAVBAR_VERSION } from "@/config/site";
import NavbarV2 from "@/components/Navbar/NavbarV2";
import TweetsMasonryGrid from "@/components/TweetsGrid/TweetsMasonryGrid";
import TweetLightboxModal from "@/components/TweetsGrid/TweetLightboxModal";
import { DEMO_TWEETS } from "@/types/tweet";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  NewTwitterIcon,
  Facebook02Icon,
  WhatsappIcon,
  InstagramIcon,
  Linkedin02Icon,
  SlidersHorizontalIcon,
  SquareLock01Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import svgPaths from "@/imports/Desktop3/svg-kyk0s1v2sg";
import imgAvatar from "@/imports/Desktop3/72045e7df721190a6b214bc6d3bf1f20b56300de.png";
import imgVideoThumb from "@/imports/Desktop3/749cd5750ae3155ad330123057def42bde6aceee.png";
import imgVideoThumb2 from "@/imports/Desktop3/9404713afb5bab1fa0aba27e8f5b6f787f9f0da9.png";

const Minecraft = lazy(() => import("@/pages/Minecraft"));
const DepthPlus = lazy(() => import("@/pages/DepthPlus"));
const MinecraftDetail = lazy(() => import("@/pages/MinecraftDetail"));
const Build = lazy(() => import("@/pages/Build"));
const CaseStory = lazy(() => import("@/pages/CaseStory"));
const TenMinuteSchool = lazy(() => import("@/pages/TenMinuteSchool"));
const TenMsPrototype = lazy(() => import("@/pages/TenMsPrototype"));
const TenMinuteSchoolInteractive = lazy(() => import("@/pages/TenMinuteSchoolInteractive"));

const ACCESS_KEY = "200836";

const VIDEO_IMAGES = [imgVideoThumb, imgVideoThumb, imgVideoThumb, imgVideoThumb2];

function isDepthPlusLocation(): boolean {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return (
    path === "/depth-plus" ||
    path === "/build/depth-plus" ||
    hash === "#depth-plus" ||
    hash === "#build/depth-plus"
  );
}

function isBuildLocation(): boolean {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return path === "/build" || hash === "#build";
}

function isMinecraftDetailLocation(): boolean {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return path === "/build/minecraft" || hash === "#build/minecraft";
}

function isTenMinuteSchoolLocation(): boolean {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return (
    path === "/case-story/10-minute-school" ||
    path === "/10-minute-school" ||
    hash === "#case-story/10-minute-school"
  );
}

function isTenMinuteSchoolInteractiveLocation(): boolean {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname.replace(/\/+$/, "").toLowerCase();
  return path === "/case-story/10-minute-school/interactive";
}

function isCaseStoryLocation(): boolean {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return path === "/case-story" || hash === "#case-story";
}

function isTenMsPrototypeLocation(): boolean {
  if (typeof window === "undefined") return false;
  const cleanPath = window.location.pathname.replace(/\/+$/, "").toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (
    cleanPath === "/10ms" ||
    cleanPath === "/10ms-prototype" ||
    cleanPath === "/prototype" ||
    hash === "#10ms" ||
    hash === "#10ms-prototype"
  ) {
    return true;
  }
  return new URLSearchParams(window.location.search).get("prototype") === "10ms";
}

function isMinecraftLocation(): boolean {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return (
    path === "/minecraft" ||
    path === "/nightcraft" ||
    hash === "#minecraft" ||
    hash === "#nightcraft"
  );
}

function parseBold(text: string): React.ReactNode {
  const parts = text.split(/\*\*(.*?)\*\*/g);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-bold text-[#1a1a1a]">
        {part}
      </strong>
    ) : (
      part
    )
  );
}

type Tab = "shorts" | "tweets";

export default function App() {
  // Synchronous state initialization from local cache for instant render on reload
  const [content, setContent] = useState<SiteContent>(getCachedContent);
  const [page, setPage] = useState<
    | "home"
    | "dashboard"
    | "minecraft"
    | "depth-plus"
    | "minecraft-detail"
    | "build"
    | "case-story"
    | "ten-minute-school"
    | "tenms-prototype"
    | "ten-minute-school-interactive"
  >(() =>
    isTenMsPrototypeLocation()
      ? "tenms-prototype"
      : isMinecraftDetailLocation()
      ? "minecraft-detail"
      : isMinecraftLocation()
        ? "minecraft"
        : isDepthPlusLocation()
          ? "depth-plus"
          : isBuildLocation()
            ? "build"
            : isTenMinuteSchoolInteractiveLocation()
              ? "ten-minute-school-interactive"
              : isTenMinuteSchoolLocation()
                ? "ten-minute-school"
                : isCaseStoryLocation()
                ? "case-story"
                : "home"
  );
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("shorts");
  const [filterTooltip, setFilterTooltip] = useState(false);
  const [showInstaToast, setShowInstaToast] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [tweetLightboxIndex, setTweetLightboxIndex] = useState<number | null>(null);

  const openMinecraft = () => {
    setPage("minecraft");
    try {
      window.history.pushState({}, "", "/minecraft");
    } catch {}
  };

  const openDepthPlus = () => {
    setPage("depth-plus");
    try {
      window.history.pushState({}, "", "/depth-plus");
      window.scrollTo({ top: 0 });
    } catch {}
  };

  const openMinecraftDetail = () => {
    setPage("minecraft-detail");
    try {
      window.history.pushState({}, "", "/build/minecraft");
      window.scrollTo({ top: 0 });
    } catch {}
  };

  const openBuild = () => {
    setPage("build");
    try {
      window.history.pushState({}, "", "/build");
      window.scrollTo({ top: 0 });
    } catch {}
  };

  const openCaseStory = () => {
    setPage("case-story");
    try {
      window.history.pushState({}, "", "/case-story");
      window.scrollTo({ top: 0 });
    } catch {}
  };

  const openTenMinuteSchool = () => {
    setPage("ten-minute-school");
    try {
      window.history.pushState({}, "", "/case-story/10-minute-school");
      window.scrollTo({ top: 0 });
    } catch {}
  };

  const returnToBuild = () => {
    setPage("build");
    try {
      window.history.pushState({}, "", "/build");
      window.scrollTo({ top: 0 });
    } catch {}
  };

  const scrollToPlayground = () => {
    document
      .getElementById("playground")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const returnToPlayground = () => {
    setPage("home");
    try {
      window.history.pushState({}, "", "/#playground");
    } catch {}
    window.setTimeout(() => {
      document
        .getElementById("playground")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

  const returnHome = () => {
    setPage("home");
    try {
      window.history.pushState({}, "", "/");
    } catch {}
  };

  useEffect(() => {
    const onPopState = () => {
      setPage(
        isTenMsPrototypeLocation()
          ? "tenms-prototype"
          : isMinecraftDetailLocation()
          ? "minecraft-detail"
          : isMinecraftLocation()
            ? "minecraft"
            : isDepthPlusLocation()
              ? "depth-plus"
              : isBuildLocation()
                ? "build"
                : isTenMinuteSchoolInteractiveLocation()
                  ? "ten-minute-school-interactive"
                  : isTenMinuteSchoolLocation()
                    ? "ten-minute-school"
                  : isCaseStoryLocation()
                    ? "case-story"
                    : "home"
      );
    };
    window.addEventListener("popstate", onPopState);
    window.addEventListener("hashchange", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("hashchange", onPopState);
    };
  }, []);

  // Lenis Smooth Scroll initialization (only active on home page so Minecraft canvas handles native wheel/touch)
  useEffect(() => {
    if (page !== "home") return;
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [page]);

  // Anime.js smooth text reveal animation on load
  useEffect(() => {
    if (page !== "home") return;
    try {
      animate(".anime-reveal", {
        translateY: [28, 0],
        opacity: [0, 1],
        ease: "outExpo",
        duration: 1100,
        delay: stagger(130, { start: 150 }),
      });
    } catch (err) {
      console.warn("Anime.js reveal error:", err);
    }
  }, [page]);

  useEffect(() => {
    fetchGlobalContent().then((data) => {
      if (data) setContent(data);
    });
  }, []);

  const handleSaveContent = async (updated: SiteContent): Promise<boolean> => {
    setContent(updated);
    const ok = await saveGlobalContent(updated);
    return ok;
  };

  const handlePinSubmit = () => {
    if (pin === ACCESS_KEY) {
      setIsAuthenticated(true);
      setShowPinModal(false);
      setPin("");
      setPage("dashboard");
    } else {
      setPinError(true);
      setPin("");
      setTimeout(() => setPinError(false), 600);
    }
  };

  // Sort videos: Pinned shorts first, then order of addition (recent first)
  const displayVideos = [...content.videos].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return 0;
  });

  // Display user's uploaded tweets/pins; fallback to DEMO_TWEETS only when gallery is completely empty
  const validUserTweets = (content.tweets || []).filter(
    (t) => t && t.image && !t.image.startsWith("blob:")
  );
  const displayTweets = validUserTweets.length > 0 ? validUserTweets : DEMO_TWEETS;

  if (page === "tenms-prototype") {
    return (
      <Suspense
        fallback={
          <div className="fixed inset-0 bg-[#242424] flex items-center justify-center text-[13px] text-white/70 font-medium">
            Loading 10MS Prototype...
          </div>
        }
      >
        <TenMsPrototype />
      </Suspense>
    );
  }

  if (page === "dashboard") {
    return (
      <Dashboard
        content={content}
        onSave={handleSaveContent}
        onExit={returnHome}
      />
    );
  }

  if (page === "depth-plus") {
    return (
      <Suspense
        fallback={
          <div className="fixed inset-0 bg-[#fefefe] flex items-center justify-center text-[13px] text-[#666] font-medium">
            Loading Depth Plus...
          </div>
        }
      >
        <DepthPlus onBack={returnToBuild} />
      </Suspense>
    );
  }

  if (page === "minecraft-detail") {
    return (
      <Suspense
        fallback={
          <div className="fixed inset-0 bg-[#fefefe] flex items-center justify-center text-[13px] text-[#666] font-medium">
            Loading Minecraft...
          </div>
        }
      >
        <MinecraftDetail onBack={returnToBuild} onOpenCanvas={openMinecraft} />
      </Suspense>
    );
  }

  if (page === "build") {
    return (
      <Suspense
        fallback={
          <div className="fixed inset-0 bg-[#fefefe] flex items-center justify-center text-[13px] text-[#666] font-medium">
            Loading Build...
          </div>
        }
      >
        <Build
          onOpenDepthPlus={openDepthPlus}
          onOpenMinecraftDetail={openMinecraftDetail}
          onPlayground={returnToPlayground}
        />
      </Suspense>
    );
  }

  if (page === "case-story") {
    return (
      <Suspense
        fallback={
          <div className="fixed inset-0 bg-[#fefefe] flex items-center justify-center text-[13px] text-[#666] font-medium">
            Loading Case Story...
          </div>
        }
      >
        <CaseStory
          onOpenTenMinuteSchool={openTenMinuteSchool}
          onPlayground={returnToPlayground}
          onBuild={openBuild}
        />
      </Suspense>
    );
  }

  if (page === "ten-minute-school") {
    return (
      <Suspense
        fallback={
          <div className="fixed inset-0 bg-[#f7f3ec] flex items-center justify-center text-[13px] text-[#666] font-medium">
            Loading 10 Minute School...
          </div>
        }
      >
        <TenMinuteSchool
          onBack={openCaseStory}
          onPlayground={returnToPlayground}
          onBuild={openBuild}
        />
      </Suspense>
    );
  }

  if (page === "ten-minute-school-interactive") {
    return (
      <Suspense
        fallback={
          <div className="fixed inset-0 bg-[#f4f3ef] flex items-center justify-center text-[13px] text-[#666] font-medium">
            Loading Interactive Story...
          </div>
        }
      >
        <TenMinuteSchoolInteractive />
      </Suspense>
    );
  }

  if (page === "minecraft") {
    return (
      <Suspense
        fallback={
          <div className="fixed inset-0 bg-[#f6f6f8] flex items-center justify-center text-[13px] text-[#666] font-medium">
            Loading Minecraft Canvas...
          </div>
        }
      >
        <Minecraft onBack={returnHome} />
      </Suspense>
    );
  }

  return (
    <div className="min-h-full bg-[#fefefe] pb-28 sm:pb-0" style={{ fontFamily: "Inter, sans-serif" }}>

      {/* Navbar: original desktop design (sm+), two-state bottom bar on mobile */}
      {NAVBAR_VERSION === 2 ? (
        <NavbarV2
          active="playground"
          onPlayground={scrollToPlayground}
          onCaseStory={openCaseStory}
          onBuild={openBuild}
        />
      ) : (
        <header className="fixed top-0 left-0 right-0 w-full z-50 px-3 pt-3 sm:px-6 sm:pt-4 lg:px-[27px]">
          <div className="w-full max-w-[1440px] mx-auto">
            <Component property1="nev - dark" className="w-full" />
          </div>
        </header>
      )}

      {/* Hero */}
      <section className="relative pt-[92px] sm:pt-[96px] md:pt-[110px] pb-10 sm:pb-14 md:pb-18 flex items-center justify-center overflow-hidden min-h-[500px] md:min-h-[640px] w-full">
        <div className="absolute inset-0">
          <DotGrid
            dotSize={4} gap={10} baseColor="#fbfbfb" activeColor="#a29eb3"
            proximity={150} speedTrigger={170} shockRadius={500}
            shockStrength={3} maxSpeed={2500} resistance={1550} returnDuration={1.8}
          />
        </div>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: "radial-gradient(ellipse 55% 65% at 50% 50%, rgba(254,254,254,0.82) 0%, rgba(254,254,254,0.55) 40%, rgba(254,254,254,0.15) 70%, rgba(254,254,254,0) 100%)" }}
        />

        <div className="relative z-10 flex flex-col items-center text-center px-4 sm:px-6 pt-6 pb-6 md:pt-12 md:pb-12 w-full max-w-[760px] mx-auto gap-5 sm:gap-6 md:gap-8">

          {/* Avatar — click to open PIN modal */}
          <div className="flex flex-col items-center gap-[10px] anime-reveal">
            <div className="relative">
              <button
                onClick={() => { setShowPinModal(true); setPinError(false); setPin(""); }}
                className="block rounded-[12px] md:rounded-[14px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5100]/50"
                title="Admin access"
              >
                <div className="size-[68px] md:size-[80px] rounded-[12px] md:rounded-[14px] border-2 border-[#f0f1f3] overflow-hidden bg-[#f5f5f5] shadow-sm">
                  <img src={imgAvatar} alt={content.name} className="w-full h-full object-cover" />
                </div>
              </button>
              <div className="absolute top-[6px] right-[-6px] rotate-[-17deg] opacity-60 pointer-events-none">
                <HugeiconsIcon icon={SparklesIcon} size={10} strokeWidth={1.75} color="#FF5100" />
              </div>
              <div className="absolute top-[-4px] right-[-12px] rotate-[-17deg] opacity-33 pointer-events-none">
                <HugeiconsIcon icon={SparklesIcon} size={8} strokeWidth={1.75} color="#FF5100" />
              </div>
            </div>

            <div className="flex flex-col items-center gap-x-[8px] gap-y-[4px]">
              <h1 className="font-semibold text-[26px] sm:text-[28px] md:text-[32px] text-black tracking-[-0.02em] leading-tight">
                {content.name}
              </h1>
              <p className="text-[14px] text-[#b3b3b3] tracking-[-0.03em]">
                {content.jobTitle}
              </p>
            </div>
          </div>

          {/* Bio — Anime.js text reveal */}
          <div className="flex flex-col gap-2 text-[#808080] text-[13px] md:text-[16px] tracking-[-0.01em] leading-[1.8] anime-reveal">
            <p>{parseBold(content.bio1)}</p>
            <p>{parseBold(content.bio2)}</p>
          </div>

          {/* Social links — Consistent Hugeicons with active backlinks */}
          <div className="flex flex-col items-center gap-2.5 anime-reveal">
            <div className="flex items-center gap-2">
              {/* X (Twitter) */}
              <a
                href="https://x.com/turashahsan8"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X (Twitter)"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#555] hover:text-[#1a1a1a] hover:bg-[#f0f0f2] transition-all duration-200"
              >
                <HugeiconsIcon icon={NewTwitterIcon} size={19} strokeWidth={1.75} color="currentColor" />
              </a>

              {/* Facebook */}
              <a
                href="https://www.facebook.com/turashahsan"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#555] hover:text-[#1a1a1a] hover:bg-[#f0f0f2] transition-all duration-200"
              >
                <HugeiconsIcon icon={Facebook02Icon} size={19} strokeWidth={1.75} color="currentColor" />
              </a>

              {/* WhatsApp */}
              <a
                href="https://wa.me/8801723253615"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#555] hover:text-[#1a1a1a] hover:bg-[#f0f0f2] transition-all duration-200"
              >
                <HugeiconsIcon icon={WhatsappIcon} size={19} strokeWidth={1.75} color="currentColor" />
              </a>

              {/* Instagram with Pop-up Message */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowInstaToast(true);
                    setTimeout(() => setShowInstaToast(false), 3500);
                  }}
                  aria-label="Instagram"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[#555] hover:text-[#1a1a1a] hover:bg-[#f0f0f2] transition-all duration-200 cursor-pointer"
                >
                  <HugeiconsIcon icon={InstagramIcon} size={19} strokeWidth={1.75} color="currentColor" />
                </button>

                <AnimatePresence>
                  {showInstaToast && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 z-50 bg-[#1a1a1a] text-white text-[12px] font-medium px-3.5 py-2 rounded-xl shadow-xl whitespace-nowrap pointer-events-none flex items-center gap-1.5"
                    >
                      <HugeiconsIcon icon={SparklesIcon} size={14} strokeWidth={1.75} color="#ff5100" />
                      <span>Will start creating content soon, Stay Tuned</span>
                      <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-[5px] border-x-transparent border-t-[6px] border-t-[#1a1a1a]" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* LinkedIn */}
              <a
                href="https://www.linkedin.com/in/turashahsan1234/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#555] hover:text-[#1a1a1a] hover:bg-[#f0f0f2] transition-all duration-200"
              >
                <HugeiconsIcon icon={Linkedin02Icon} size={19} strokeWidth={1.75} color="currentColor" />
              </a>
            </div>
            <p className="text-[12px] text-[#999] tracking-[-0.03em]">Follow me</p>
          </div>
        </div>
      </section>

      {/* Cards section */}
      <section id="playground" className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 pb-16 md:pb-24 scroll-mt-6">

        <div className="flex items-center justify-between mb-5 md:mb-7 anime-reveal">
          <div className="bg-[rgba(132,132,132,0.08)] p-1 rounded-full flex items-center gap-0.5">
            <button
              onClick={() => setActiveTab("shorts")}
              className={`px-3.5 py-[5px] rounded-full text-[14px] font-medium tracking-[0.2px] transition-all duration-150 leading-5 capitalize ${
                activeTab === "shorts" ? "bg-[#1a1a1a] text-white shadow-sm" : "text-[#707070] hover:text-black"
              }`}
            >
              Shorts
            </button>
            <button
              onClick={() => setActiveTab("tweets")}
              className={`px-3.5 py-[5px] rounded-full text-[14px] font-medium tracking-[0.2px] transition-all duration-150 leading-5 capitalize ${
                activeTab === "tweets" ? "bg-[#1a1a1a] text-white shadow-sm" : "text-[#707070] hover:text-black"
              }`}
            >
              Tweets
            </button>
          </div>

          <div
            className="relative"
            onMouseEnter={() => setFilterTooltip(true)}
            onMouseLeave={() => setFilterTooltip(false)}
          >
            <button className="flex items-center gap-1.5 px-3 py-2 rounded-full text-[#666] hover:bg-[#f0f0f0] transition-colors">
              <HugeiconsIcon icon={SlidersHorizontalIcon} size={20} strokeWidth={1.75} color="#666" />
              <span className="text-[15px] text-[#666] tracking-[0.2px]">Filter</span>
            </button>
            <div
              className={`absolute right-0 top-[calc(100%+8px)] transition-all duration-200 pointer-events-none ${
                filterTooltip ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1"
              }`}
            >
              <div className="bg-[#1a1a1a] text-white rounded-[12px] px-4 py-2.5 whitespace-nowrap shadow-lg">
                <p className="text-[13px] tracking-[-0.02em]" style={{ fontWeight: 400 }}>
                  Not a lot of stuff to filter here 😁
                </p>
              </div>
              <div className="absolute right-4 bottom-full w-0 h-0" style={{ borderLeft: "6px solid transparent", borderRight: "6px solid transparent", borderBottom: "6px solid #1a1a1a" }} />
            </div>
          </div>
        </div>

        {activeTab === "shorts" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 lg:gap-8 w-full">
            {displayVideos.map((v, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: (i % 2) * 0.1, ease: [0.25, 0.1, 0.25, 1] }}
              >
                <VideoCard
                  title={v.title}
                  status={v.status}
                  image={v.thumbnail || VIDEO_IMAGES[i % VIDEO_IMAGES.length]}
                  backlink={v.backlink || undefined}
                  streamUrl={v.streamUrl || v.localVideoUrl || undefined}
                  loadable={isAuthenticated}
                  onExpand={() => setLightboxIndex(i)}
                />
              </motion.div>
            ))}
          </div>
        ) : (
          <TweetsMasonryGrid
            tweets={displayTweets}
            onSelectTweet={(idx) => setTweetLightboxIndex(idx)}
          />
        )}
      </section>

      {/* Pop-up Video Lightbox Modal with side navigation arrows */}
      <VideoLightboxModal
        isOpen={lightboxIndex !== null}
        currentIndex={lightboxIndex ?? 0}
        videos={displayVideos}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(idx) => setLightboxIndex(idx)}
      />

      {/* Pop-up Tweet Pin Lightbox Modal */}
      <TweetLightboxModal
        isOpen={tweetLightboxIndex !== null}
        currentIndex={tweetLightboxIndex ?? 0}
        tweets={displayTweets}
        onClose={() => setTweetLightboxIndex(null)}
        onNavigate={(idx) => setTweetLightboxIndex(idx)}
      />

      {/* PIN Modal */}
      <AnimatePresence>
        {showPinModal && (
          <motion.div
            key="pin-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[100] flex items-center justify-center px-5"
            style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(6px)" }}
            onClick={(e) => { if (e.target === e.currentTarget) { setShowPinModal(false); setPin(""); } }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={pinError ? { x: [0, -10, 10, -10, 10, 0] } : { opacity: 1, scale: 1, y: 0, x: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={pinError ? { duration: 0.38 } : { type: "spring", stiffness: 400, damping: 30 }}
              className="bg-white rounded-[24px] p-8 w-full max-w-[360px] flex flex-col items-center gap-6 shadow-2xl"
              style={{ fontFamily: "Inter, sans-serif" }}
            >
              {/* Lock icon */}
              <div className={`w-12 h-12 rounded-[14px] flex items-center justify-center transition-colors ${pinError ? "bg-red-50" : "bg-[#f5f5f5]"}`}>
                <HugeiconsIcon icon={SquareLock01Icon} size={22} strokeWidth={1.75} color={pinError ? "#ef4444" : "#1a1a1a"} />
              </div>

              <div className="flex flex-col items-center gap-1.5 text-center">
                <h3 className="font-bold text-[18px] text-[#1a1a1a] tracking-[-0.02em]">Admin Access</h3>
                <p className="text-[13px] text-[#888] tracking-[-0.01em]">Enter key to open Content Studio</p>
              </div>

              <div className="w-full flex flex-col gap-2">
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => { setPin(e.target.value); setPinError(false); }}
                  onKeyDown={(e) => { if (e.key === "Enter") handlePinSubmit(); }}
                  placeholder="Enter access PIN"
                  className={`w-full text-center text-[18px] font-mono tracking-[0.3em] px-4 py-3 rounded-[12px] bg-[#f5f5f5] border outline-none transition-colors ${
                    pinError ? "border-red-400 bg-red-50/50" : "border-[#e0e0e0] focus:border-[#1a1a1a]"
                  }`}
                  autoFocus
                />
                {pinError && (
                  <p className="text-[12px] text-red-500 text-center font-medium tracking-[-0.01em]">
                    Incorrect PIN
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 w-full">
                <button
                  onClick={() => { setShowPinModal(false); setPin(""); setPinError(false); }}
                  className="flex-1 py-2.5 rounded-[12px] text-[13px] text-[#666] bg-[#f0f0f0] hover:bg-[#e4e4e4] transition-colors font-medium tracking-[-0.01em]"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePinSubmit}
                  className="flex-1 py-2.5 rounded-[12px] text-[13px] text-white bg-[#1a1a1a] hover:bg-[#333] transition-colors font-medium tracking-[-0.01em]"
                >
                  Unlock
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
