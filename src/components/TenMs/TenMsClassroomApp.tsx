import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  TeacherInboxIcon,
  DiscussionBoxIcon,
  QuizTabIcon,
  LeaveClassIcon,
  AskAiKnotIcon,
  PaperPlaneIcon,
  CameraOutlineIcon,
  GalleryOutlineIcon,
  DriveLogoIcon,
  SeekBackward5Icon,
  SeekForward5Icon,
  SettingsGearIcon,
  FullscreenExpandIcon,
  FullscreenExitIcon,
  UsersJoinedIcon,
  IosStatusBar,
  HomeIndicator,
} from "./TenMsIcons";
import {
  type TenMsScreenId,
  type TenMsTab,
  type VideoQuality,
  type ChatMessage,
  type QuizItem,
  INITIAL_INBOX_MESSAGES,
  INITIAL_DISCUSSION_MESSAGES,
  INITIAL_QUIZZES,
} from "./types";

interface TenMsClassroomAppProps {
  /** Current active screen state (controlled from shell for quick-jump & orientation sync) */
  screen: TenMsScreenId;
  onScreenChange: (screen: TenMsScreenId) => void;
  /** True when rendered inside the Desktop iPhone 16 Pro Max bezel */
  isFramedDesktop?: boolean;
  /** True when rendered inside the static 12-screen Figma canvas overview */
  staticPreview?: boolean;
  /** Optional unique id prefix so layoutId indicators never clash across canvas previews */
  instanceId?: string;
  /** Optional seeded messages (story scenes); defaults keep prototype behaviour */
  initialInboxMessages?: ChatMessage[];
  initialDiscussionMessages?: ChatMessage[];
  /* Story-deck live control (interactive case story): when provided, these
     drive the exact same UI from outside. Defaults = prototype behaviour. */
  controlledInboxMessages?: ChatMessage[];
  controlledDiscussionMessages?: ChatMessage[];
  storyTyping?: boolean;
  storyAskAiMode?: boolean;
  storyDraftInbox?: string;
  storyDraftDiscussion?: string;
  storyQuality?: VideoQuality;
  storyQualityMenu?: boolean;
  storySeekFeedback?: "back" | "fwd" | null;
  storyQuizSelected?: "A" | "B" | "C" | "D" | null;
}

const IOS_ROWS: string[][] = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["Z", "X", "C", "V", "B", "N", "M"],
];

function formatElapsed(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

function generateAiReply(prompt: string, askAiActive: boolean): string {
  const q = prompt.toLowerCase();
  if (q.includes("leave") || q.includes("absent") || q.includes("chuti")) {
    return "Frequent leaves can reduce your course participation score. You can always rewatch the recorded class from your routine.";
  }
  if (q.includes("verb") || q.includes("s/es") || q.includes("tense") || q.includes("3rd")) {
    return "Rule-01: In Present Indefinite tense, when the subject is 3rd Person Singular (he/she/it/Ram), add 's' or 'es' to the main verb — e.g., Ram goes to school.";
  }
  if (q.includes("quiz") || q.includes("mcq") || q.includes("ans")) {
    return "Check the Quiz tab for live polls! Remember: look closely at the subject number before selecting A, B, C, or D.";
  }
  if (q.includes("bujhi") || q.includes("abar") || q.includes("line") || q.includes("repeat")) {
    return "Sure! Line 5 says: 'Ram goes to school everyday.' Because 'Ram' is singular, 'go' becomes 'goes'. Ask again if anything is unclear!";
  }
  if (askAiActive) {
    return "Great question! Based on today's Right Forms of Verb slide, identify the tense first, then match the verb with a singular or plural subject.";
  }
  return "Thanks for your question! Nayeem Bhai has queued this doubt and will cover it right after Rule-01.";
}

function generateTeacherReply(prompt: string): string {
  const q = prompt.toLowerCase();
  if (q.includes("leave") || q.includes("absent") || q.includes("chuti"))
    return "Leave nile problem nai, recorded class ta routine theke dekhe nio. Tobe regular thakle live quiz-e practice ta beshi hobe.";
  if (q.includes("verb") || q.includes("s/es") || q.includes("tense") || q.includes("3rd") || q.includes("rule"))
    return "Bhalo question! Rule-4 ta kheyal koro — sentence-e be verb na thakle negative ba interrogative korte tense onujayi do/does/did boshe. Example ta board-e abar dekhacchi, dekho.";
  if (q.includes("quiz") || q.includes("mcq") || q.includes("ans"))
    return "Quiz tab-e live poll ashtese ekhoni. Answer deyar age subject ta singular naki plural, sheta age check koro.";
  if (q.includes("bujhi") || q.includes("abar") || q.includes("line") || q.includes("repeat") || q.includes("bujhlam"))
    return "Acha, line ta abar bujhai. 'Ram goes to school' — Ram singular bole go-er shathe es jog hoise. Ebar bujhso?";
  if (q.includes("hello") || q.includes("hi") || q.includes("assalamu") || q.includes("salam"))
    return "Wa alaikum assalam! Class-e monojog dao, doubt thakle ekhane likho, ami reply dibo.";
  return "Question ta peyechi. Class shesh howar agei eta cover kore dibo, ekhon slide-er dike kheyal rakho.";
}

/* Real 30s 10 Minute School class clip, looped in the prototype frame.
   Base64 asset in public/videos/ (repo pushes are UTF-8 only), played from
   a Blob URL like a direct MP4 embed. Quality is artificial: lower quality
   really blurs/pixelates the picture. */
let classVideoPromise: Promise<string> | null = null;
function loadClassVideo(): Promise<string> {
  if (!classVideoPromise) {
    classVideoPromise = fetch("/videos/class30.b64.txt")
      .then((r) => r.text())
      .then((b64) => {
        const bin = atob(b64.trim());
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return URL.createObjectURL(new Blob([bytes], { type: "video/mp4" }));
      });
  }
  return classVideoPromise;
}

const TEACHER_AVATAR = "data:image/jpeg;base64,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";

const QUALITY_FILTER: Record<VideoQuality, string> = {
  "1080p": "none",
  "720p": "blur(0.7px) contrast(0.97)",
  "360p": "blur(2.2px) contrast(0.92) saturate(0.85)",
  Auto: "none",
};

export default function TenMsClassroomApp({
  screen,
  onScreenChange,
  isFramedDesktop = false,
  staticPreview = false,
  instanceId = "main",
  initialInboxMessages,
  initialDiscussionMessages,
  controlledInboxMessages,
  controlledDiscussionMessages,
  storyTyping,
  storyAskAiMode,
  storyDraftInbox,
  storyDraftDiscussion,
  storyQuality,
  storyQualityMenu,
  storySeekFeedback,
  storyQuizSelected,
}: TenMsClassroomAppProps) {
  const [elapsedSec, setElapsedSec] = useState(11 * 60 + 23);
  const [progress, setProgress] = useState(1);
  const [behindLiveSec, setBehindLiveSec] = useState(0);
  const [classVideoSrc, setClassVideoSrc] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [qualityState, setQuality] = useState<VideoQuality>("1080p");
  const quality = storyQuality ?? qualityState;
  const [showQualityMenuState, setShowQualityMenu] = useState(false);
  const showQualityMenu = storyQualityMenu ?? showQualityMenuState;
  const [showPortraitControls, setShowPortraitControls] = useState(screen === "teacher-inbox-upload");
  const [seekFeedbackState, setSeekFeedback] = useState<"back" | "fwd" | null>(null);
  const seekFeedback = storySeekFeedback !== undefined ? storySeekFeedback : seekFeedbackState;

  const [inboxMessagesState, setInboxMessages] = useState<ChatMessage[]>(initialInboxMessages ?? INITIAL_INBOX_MESSAGES);
  const inboxMessages = controlledInboxMessages ?? inboxMessagesState;
  const [discussionMessagesState, setDiscussionMessages] = useState<ChatMessage[]>(initialDiscussionMessages ?? INITIAL_DISCUSSION_MESSAGES);
  const discussionMessages = controlledDiscussionMessages ?? discussionMessagesState;
  const [draftInboxState, setDraftInbox] = useState("");
  const draftInbox = storyDraftInbox ?? draftInboxState;
  const [draftDiscussionState, setDraftDiscussion] = useState("");
  const draftDiscussion = storyDraftDiscussion ?? draftDiscussionState;
  const [askAiModeState, setAskAiMode] = useState(false);
  const askAiMode = storyAskAiMode ?? askAiModeState;
  const [isAiTypingState, setIsAiTyping] = useState(false);
  const isAiTyping = storyTyping ?? isAiTypingState;

  const [quizzesState, setQuizzes] = useState<QuizItem[]>(INITIAL_QUIZZES);
  const quizzes =
    storyQuizSelected === undefined
      ? quizzesState
      : quizzesState.map((q, i) =>
          i === 0
            ? { ...q, selectedKey: storyQuizSelected, status: storyQuizSelected === q.correctKey ? ("correct" as const) : ("wrong" as const) }
            : q
        );
  const [activeQuizId, setActiveQuizId] = useState<string>("q1");
  const [quizTimerPct, setQuizTimerPct] = useState(100);
  const [landscapeQuizChoice, setLandscapeQuizChoice] = useState<"A" | "B" | "C" | "D" | null>(null);

  const [rating, setRating] = useState<number>(0);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  const [lastPortraitTab, setLastPortraitTab] = useState<TenMsTab>("inbox");

  const inboxScrollRef = useRef<HTMLDivElement>(null);
  const discussionScrollRef = useRef<HTMLDivElement>(null);
  const discussionInputRef = useRef<HTMLInputElement>(null);
  const loadingTimerRef = useRef<number | null>(null);

  // Sync preset-driven transient states when user clicks a preset pill
  useEffect(() => {
    // Quality menu never opens by itself — only the gear click toggles it.
    setShowQualityMenu(false);
    if (screen === "teacher-inbox-upload") {
      setShowPortraitControls(true);
    } else if (screen === "teacher-inbox" || screen === "discussion" || screen === "quiz") {
      setShowPortraitControls(false);
    }
    if (screen === "teacher-inbox" || screen === "teacher-inbox-upload") setLastPortraitTab("inbox");
    if (screen === "discussion" || screen === "discussion-input") setLastPortraitTab("discussion");
    if (screen === "quiz" || screen === "quiz-popup") setLastPortraitTab("quiz");
    if (screen === "quiz-popup" || screen === "fullscreen-quiz") {
      setQuizTimerPct(100);
      setLandscapeQuizChoice(null);
    }
    if (screen === "class-rating") {
      setRatingSubmitted(false);
    }
  }, [screen]);

  // Auto-advance Loading -> Live Fullscreen Controls in real-time mode
  useEffect(() => {
    if (staticPreview || screen !== "loading") return;
    loadingTimerRef.current = window.setTimeout(() => {
      onScreenChange("fullscreen-clean");
    }, 1700);
    return () => {
      if (loadingTimerRef.current) window.clearTimeout(loadingTimerRef.current);
    };
  }, [screen, staticPreview, onScreenChange]);

  useEffect(() => {
    let live = true;
    loadClassVideo().then((url) => { if (live) setClassVideoSrc(url); }).catch(() => {});
    return () => { live = false; };
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (v) v.playbackRate = behindLiveSec > 0 ? 1.05 : 1;
    if (behindLiveSec <= 0) return;
    const t = window.setInterval(() => {
      setBehindLiveSec((b) => Math.max(0, +(b - 0.05).toFixed(2)));
    }, 1000);
    return () => window.clearInterval(t);
  }, [behindLiveSec]);

  // Live ticking class timer
  useEffect(() => {
    if (staticPreview) return;
    const t = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [staticPreview]);

  // Live quiz countdown bar while quiz popup or landscape quiz is visible
  useEffect(() => {
    if (staticPreview) return;
    if (screen !== "quiz-popup" && screen !== "fullscreen-quiz") return;
    const t = window.setInterval(() => {
      setQuizTimerPct((prev) => (prev <= 1.2 ? 0 : prev - 1.2));
    }, 200);
    return () => window.clearInterval(t);
  }, [screen, staticPreview]);

  // Auto scroll chats to bottom when messages change
  useEffect(() => {
    if (inboxScrollRef.current) {
      inboxScrollRef.current.scrollTop = inboxScrollRef.current.scrollHeight;
    }
  }, [inboxMessages, isAiTyping]);

  useEffect(() => {
    if (discussionScrollRef.current) {
      discussionScrollRef.current.scrollTop = discussionScrollRef.current.scrollHeight;
    }
  }, [discussionMessages]);

  const activeTab: TenMsTab =
    screen === "teacher-inbox" || screen === "teacher-inbox-upload"
      ? "inbox"
      : screen === "discussion" || screen === "discussion-input"
      ? "discussion"
      : screen === "quiz" || screen === "quiz-popup"
      ? "quiz"
      : lastPortraitTab;

  const isLandscape =
    screen === "loading" ||
    screen === "fullscreen-controls" ||
    screen === "fullscreen-clean" ||
    screen === "fullscreen-quiz";

  const showOverlayBackdrop =
    screen === "teacher-inbox-upload" ||
    screen === "discussion-input" ||
    screen === "quiz-popup" ||
    screen === "leave-alert" ||
    screen === "class-rating";

  const activeQuiz = quizzes.find((q) => q.id === activeQuizId) ?? quizzes[0];

  const handleSeek = (dir: "back" | "fwd", seconds = 5) => {
    if (staticPreview) return;
    setSeekFeedback(dir);
    const v = videoRef.current;
    if (v && v.duration) {
      const next = v.currentTime + (dir === "back" ? -seconds : seconds);
      v.currentTime = ((next % v.duration) + v.duration) % v.duration;
    }
    setBehindLiveSec((b) => (dir === "back" ? Math.min(25, b + seconds) : Math.max(0, b - seconds)));
    setElapsedSec((s) => Math.max(0, dir === "back" ? s - seconds : s + seconds));
    window.setTimeout(() => setSeekFeedback((cur) => (cur === dir ? null : cur)), 650);
  };

  const handleSendInbox = (overrideText?: string, attachmentLabel?: string) => {
    const text = (overrideText ?? draftInbox).trim();
    if (!text && !attachmentLabel) return;
    const msgId = `in-${Date.now()}`;
    setInboxMessages((prev) => [
      ...prev,
      {
        id: msgId,
        sender: "you",
        text: text || (attachmentLabel ? `Attached: ${attachmentLabel}` : ""),
        attachmentLabel,
      },
    ]);
    setDraftInbox("");
    const useAi = askAiMode;
    setIsAiTyping(true);
    window.setTimeout(() => {
      setIsAiTyping(false);
      setInboxMessages((prev) => [
        ...prev,
        {
          id: `in-reply-${Date.now()}`,
          sender: "teacher",
          isAi: useAi,
          text: attachmentLabel
            ? useAi
              ? "Got your note image! I scanned Rule-01 on your notebook — looks great. Remember to add 's/es' with singular subjects."
              : "Note-er chobi ta peyechi, sundor kore likhso. Singular subject hole s/es dite bhulo na, thik ache?"
            : useAi
              ? generateAiReply(text, true)
              : generateTeacherReply(text),
        },
      ]);
    }, useAi ? 900 : 1700);
  };

  const handleSendDiscussion = () => {
    const text = draftDiscussion.trim();
    if (!text) return;
    setDiscussionMessages((prev) => [
      ...prev,
      { id: `ds-${Date.now()}`, sender: "you", text },
    ]);
    setDraftDiscussion("");
    if (screen === "discussion-input") {
      onScreenChange("discussion");
    }
  };

  const handleSelectQuizOption = (quizId: string, optionKey: "A" | "B" | "C" | "D") => {
    setQuizzes((prev) =>
      prev.map((q) => {
        if (q.id !== quizId) return q;
        return {
          ...q,
          selectedKey: optionKey,
          status: optionKey === q.correctKey ? "correct" : "wrong",
        };
      })
    );
  };

  const handleTabSelect = (tab: TenMsTab) => {
    setLastPortraitTab(tab);
    if (tab === "inbox") onScreenChange("teacher-inbox");
    if (tab === "discussion") onScreenChange("discussion");
    if (tab === "quiz") onScreenChange("quiz");
  };

  // =========================================================================
  // SCREEN 1: LOADING
  // =========================================================================
  if (screen === "loading") {
    return (
      <div
        className="relative w-full h-full bg-white flex flex-col justify-between overflow-hidden select-none"
        style={{ fontFamily: "'Noto Sans Bengali', Inter, sans-serif" }}
      >
        <div className={isFramedDesktop ? "pl-14" : ""}>
          <IosStatusBar dark compact />
        </div>

        <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 -mt-4">
          <motion.img
            src="/10ms/loading-board.png"
            alt="Connecting to live class"
            className="w-[56px] h-[55px] object-contain"
            animate={staticPreview ? undefined : { scale: [1, 1.07, 1], opacity: [0.85, 1, 0.85] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="flex flex-col items-center gap-1.5 text-center">
            <h2 className="text-[18px] font-semibold text-[#24262d] leading-tight">
              Connecting to class..
            </h2>
            <p className="text-[15px] font-medium text-[#585e71] leading-tight">
              Please wait
            </p>
          </div>
          {!staticPreview && (
            <button
              type="button"
              onClick={() => onScreenChange("fullscreen-controls")}
              className="mt-3 text-[12px] font-medium text-[#26c163] hover:text-[#1bab54] px-3 py-1 rounded-full bg-[#26c163]/10 transition-colors cursor-pointer"
            >
              Skip &amp; join now →
            </button>
          )}
        </div>

        <HomeIndicator />
      </div>
    );
  }

  // =========================================================================
  // SCREENS 2, 3, 4: LANDSCAPE FULL SCREEN MODES
  // =========================================================================
  if (isLandscape) {
    const showControls = screen === "fullscreen-controls";
    const showQuizBar = screen === "fullscreen-quiz";
    const quizCorrectKey = "B";

    return (
      <div
        className="relative w-full h-full bg-black flex overflow-hidden select-none"
        style={{ fontFamily: "'Noto Sans Bengali', Inter, sans-serif" }}
      >
        {/* Main video stage */}
        <div
          className="relative flex-1 h-full overflow-hidden bg-[#111]"
          onClick={() => {
            if (staticPreview || showQuizBar) return;
            onScreenChange(showControls ? "fullscreen-clean" : "fullscreen-controls");
          }}
        >
          <video
            ref={videoRef}
            src={classVideoSrc ?? undefined}
            poster="/10ms/teacher-video.png"
            autoPlay
            muted
            loop
            playsInline
            onTimeUpdate={() => {
              // Live edge: bar stays at live; only seek-back pulls it behind.
              setProgress(1 - behindLiveSec / 30);
            }}
            className="w-full h-full object-cover object-center transition-[filter] duration-300"
            style={{ filter: QUALITY_FILTER[quality] }}
          />

          {/* Top & Bottom cinema scrim */}
          <div
            className={`absolute inset-0 pointer-events-none transition-opacity duration-200 ${
              showControls || showQuizBar ? "opacity-100" : "opacity-35"
            }`}
            style={{
              background:
                "linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0) 53.62%, rgba(0,0,0,0.75) 100%)",
            }}
          />

          {/* Top StatusBar overlay */}
          <div className={`absolute top-0 left-0 right-0 z-20 ${isFramedDesktop ? "pl-14" : ""}`}>
            <IosStatusBar compact />
          </div>

          {/* Title + Live Badges */}
          <AnimatePresence>
            {showControls && (
              <motion.div
                initial={staticPreview ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className={`absolute top-[30px] right-4 z-20 flex items-center justify-between ${
                  isFramedDesktop ? "left-14" : "left-4"
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                <span className="text-[18px] font-semibold text-white tracking-[-0.01em] drop-shadow">
                  Cardiac Circle
                </span>
                <div className="flex items-center gap-1.5">
                  <div className="h-[21px] p-1 rounded-[2px] bg-white flex items-center gap-1 text-[#3d3d3d]">
                    <UsersJoinedIcon size={12} />
                    <span className="text-[10.1429px] leading-[13px] font-semibold tabular-nums">211</span>
                  </div>
                  <div
                    className="h-[21px] p-1 rounded-[2px] bg-[#ff000d] text-white flex items-center gap-1"
                    style={{ fontFamily: "Onest, Inter, sans-serif" }}
                  >
                    <span className="text-[10.1429px] leading-[13px] font-extrabold">LIVE</span>
                    <span className="text-[10.1429px] leading-[13px] font-medium tabular-nums">
                      {formatElapsed(elapsedSec)}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Center Seek Buttons (5 Sec) */}
          <AnimatePresence>
            {(showControls || seekFeedback) && (
              <motion.div
                initial={staticPreview ? false : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                className="absolute inset-0 z-10 flex items-center pointer-events-none"
              >
                <button
                  type="button"
                  aria-label="Rewind 5 seconds"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSeek("back");
                  }}
                  className={`pointer-events-auto mx-auto size-[81.88px] shrink-0 rounded-full flex flex-col items-center justify-center gap-0 text-white transition-transform active:scale-90 cursor-pointer ${
                    seekFeedback === "back" ? "bg-[rgba(78,78,78,0.78)] scale-105" : "bg-[rgba(78,78,78,0.56)]"
                  }`}
                >
                  <SeekBackward5Icon size={27} />
                  <span className="text-[13.277px] font-medium leading-[16px]" style={{ fontFamily: "Inter, sans-serif" }}>
                    5 Sec
                  </span>
                </button>

                <button
                  type="button"
                  aria-label="Forward 5 seconds"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSeek("fwd");
                  }}
                  className={`pointer-events-auto mx-auto size-[81.88px] shrink-0 rounded-full flex flex-col items-center justify-center gap-0 text-white transition-transform active:scale-90 cursor-pointer ${
                    seekFeedback === "fwd" ? "bg-[rgba(78,78,78,0.78)] scale-105" : "bg-[rgba(78,78,78,0.56)]"
                  }`}
                >
                  <SeekForward5Icon size={27} />
                  <span className="text-[13.277px] font-medium leading-[16px]" style={{ fontFamily: "Inter, sans-serif" }}>
                    5 Sec
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Quality Popover */}
          <AnimatePresence>
            {showControls && showQualityMenu && (
              <motion.div
                initial={staticPreview ? false : { opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.16 }}
                onClick={(e) => e.stopPropagation()}
                className="absolute right-[18px] bottom-[54px] z-30 w-[95.83px] bg-white rounded-[5px] shadow-xl overflow-hidden text-left"
                style={{ fontFamily: "Inter, sans-serif" }}
              >
                <button
                  type="button"
                  onClick={() => setShowQualityMenu(false)}
                  className="w-full h-[24px] pl-1 pr-2.5 py-[5px] flex items-center gap-[2px] border-b-[0.5px] border-[#d6dae1] text-[12px] leading-[14px] font-medium text-[#292929] cursor-pointer"
                >
                  <span className="text-[13px] leading-none">‹</span>
                  <span>Quality</span>
                </button>
                {(["1080p", "720p", "360p", "Auto"] as VideoQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      setQuality(q);
                      setShowQualityMenu(false);
                    }}
                    className={`w-full h-[24px] px-[15px] py-[5px] text-left text-[12px] leading-[14px] transition-colors flex items-center justify-between cursor-pointer ${
                      quality === q
                        ? "bg-[#e9fbf0] text-[#1bab54] font-semibold"
                        : "text-[#656565] hover:bg-[#f7f8f8]"
                    }`}
                  >
                    <span>{q}</span>
                    {quality === q && <span className="text-[10px]">✓</span>}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Controls Bar */}
          <AnimatePresence>
            {showControls && (
              <motion.div
                initial={staticPreview ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.18 }}
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-[18px] left-0 right-0 z-20 flex items-center gap-3 px-4"
              >
                {/* Teacher identity */}
                <div className="flex items-center gap-2 shrink-0">
                  <img
                    src={TEACHER_AVATAR}
                    alt="Nayeem Durjoy"
                    className="size-[31px] rounded-full object-cover"
                  />
                  <div className="leading-tight">
                    <div className="text-[14px] leading-[19px] font-[669] text-white whitespace-nowrap">
                      Nayeem Durjoy
                    </div>
                    <div className="text-[9.26872px] leading-[12px] text-[#b4b9c5]">
                      Teacher
                    </div>
                  </div>
                </div>

                {/* Live dot + Scrubber */}
                <div className="flex-1 flex items-center gap-2 min-w-0">
                  <span className="flex items-center gap-[2.7px] text-[10.4916px] font-semibold text-[#ededf1] shrink-0">
                    Live
                    <span className="size-[5.41px] rounded-full bg-[#ff000d]" />
                  </span>
                  <div
                    className="relative flex-1 h-[18px] flex items-center cursor-pointer group"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                      const behind = Math.round((1 - ratio) * 30);
                      const v = videoRef.current;
                      if (v && v.duration) {
                        const delta = behindLiveSec - behind;
                        v.currentTime = (((v.currentTime + delta) % v.duration) + v.duration) % v.duration;
                      }
                      setBehindLiveSec(behind);
                      setProgress(ratio);
                    }}
                  >
                    <div className="w-full h-[5.41px] rounded-full bg-[#dcdcdc] relative">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${progress * 100}%`,
                          background: "linear-gradient(90deg, #d70000 0%, #ff0031 100%)",
                        }}
                      />
                      <div
                        className="size-[16.22px] rounded-full bg-[#ff000d] absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
                        style={{ left: `${progress * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Settings Gear + Exit Fullscreen */}
                <div className="flex items-center gap-[13px] shrink-0">
                  <button
                    type="button"
                    aria-label="Video quality settings"
                    onClick={() => setShowQualityMenu((v) => !v)}
                    className="text-white/95 hover:text-white active:scale-90 transition-transform cursor-pointer p-1"
                  >
                    <SettingsGearIcon size={20} />
                  </button>
                  <button
                    type="button"
                    aria-label="Exit fullscreen"
                    onClick={() => onScreenChange(lastPortraitTab === "discussion" ? "discussion" : lastPortraitTab === "quiz" ? "quiz" : "teacher-inbox")}
                    className="text-white/95 hover:text-white active:scale-90 transition-transform cursor-pointer p-1"
                  >
                    <FullscreenExitIcon size={19} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Landscape Live Quiz Pop-up Bar (1057:6030) */}
          <AnimatePresence>
            {showQuizBar && (
              <motion.div
                initial={staticPreview ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 24 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-0 left-1/2 -translate-x-1/2 z-30 w-[82%] max-w-[468px] bg-white rounded-t-[20px] shadow-2xl overflow-hidden"
              >
                <div className="px-3 pt-2.5 pb-2 flex items-center justify-between gap-2.5">
                  {(["A", "B", "C", "D"] as const).map((opt) => {
                    const isPicked = landscapeQuizChoice === opt;
                    const isRight = isPicked && opt === quizCorrectKey;
                    const isWrong = isPicked && opt !== quizCorrectKey;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setLandscapeQuizChoice(opt);
                          handleSelectQuizOption("q1", opt);
                        }}
                        className={`flex-1 h-[38px] rounded-full border text-[15px] font-bold transition-all active:scale-95 cursor-pointer ${
                          isRight
                            ? "bg-[#e9fbf0] border-[#26c163] text-[#186336]"
                            : isWrong
                            ? "bg-[#fef2f2] border-[#eb1f26] text-[#eb1f26]"
                            : "bg-[#f7f8f8] border-[#d7dae0] text-[#292929] hover:bg-[#ededf1]"
                        }`}
                        style={{ fontFamily: "Inter, sans-serif" }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                <div className="w-full h-[5px] bg-[#efefef]">
                  <div
                    className="h-full bg-[#1f8feb] transition-all duration-200 ease-linear"
                    style={{ width: `${staticPreview ? 100 : quizTimerPct}%` }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom white home indicator */}
          {!showQuizBar && (
            <div className="absolute bottom-0 left-0 right-0 z-10">
              <HomeIndicator light />
            </div>
          )}
        </div>

        {/* Right vertical dark dock (74px, #181818) */}
        <aside className="w-[74px] shrink-0 h-full bg-[#181818] flex flex-col items-center justify-end gap-[45px] px-[15px] py-5 z-30">
          <div className="flex flex-col items-center gap-[45px]">
            <button
              type="button"
              aria-label="Open Teacher Inbox"
              onClick={() => {
                setLastPortraitTab("inbox");
                onScreenChange("teacher-inbox");
              }}
              className="size-[44px] rounded-xl flex items-center justify-center text-white hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
            >
              <TeacherInboxIcon size={24} />
            </button>
            <button
              type="button"
              aria-label="Open Discussion Box"
              onClick={() => {
                setLastPortraitTab("discussion");
                onScreenChange("discussion");
              }}
              className="size-[44px] rounded-xl flex items-center justify-center text-white hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
            >
              <DiscussionBoxIcon size={24} />
            </button>
            <button
              type="button"
              aria-label="Toggle live quiz"
              onClick={() => {
                onScreenChange(showQuizBar ? "fullscreen-clean" : "fullscreen-quiz");
              }}
              className={`size-[44px] rounded-xl flex items-center justify-center active:scale-90 transition-all cursor-pointer ${
                showQuizBar
                  ? "text-[#26c163] bg-[#26c163]/15"
                  : "text-white hover:bg-white/10"
              }`}
            >
              <QuizTabIcon size={24} />
            </button>
          </div>

          <button
            type="button"
            aria-label="Leave class"
            onClick={() => onScreenChange("leave-alert")}
            className="size-[44px] rounded-xl flex items-center justify-center text-white hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
          >
            <LeaveClassIcon size={24} />
          </button>
        </aside>
      </div>
    );
  }

  // =========================================================================
  // SCREENS 5–12: PORTRAIT LAYOUT (Video Top + 3-Tab Controller + Sheets)
  // =========================================================================
  const isKeyboardOpen = screen === "discussion-input";
  const isUploadOpen = screen === "teacher-inbox-upload";
  const isQuizSheetOpen = screen === "quiz-popup";
  const isLeaveAlertOpen = screen === "leave-alert";
  const isRatingOpen = screen === "class-rating";

  return (
    <div
      className="relative w-full h-full bg-white flex flex-col overflow-hidden select-none"
      style={{ fontFamily: "'Noto Sans Bengali', Inter, sans-serif" }}
    >
      {/* Top Video Area (254px including status bar area) */}
      <div
        className="relative w-full h-[252px] shrink-0 bg-[#0d1117] overflow-hidden"
        onClick={() => {
          if (staticPreview || showOverlayBackdrop) return;
          setShowPortraitControls((v) => !v);
        }}
      >
        <video
          ref={videoRef}
          src={classVideoSrc ?? undefined}
          poster="/10ms/teacher-video.png"
          autoPlay
          muted
          loop
          playsInline
          className="w-full h-full object-cover object-center transition-[filter] duration-300"
          style={{ filter: QUALITY_FILTER[quality] }}
        />

        {/* Subtle gradient scrim for readable status bar & HUD */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: showPortraitControls
              ? "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.12) 50%, rgba(0,0,0,0.72) 100%)"
              : "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 40%)",
          }}
        />

        {/* StatusBar (in framed desktop, bezel already renders dynamic island area cleanly so we add top spacing) */}
        <div className="absolute top-0 left-0 right-0 z-20">
          <IosStatusBar showDynamicIsland={!isFramedDesktop} />
        </div>

        {/* Portrait Video HUD Controls (shown on tap or Upload screen per Figma 1057:6241) */}
        <AnimatePresence>
          {showPortraitControls && (
            <motion.div
              initial={staticPreview ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="absolute inset-0 z-20 flex flex-col justify-between pt-[46px] pb-2 px-3 pointer-events-none"
            >
              <div className="flex items-center justify-between pointer-events-auto">
                <button
                  type="button"
                  aria-label="Leave class"
                  onClick={(e) => {
                    e.stopPropagation();
                    onScreenChange("leave-alert");
                  }}
                  className="flex items-center gap-1.5 text-white drop-shadow cursor-pointer"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path d="M15 6L9 12L15 18" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="text-[17px] font-semibold">Cardiac Circle</span>
                </button>
                <div className="flex items-center gap-1.5">
                  <div className="h-[21px] px-1.5 rounded-[3px] bg-white flex items-center gap-1 text-[#3d3d3d]">
                    <UsersJoinedIcon size={11} />
                    <span className="text-[10px] font-semibold tabular-nums">211</span>
                  </div>
                  <div
                    className="h-[21px] px-1.5 rounded-[3px] bg-[#eb1f26] text-white flex items-center gap-1"
                    style={{ fontFamily: "Onest, Inter, sans-serif" }}
                  >
                    <span className="text-[9.5px] font-extrabold">LIVE</span>
                    <span className="text-[9.5px] font-medium tabular-nums">
                      {formatElapsed(elapsedSec)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Center 10 Sec seek (portrait) */}
              <div className="flex items-center justify-center gap-[26%] pointer-events-none">
                <button type="button" aria-label="Rewind 10 seconds"
                  onClick={(e) => { e.stopPropagation(); handleSeek("back", 10); }}
                  className={`pointer-events-auto size-[64px] rounded-full flex flex-col items-center justify-center text-white transition-transform active:scale-90 cursor-pointer ${seekFeedback === "back" ? "bg-[rgba(78,78,78,0.78)] scale-105" : "bg-[rgba(78,78,78,0.56)]"}`}>
                  <SeekBackward5Icon size={22} />
                  <span className="text-[11px] font-medium leading-[14px]" style={{ fontFamily: "Inter, sans-serif" }}>10 Sec</span>
                </button>
                <button type="button" aria-label="Forward 10 seconds"
                  onClick={(e) => { e.stopPropagation(); handleSeek("fwd", 10); }}
                  className={`pointer-events-auto size-[64px] rounded-full flex flex-col items-center justify-center text-white transition-transform active:scale-90 cursor-pointer ${seekFeedback === "fwd" ? "bg-[rgba(78,78,78,0.78)] scale-105" : "bg-[rgba(78,78,78,0.56)]"}`}>
                  <SeekForward5Icon size={22} />
                  <span className="text-[11px] font-medium leading-[14px]" style={{ fontFamily: "Inter, sans-serif" }}>10 Sec</span>
                </button>
              </div>

              <div
                className="relative flex items-center gap-2.5 pointer-events-auto"
                onClick={(e) => e.stopPropagation()}
              >
                {showQualityMenu && (
                  <div className="absolute right-[34px] bottom-[30px] z-30 w-[95.83px] bg-white rounded-[5px] shadow-xl overflow-hidden text-left"
                    style={{ fontFamily: "Inter, sans-serif" }}>
                    <button type="button" onClick={() => setShowQualityMenu(false)}
                      className="w-full h-[24px] pl-1 pr-2.5 py-[5px] flex items-center gap-[2px] border-b-[0.5px] border-[#d6dae1] text-[12px] leading-[14px] font-medium text-[#292929] cursor-pointer">
                      <span className="text-[13px] leading-none">‹</span><span>Quality</span>
                    </button>
                    {(["1080p", "720p", "360p", "Auto"] as VideoQuality[]).map((q) => (
                      <button key={q} type="button"
                        onClick={() => { setQuality(q); setShowQualityMenu(false); }}
                        className={`w-full h-[24px] px-[15px] py-[5px] text-left text-[12px] leading-[14px] flex items-center justify-between cursor-pointer ${quality === q ? "bg-[#e9fbf0] text-[#1bab54] font-semibold" : "text-[#656565] hover:bg-[#f7f8f8]"}`}>
                        <span>{q}</span>{quality === q && <span className="text-[10px]">✓</span>}
                      </button>
                    ))}
                  </div>
                )}
                <span className="flex items-center gap-1 text-[9.5px] font-semibold text-white/95 shrink-0">
                  Live
                  <span className="size-[5px] rounded-full bg-[#eb1f26]" />
                </span>
                <div className="flex-1 h-[3px] rounded-full bg-white/30 relative">
                  <div
                    className="h-full rounded-full bg-[#eb1f26]"
                    style={{ width: `${progress * 100}%` }}
                  />
                </div>
                <button
                  type="button"
                  aria-label="Toggle quality menu"
                  onClick={() => setShowQualityMenu((v) => !v)}
                  className="text-white hover:opacity-80 cursor-pointer p-0.5"
                >
                  <SettingsGearIcon size={18} />
                </button>
                <button
                  type="button"
                  aria-label="Enter fullscreen"
                  onClick={() => onScreenChange("fullscreen-controls")}
                  className="text-white hover:opacity-80 cursor-pointer p-0.5"
                >
                  <FullscreenExpandIcon size={18} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Subtle dim when modal/sheet open */}
        {showOverlayBackdrop && (
          <div className="absolute inset-0 bg-[#1b1b1b]/55 z-30 pointer-events-none" />
        )}
      </div>

      {/* 3-Tab Controller — exact Figma Tab/Properties: 393×56, pad 17/0/0,
          gap 17, fixed tab widths 125/132/76, column gap 12, icon 24,
          label 12.2346/15, active #00C457, inactive #677185, indicator 63×3 */}
      <div
        className="relative w-full h-[56px] shrink-0 bg-white flex items-start justify-center gap-[17px] pt-[17px] z-10 shadow-[0_4px_15.1px_rgba(0,0,0,0.04)]"
        style={{ fontFamily: "'SF Pro Display', Inter, sans-serif" }}
      >
        {(
          [
            { id: "inbox" as TenMsTab, label: "Teacher Inbox", icon: TeacherInboxIcon, width: 125 },
            { id: "discussion" as TenMsTab, label: "Discussion Box", icon: DiscussionBoxIcon, width: 132 },
            { id: "quiz" as TenMsTab, label: "Quiz", icon: QuizTabIcon, width: 76 },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabSelect(tab.id)}
              style={{ width: tab.width }}
              className={`flex shrink-0 flex-col items-center gap-3 cursor-pointer whitespace-nowrap transition-colors ${
                isActive ? "text-[#00c457]" : "text-[#677185] hover:text-[#24262d]"
              }`}
            >
              <span className="flex h-[24px] items-center gap-[7px] px-[10px]">
                <Icon size={24} className="shrink-0" />
                <span className="text-[12.2346px] font-medium leading-[15px]">{tab.label}</span>
              </span>
              {isActive ? (
                <motion.span
                  layoutId={`${instanceId}-tab-indicator`}
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="block h-[3px] w-[63px] rounded-full bg-[#00c457]"
                />
              ) : (
                <span aria-hidden="true" className="block h-[3px] w-[63px] rounded-full opacity-0" />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Content Area (switches smoothly between Inbox / Discussion / Quiz) */}
      <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Background doodle layer for chat tabs */}
        {(activeTab === "inbox" || activeTab === "discussion") && (
          <div className="absolute inset-0 bg-[#eae7f4] pointer-events-none">
            <img
              src="/10ms/chat-doodle-bg.png"
              alt=""
              className="w-full h-full object-cover opacity-50 mix-blend-multiply"
              draggable={false}
            />
          </div>
        )}

        {/* TAB 1: TEACHER INBOX */}
        {activeTab === "inbox" && (
          <>
            <div
              ref={inboxScrollRef}
              className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-4 pt-4 pb-5 flex flex-col gap-3.5"
              style={{ fontFamily: "Inter, sans-serif" }}
            >
              {inboxMessages.map((msg) =>
                msg.sender === "you" ? (
                  <motion.div
                    key={msg.id}
                    initial={staticPreview ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="self-end max-w-[82%] bg-white rounded-tl-[12px] rounded-bl-[12px] rounded-br-[12px] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                  >
                    <div className="text-[12.5px] font-bold text-[#8c94a4] text-right mb-0.5 leading-snug">
                      You
                    </div>
                    {msg.attachmentLabel && (
                      <div className="mb-1.5 rounded-[8px] bg-[#f7f8f8] border border-[#ededf1] px-2.5 py-2 flex items-center gap-2 text-[12px] text-[#585e71]">
                        <GalleryOutlineIcon size={16} className="text-[#26c163] shrink-0" />
                        <span className="font-medium truncate">{msg.attachmentLabel}</span>
                      </div>
                    )}
                    <p className="text-[15.5px] font-medium text-[#24262d] leading-[1.35]">
                      {msg.text}
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key={msg.id}
                    initial={staticPreview ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="self-start max-w-[78%] bg-[#242629] rounded-tr-[12px] rounded-bl-[12px] rounded-br-[12px] px-3.5 py-2.5 shadow-sm"
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[12px] font-bold text-[#8c94a4] leading-none">
                        Teacher
                      </span>
                      {msg.isAi && (
                        <span className="px-1.5 py-[2px] rounded-full bg-white text-[#1bab54] text-[8.5px] font-bold tracking-wide leading-none">
                          GPT 4.0
                        </span>
                      )}
                    </div>
                    <p className="text-[15px] font-medium text-[#f7f8f8] leading-[1.35]">
                      {msg.text}
                    </p>
                  </motion.div>
                )
              )}

              {isAiTyping && (
                <div className="self-start bg-[#242629] rounded-tr-[12px] rounded-bl-[12px] rounded-br-[12px] px-3.5 py-2.5 flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[#8c94a4] mr-1">Teacher</span>
                  <span className="size-1.5 rounded-full bg-[#26c163] animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="size-1.5 rounded-full bg-[#26c163] animate-bounce" style={{ animationDelay: "120ms" }} />
                  <span className="size-1.5 rounded-full bg-[#26c163] animate-bounce" style={{ animationDelay: "240ms" }} />
                </div>
              )}
            </div>

            {/* Question Box Composer */}
            <div
              className="relative z-10 bg-white rounded-t-[20px] px-4 pt-3 pb-1 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] shrink-0"
              style={{ fontFamily: "Inter, sans-serif" }}
            >
              <input
                type="text"
                value={draftInbox}
                onChange={(e) => setDraftInbox(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSendInbox();
                }}
                placeholder="Message"
                className="w-full text-[17px] text-[#24262d] placeholder:text-[#6e6e6e] bg-transparent outline-none pb-2.5"
              />
              <div className="flex items-center justify-between pb-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Upload image"
                    onClick={() => onScreenChange("teacher-inbox-upload")}
                    className="size-[30px] rounded-full bg-[#f7f8f8] border border-[#ededf1] flex items-center justify-center text-[#292929] hover:bg-[#ededf1] active:scale-95 transition-all cursor-pointer text-[18px] leading-none"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => setAskAiMode((v) => !v)}
                    className={`h-[30px] px-2.5 rounded-full border flex items-center gap-1.5 text-[12px] font-medium transition-all active:scale-95 cursor-pointer ${
                      askAiMode
                        ? "bg-[#e9fbf0] border-[#26c163] text-[#186336]"
                        : "bg-[#f7f8f8] border-[#ededf1] text-[#24262d] hover:bg-[#ededf1]"
                    }`}
                  >
                    <AskAiKnotIcon size={14} className={askAiMode ? "text-[#1bab54]" : "text-[#24262d]"} />
                    <span>Ask AI</span>
                  </button>
                </div>
                <button
                  type="button"
                  aria-label="Send message"
                  onClick={() => handleSendInbox()}
                  className={`size-[30px] rounded-full border flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                    draftInbox.trim()
                      ? "bg-[#26c163] border-[#26c163] text-white"
                      : "bg-[#f7f8f8] border-[#ededf1] text-[#292929] hover:bg-[#ededf1]"
                  }`}
                >
                  <PaperPlaneIcon size={15} />
                </button>
              </div>
              <HomeIndicator />
            </div>
          </>
        )}

        {/* TAB 2: DISCUSSION BOX */}
        {activeTab === "discussion" && (
          <>
            <div
              ref={discussionScrollRef}
              className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-4 pt-4 pb-5 flex flex-col gap-3.5"
              style={{ fontFamily: "Inter, sans-serif" }}
            >
              {discussionMessages.map((msg) =>
                msg.sender === "you" ? (
                  <motion.div
                    key={msg.id}
                    initial={staticPreview ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="self-end max-w-[82%] bg-white rounded-tl-[12px] rounded-bl-[12px] rounded-br-[12px] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                  >
                    <div className="text-[12.5px] font-bold text-[#8c94a4] text-right mb-0.5 leading-snug">
                      You
                    </div>
                    <p className="text-[15.5px] font-medium text-[#24262d] leading-[1.35]">
                      {msg.text}
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key={msg.id}
                    initial={staticPreview ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="self-start max-w-[78%] bg-[#242629] rounded-tr-[12px] rounded-bl-[12px] rounded-br-[12px] px-3.5 py-2.5 shadow-sm"
                  >
                    <div className="text-[12px] font-bold text-[#8c94a4] mb-0.5 leading-snug">
                      Classmate
                    </div>
                    <p className="text-[15px] font-medium text-[#f7f8f8] leading-[1.35]">
                      {msg.text}
                    </p>
                  </motion.div>
                )
              )}
            </div>

            {/* Bottom Message Bar (opens simulated iOS keyboard on Desktop; native keyboard on Phone) */}
            <div
              className="relative z-10 bg-white rounded-t-[20px] px-4 pt-3 pb-1 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] shrink-0"
              style={{ fontFamily: "Inter, sans-serif" }}
            >
              <div className="flex items-center justify-between gap-2 pb-1">
                <input
                  ref={discussionInputRef}
                  type="text"
                  value={draftDiscussion}
                  onFocus={() => {
                    if (isFramedDesktop && !staticPreview) {
                      onScreenChange("discussion-input");
                    }
                  }}
                  onChange={(e) => setDraftDiscussion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSendDiscussion();
                  }}
                  placeholder="Message"
                  className="flex-1 text-[17px] text-[#24262d] placeholder:text-[#6e6e6e] bg-transparent outline-none py-1"
                />
                <button
                  type="button"
                  aria-label="Send discussion message"
                  onClick={handleSendDiscussion}
                  className={`size-[32px] rounded-full border flex items-center justify-center transition-all active:scale-95 cursor-pointer shrink-0 ${
                    draftDiscussion.trim()
                      ? "bg-[#26c163] border-[#26c163] text-white"
                      : "bg-[#f7f8f8] border-[#ededf1] text-[#292929] hover:bg-[#ededf1]"
                  }`}
                >
                  <PaperPlaneIcon size={15} />
                </button>
              </div>
              <HomeIndicator />
            </div>
          </>
        )}

        {/* TAB 3: QUIZ LIST */}
        {activeTab === "quiz" && (
          <div
            className="relative z-10 flex-1 bg-white overflow-y-auto no-scrollbar px-4 pt-4 pb-6 flex flex-col gap-3"
            style={{ fontFamily: "Inter, sans-serif" }}
          >
            {quizzes.map((quiz) => (
              <div
                key={quiz.id}
                className="w-full rounded-[10px] bg-[#f7f8f8] px-4 py-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[20px] font-medium text-[#24262d] leading-snug">
                    {quiz.title}
                  </div>
                  <div
                    className={`mt-1 flex items-center gap-1 text-[12px] font-medium ${
                      quiz.status === "correct" ? "text-[#1bab54]" : "text-[#eb1f26]"
                    }`}
                  >
                    {quiz.status === "correct" ? (
                      <>
                        <span>✓</span>
                        <span>Correct Answer</span>
                      </>
                    ) : (
                      <>
                        <span>×</span>
                        <span>Wrong Answer</span>
                      </>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveQuizId(quiz.id);
                    onScreenChange("quiz-popup");
                  }}
                  className="shrink-0 bg-[#00a651] hover:bg-[#009247] active:scale-95 transition-all text-white text-[15px] font-medium px-4 py-2.5 rounded-[8px] cursor-pointer"
                >
                  See Quiz
                </button>
              </div>
            ))}
            <div className="mt-auto pt-4">
              <HomeIndicator />
            </div>
          </div>
        )}

        {/* Dim Backdrop for Sheet Overlays inside Content Area */}
        <AnimatePresence>
          {(isUploadOpen || isQuizSheetOpen || isKeyboardOpen) && (
            <motion.div
              initial={staticPreview ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => {
                if (isUploadOpen) onScreenChange("teacher-inbox");
                if (isQuizSheetOpen) onScreenChange("quiz");
                if (isKeyboardOpen) onScreenChange("discussion");
              }}
              className="absolute inset-0 bg-[#1b1b1b]/55 z-30"
            />
          )}
        </AnimatePresence>

        {/* SCREEN 6: UPLOAD IMAGE BOTTOM SHEET (1057:6241) */}
        <AnimatePresence>
          {isUploadOpen && (
            <motion.div
              initial={staticPreview ? false : { y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              className="absolute bottom-0 left-0 right-0 z-40 bg-white rounded-t-[18px] shadow-2xl"
              style={{ fontFamily: "Inter, sans-serif" }}
            >
              <div className="px-4 py-4 flex items-center justify-between border-b border-[#d7dae0]">
                <h3 className="text-[19px] font-bold text-[#292929]">Upload image</h3>
                <button
                  type="button"
                  aria-label="Close upload sheet"
                  onClick={() => onScreenChange("teacher-inbox")}
                  className="text-[#656565] hover:text-[#292929] p-1 cursor-pointer text-[20px] leading-none"
                >
                  ×
                </button>
              </div>
              <div className="px-4 py-1 flex flex-col">
                {(
                  [
                    { label: "Take Photo", icon: CameraOutlineIcon, attachment: "Camera Snapshot.jpg" },
                    { label: "Select from gellery", icon: GalleryOutlineIcon, attachment: "Notebook Rule-01.png" },
                    { label: "Use drive for upload", icon: DriveLogoIcon, attachment: "Grammar Notes.pdf" },
                  ] as const
                ).map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        onScreenChange("teacher-inbox");
                        handleSendInbox("Could you check this solution?", item.attachment);
                      }}
                      className={`w-full py-3.5 flex items-center gap-3 text-left text-[15.5px] text-[#656565] hover:text-[#24262d] hover:bg-[#f7f8f8] transition-colors cursor-pointer ${
                        idx < 2 ? "border-b border-[#ededf1]" : ""
                      }`}
                    >
                      <Icon size={20} className="text-[#656565] shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <HomeIndicator />
            </motion.div>
          )}
        </AnimatePresence>

        {/* SCREEN 8: DISCUSSION INPUT + IOS QWERTY KEYBOARD (1057:6124) */}
        <AnimatePresence>
          {isKeyboardOpen && (
            <motion.div
              initial={staticPreview ? false : { y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 390, damping: 34 }}
              className="absolute bottom-0 left-0 right-0 z-40 flex flex-col"
              style={{ fontFamily: "Inter, sans-serif" }}
            >
              {/* Elevated Input Bar */}
              <div className="bg-white rounded-t-[20px] px-4 py-3 flex items-center gap-2 shadow-lg">
                <input
                  type="text"
                  value={draftDiscussion}
                  onChange={(e) => setDraftDiscussion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSendDiscussion();
                  }}
                  placeholder="Message"
                  autoFocus={!staticPreview}
                  className="flex-1 text-[17px] text-[#24262d] placeholder:text-[#6e6e6e] bg-transparent outline-none"
                />
                <button
                  type="button"
                  aria-label="Send message"
                  onClick={handleSendDiscussion}
                  className={`size-[32px] rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                    draftDiscussion.trim()
                      ? "bg-[#26c163] border-[#26c163] text-white"
                      : "bg-[#f7f8f8] border-[#ededf1] text-[#292929]"
                  }`}
                >
                  <PaperPlaneIcon size={15} />
                </button>
              </div>

              {/* Authentic iOS Keyboard Surface */}
              <div className="bg-[#cfd3da] px-1 pt-2 pb-1 flex flex-col gap-[7px]">
                {/* Row 1 */}
                <div className="flex justify-center gap-[4px]">
                  {IOS_ROWS[0].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setDraftDiscussion((d) => d + k.toLowerCase())}
                      className="flex-1 h-[38px] rounded-[5px] bg-white shadow-[0_1px_0_rgba(0,0,0,0.3)] text-[18px] text-black font-normal active:bg-[#e5e7eb] cursor-pointer"
                    >
                      {k}
                    </button>
                  ))}
                </div>
                {/* Row 2 */}
                <div className="flex justify-center gap-[4px] px-4">
                  {IOS_ROWS[1].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setDraftDiscussion((d) => d + k.toLowerCase())}
                      className="flex-1 h-[38px] rounded-[5px] bg-white shadow-[0_1px_0_rgba(0,0,0,0.3)] text-[18px] text-black font-normal active:bg-[#e5e7eb] cursor-pointer"
                    >
                      {k}
                    </button>
                  ))}
                </div>
                {/* Row 3 */}
                <div className="flex justify-center items-center gap-[4px]">
                  <button
                    type="button"
                    aria-label="Shift"
                    className="w-[38px] h-[38px] rounded-[5px] bg-[#aeb4bf] shadow-[0_1px_0_rgba(0,0,0,0.3)] flex items-center justify-center text-black cursor-pointer"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 4L4 12h5v7h6v-7h5L12 4z" />
                    </svg>
                  </button>
                  {IOS_ROWS[2].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setDraftDiscussion((d) => d + k.toLowerCase())}
                      className="flex-1 h-[38px] rounded-[5px] bg-white shadow-[0_1px_0_rgba(0,0,0,0.3)] text-[18px] text-black font-normal active:bg-[#e5e7eb] cursor-pointer"
                    >
                      {k}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-label="Backspace"
                    onClick={() => setDraftDiscussion((d) => d.slice(0, -1))}
                    className="w-[38px] h-[38px] rounded-[5px] bg-[#aeb4bf] shadow-[0_1px_0_rgba(0,0,0,0.3)] flex items-center justify-center text-black text-[14px] cursor-pointer"
                  >
                    ⌫
                  </button>
                </div>
                {/* Row 4 */}
                <div className="flex justify-center items-center gap-[5px]">
                  <button
                    type="button"
                    className="w-[74px] h-[38px] rounded-[5px] bg-[#aeb4bf] shadow-[0_1px_0_rgba(0,0,0,0.3)] text-[14px] text-black cursor-pointer"
                  >
                    123
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftDiscussion((d) => d + " ")}
                    className="flex-1 h-[38px] rounded-[5px] bg-white shadow-[0_1px_0_rgba(0,0,0,0.3)] text-[14px] text-black active:bg-[#e5e7eb] cursor-pointer"
                  >
                    space
                  </button>
                  <button
                    type="button"
                    onClick={handleSendDiscussion}
                    className="w-[74px] h-[38px] rounded-[5px] bg-[#aeb4bf] shadow-[0_1px_0_rgba(0,0,0,0.3)] text-[14px] text-black active:bg-[#26c163] active:text-white cursor-pointer"
                  >
                    return
                  </button>
                </div>
                {/* Bottom Emoji/Mic Row */}
                <div className="flex items-center justify-between px-4 pt-1 pb-0.5 text-[#555b66]">
                  <span className="text-[19px] leading-none">☺</span>
                  <svg width="16" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="9" y="3" width="6" height="11" rx="3" />
                    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" strokeLinecap="round" />
                  </svg>
                </div>
                <HomeIndicator />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SCREEN 10: QUIZ BOTTOM SHEET (1057:6102) */}
        <AnimatePresence>
          {isQuizSheetOpen && (
            <motion.div
              initial={staticPreview ? false : { y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              className="absolute bottom-0 left-0 right-0 z-40 bg-white rounded-t-[20px] shadow-2xl overflow-hidden"
              style={{ fontFamily: "Inter, sans-serif" }}
            >
              <div className="px-4 h-[54px] flex items-center justify-between">
                <span className="text-[14px] font-medium text-[#bdbdbd]">Leaderboard</span>
                <button
                  type="button"
                  aria-label="Close quiz popup"
                  onClick={() => onScreenChange("quiz")}
                  className="text-[#656565] hover:text-[#292929] p-1 cursor-pointer text-[20px] leading-none"
                >
                  ×
                </button>
              </div>

              {/* Real-time Blue Countdown Bar */}
              <div className="w-full h-[3px] bg-[#efefef]">
                <div
                  className="h-full bg-[#1f8feb] transition-all duration-200 ease-linear"
                  style={{ width: `${staticPreview ? 100 : quizTimerPct}%` }}
                />
              </div>

              <div className="px-4 pt-3.5 pb-2 flex flex-col gap-2.5">
                {activeQuiz.options.map((opt) => {
                  const selected = activeQuiz.selectedKey === opt.key;
                  const isCorrect = opt.key === activeQuiz.correctKey;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleSelectQuizOption(activeQuiz.id, opt.key)}
                      className={`w-full h-[48px] rounded-[6px] border px-4 flex items-center gap-4 text-left transition-all active:scale-[0.99] cursor-pointer ${
                        selected
                          ? isCorrect
                            ? "border-[#26c163] bg-[#e9fbf0]"
                            : "border-[#eb1f26] bg-[#fef2f2]"
                          : "border-[#d7dae0] bg-white hover:bg-[#f7f8f8]"
                      }`}
                    >
                      <span
                        className={`size-[20px] rounded-full border-[2px] flex items-center justify-center shrink-0 ${
                          selected
                            ? isCorrect
                              ? "border-[#26c163]"
                              : "border-[#eb1f26]"
                            : "border-[#24262d]"
                        }`}
                      >
                        {selected && (
                          <span
                            className={`size-[10px] rounded-full ${
                              isCorrect ? "bg-[#26c163]" : "bg-[#eb1f26]"
                            }`}
                          />
                        )}
                      </span>
                      <span className="text-[16px] font-medium text-[#24262d]">
                        {opt.label}
                      </span>
                      {selected && (
                        <span
                          className={`ml-auto text-[11px] font-semibold ${
                            isCorrect ? "text-[#1bab54]" : "text-[#eb1f26]"
                          }`}
                        >
                          {isCorrect ? "Correct!" : "Try again"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <HomeIndicator />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* SCREEN 11: LEAVE CLASS ALERT MODAL (1057:6186) */}
      <AnimatePresence>
        {isLeaveAlertOpen && (
          <motion.div
            initial={staticPreview ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-0 z-50 bg-[#1b1b1b]/65 flex flex-col items-center justify-center px-6"
            style={{ fontFamily: "Inter, sans-serif" }}
          >
            <motion.div
              initial={staticPreview ? false : { scale: 0.92, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 12 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className="w-full max-w-[334px] bg-white rounded-[25px] p-5 shadow-2xl flex flex-col items-center text-center"
            >
              <div className="w-full flex justify-end">
                <button
                  type="button"
                  aria-label="Close leave modal"
                  onClick={() => onScreenChange("teacher-inbox")}
                  className="text-[#656565] hover:text-[#292929] p-1 -mt-1 -mr-1 cursor-pointer text-[22px] leading-none"
                >
                  ×
                </button>
              </div>
              <img
                src="/10ms/pleading-face.png"
                alt="Pleading emoji"
                className="w-[104px] h-[104px] object-contain -mt-2 mb-3"
              />
              <h3 className="text-[18px] font-bold text-[#24262d] leading-snug">
                Want to get out of class?
              </h3>
              <p className="mt-1.5 text-[13.5px] text-[#697183] leading-[1.45] px-1">
                Taking the class is important for you to continue learning. Are you sure you want to get out of class?
              </p>
              <div className="w-full mt-5 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => onScreenChange("class-rating")}
                  className="w-full h-[45px] rounded-[8px] bg-[#00a651] hover:bg-[#009247] active:scale-[0.99] transition-all text-white text-[15px] font-medium cursor-pointer"
                >
                  Want to get out for a while
                </button>
                <button
                  type="button"
                  onClick={() => onScreenChange("teacher-inbox")}
                  className="w-full py-1.5 text-[15px] font-medium text-[#1bab54] hover:text-[#186336] transition-colors cursor-pointer"
                >
                  Want to get out for a while
                </button>
              </div>
            </motion.div>

            <div className="absolute bottom-0 left-0 right-0">
              <HomeIndicator light />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SCREEN 12: CLASS RATING SHEET (1190:1681) */}
      <AnimatePresence>
        {isRatingOpen && (
          <motion.div
            initial={staticPreview ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-0 z-50 bg-[#1b1b1b]/55 flex flex-col justify-end"
            style={{ fontFamily: "Inter, sans-serif" }}
          >
            <motion.div
              initial={staticPreview ? false : { y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="w-full h-[86%] bg-white rounded-t-[24px] flex flex-col shadow-2xl"
            >
              <div className="px-5 pt-5 pb-3 flex items-center justify-between">
                <h3 className="text-[20px] font-bold text-[#292929]">Class Rating</h3>
                <button
                  type="button"
                  aria-label="Close rating sheet"
                  onClick={() => onScreenChange("teacher-inbox")}
                  className="text-[#656565] hover:text-[#292929] p-1 cursor-pointer text-[22px] leading-none"
                >
                  ×
                </button>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center px-6 -mt-8 text-center">
                <img
                  src="/10ms/thinking-face.gif"
                  alt="Thinking emoji"
                  className="w-[108px] h-[108px] object-contain mb-4"
                />
                <h4 className="text-[18px] font-bold text-[#24262d]">
                  {ratingSubmitted ? "Thanks for rating this class!" : "Want to get out of class?"}
                </h4>

                {/* Interactive 5-Star Rating */}
                <div className="mt-5 flex items-center justify-center gap-2.5">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= rating;
                    return (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Rate ${star} stars`}
                        onClick={() => {
                          setRating(star);
                          setRatingSubmitted(true);
                        }}
                        className="transition-transform active:scale-90 hover:scale-110 cursor-pointer"
                      >
                        <svg width="42" height="42" viewBox="0 0 24 24" fill="none">
                          <path
                            d="M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.51L12 17.3l-5.84 3.08 1.11-6.51-4.72-4.6 6.53-.95L12 2.4Z"
                            fill={active ? "#f5b301" : "#d8dce3"}
                            stroke={active ? "#e0a200" : "#d8dce3"}
                            strokeWidth="1"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 w-[260px] flex items-center justify-between text-[14px] font-medium text-[#697183]">
                  <span>Bad</span>
                  <span>Good</span>
                </div>

                {ratingSubmitted && (
                  <button
                    type="button"
                    onClick={() => {
                      setRating(0);
                      setRatingSubmitted(false);
                      onScreenChange("loading");
                    }}
                    className="mt-7 px-6 py-2.5 rounded-[10px] bg-[#00a651] hover:bg-[#009247] text-white text-[14px] font-medium transition-colors cursor-pointer"
                  >
                    Rejoin Live Class
                  </button>
                )}
              </div>

              <HomeIndicator />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
