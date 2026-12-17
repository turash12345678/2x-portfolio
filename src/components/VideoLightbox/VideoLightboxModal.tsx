import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Hls from "hls.js";
import type { VideoEntry } from "@/pages/Dashboard";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, ArrowLeft01Icon, ArrowRight01Icon, ArrowUpRight01Icon, VolumeMute01Icon, VolumeHighIcon } from "@hugeicons/core-free-icons";

interface VideoLightboxModalProps {
  isOpen: boolean;
  currentIndex: number;
  videos: VideoEntry[];
  onClose: () => void;
  onNavigate: (newIndex: number) => void;
}

function resolveHlsUrl(url: string | null | undefined): { hlsUrl: string | null; playbackId: string | null } {
  if (!url) return { hlsUrl: null, playbackId: null };
  const trimmed = url.trim();

  if (trimmed.includes("mux.com")) {
    const parts = trimmed.split("/");
    const lastPart = parts[parts.length - 1].split("?")[0].split(".")[0];
    if (lastPart) {
      return {
        hlsUrl: `https://stream.mux.com/${lastPart}.m3u8`,
        playbackId: lastPart,
      };
    }
  }

  return { hlsUrl: trimmed, playbackId: null };
}

export default function VideoLightboxModal({
  isOpen,
  currentIndex,
  videos,
  onClose,
  onNavigate,
}: VideoLightboxModalProps) {
  const currentVideo = videos[currentIndex];
  const { hlsUrl, playbackId } = resolveHlsUrl(currentVideo?.streamUrl || currentVideo?.localVideoUrl);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  // HLS stream binding initialization
  useEffect(() => {
    if (!isOpen || !hlsUrl) return;
    const video = videoRef.current;
    if (!video) return;

    if (hlsUrl.includes(".m3u8") || hlsUrl.includes("stream.mux.com")) {
      if (Hls.isSupported()) {
        const hls = new Hls({ autoStartLoad: true, enableWorker: true });
        hls.loadSource(hlsUrl);
        hls.attachMedia(video);
        return () => hls.destroy();
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = hlsUrl;
      }
    } else {
      video.src = hlsUrl;
    }
  }, [isOpen, hlsUrl, currentIndex]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      } else if (e.key === "ArrowRight") {
        handleNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, currentIndex, videos.length]);

  if (!isOpen || !currentVideo) return null;

  const handlePrev = () => {
    const prevIdx = (currentIndex - 1 + videos.length) % videos.length;
    onNavigate(prevIdx);
  };

  const handleNext = () => {
    const nextIdx = (currentIndex + 1) % videos.length;
    onNavigate(nextIdx);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (playing) {
      v.pause();
      setPlaying(false);
    } else {
      v.play().then(() => setPlaying(true)).catch(() => {});
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMuted((prev) => !prev);
    if (videoRef.current) {
      videoRef.current.muted = !muted;
    }
  };

  const posterImage = playbackId
    ? `https://image.mux.com/${playbackId}/thumbnail.jpg?time=1&width=1280`
    : "";

  return (
    <AnimatePresence>
      <motion.div
        key="lightbox-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22 }}
        className="fixed inset-0 z-[100] flex items-center justify-center p-3 md:p-6"
        style={{
          backgroundColor: "rgba(0, 0, 0, 0.88)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
        }}
        onClick={onClose}
      >
        {/* Close Button (Top Right Outside / Overlay) */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 md:top-6 md:right-6 z-50 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center backdrop-blur-md transition-all shadow-lg border border-white/10"
          title="Close (Esc)"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={1.75} color="currentColor" />
        </button>

        {/* Previous Arrow Button (Left) */}
        {videos.length > 1 && (
          <button
            onClick={(e) => { e.stopPropagation(); handlePrev(); }}
            className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 z-50 w-12 h-12 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-md transition-all shadow-xl border border-white/15 active:scale-95"
            title="Previous Short (Left Arrow)"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={22} strokeWidth={1.75} color="currentColor" />
          </button>
        )}

        {/* Next Arrow Button (Right) */}
        {videos.length > 1 && (
          <button
            onClick={(e) => { e.stopPropagation(); handleNext(); }}
            className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-50 w-12 h-12 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-md transition-all shadow-xl border border-white/15 active:scale-95"
            title="Next Short (Right Arrow)"
          >
            <HugeiconsIcon icon={ArrowRight01Icon} size={22} strokeWidth={1.75} color="currentColor" />
          </button>
        )}

        {/* Main Lightbox Pop-up Player Container — Enlarged Size */}
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, scale: 0.93, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.93, y: 10 }}
          transition={{ type: "spring", stiffness: 350, damping: 30 }}
          className="relative w-[92vw] max-w-[1100px] h-[88vh] bg-[#0c0c0e] rounded-[24px] overflow-hidden shadow-2xl border border-white/10 flex flex-col justify-center"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Video Display Area */}
          <div
            className="relative w-full h-full bg-black flex items-center justify-center cursor-pointer overflow-hidden"
            onClick={togglePlay}
          >
            {hlsUrl ? (
              <video
                ref={videoRef}
                className="w-full h-full object-contain"
                autoPlay
                playsInline
                loop={true}
                muted={muted}
                controls={false}
              />
            ) : (
              <img src={posterImage} alt={currentVideo.title} className="w-full h-full object-contain" />
            )}

            {/* Smooth Bottom Overlay Bar: Title, Status & Action Buttons at Bottom */}
            <div className="px-6 py-5 bg-gradient-to-t from-black/90 via-black/50 to-transparent absolute bottom-0 left-0 right-0 z-30 flex items-end justify-between pointer-events-none">
              <div className="flex flex-col gap-1 pr-4">
                <h3 className="text-white text-[16px] md:text-[18px] font-semibold tracking-[-0.02em] leading-snug">
                  {currentVideo.title}
                </h3>
                <p className="text-[#a0a0a0] text-[13px] md:text-[14px] tracking-[-0.01em]">
                  {currentVideo.status}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 pointer-events-auto">
                {/* Backlink Icon (No "View Original" text label) */}
                {currentVideo.backlink && (
                  <a
                    href={currentVideo.backlink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all shadow-md border border-white/10"
                    title="Open post"
                  >
                    <HugeiconsIcon icon={ArrowUpRight01Icon} size={15} strokeWidth={1.75} color="currentColor" />
                  </a>
                )}

                {/* Sound Toggle Button */}
                <button
                  onClick={toggleMute}
                  className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all shadow-md border border-white/10"
                  title={muted ? "Unmute sound" : "Mute sound"}
                >
                  {muted ? (
                    <HugeiconsIcon icon={VolumeMute01Icon} size={16} strokeWidth={1.75} color="currentColor" />
                  ) : (
                    <HugeiconsIcon icon={VolumeHighIcon} size={16} strokeWidth={1.75} color="currentColor" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
