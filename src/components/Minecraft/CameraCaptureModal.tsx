import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { readImageFileForCanvas } from "@/services/pdfImporter";

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (data: { src: string; width: number; height: number; name: string }) => void;
}

export default function CameraCaptureModal({
  isOpen,
  onClose,
  onCapture,
}: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<{
    src: string;
    width: number;
    height: number;
  } | null>(null);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      setPreview(null);
      setError(null);
      return;
    }

    if (preview) {
      stopStream();
      return;
    }

    let cancelled = false;
    async function startCamera() {
      setLoading(true);
      setError(null);
      stopStream();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError("Live camera stream is unavailable in this browser. Use the Native Phone Camera button below.");
        setLoading(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            "Camera permission denied or no camera detected. You can still use Native Phone Camera or import from device."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isOpen, facingMode, preview]);

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const src = canvas.toDataURL("image/jpeg", 0.92);

    const placeMax = 640;
    const scale = Math.min(1, placeMax / Math.max(canvas.width, canvas.height));
    setPreview({
      src,
      width: Math.max(240, Math.round(canvas.width * scale)),
      height: Math.max(180, Math.round(canvas.height * scale)),
    });
  };

  const handleConfirm = () => {
    if (!preview) return;
    const stamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    onCapture({
      src: preview.src,
      width: preview.width,
      height: preview.height,
      name: `Capture ${stamp}`,
    });
    setPreview(null);
    onClose();
  };

  const handleNativeFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = await readImageFileForCanvas(file);
      onCapture(processed);
      onClose();
    } catch {
      setError("Could not read captured image.");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="w-full max-w-[560px] rounded-[24px] bg-[#141416] text-white border border-white/10 shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#ff5100] animate-pulse" />
                <h3 className="text-[15px] font-semibold tracking-[-0.02em]">
                  Capture to Canvas
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 transition-colors cursor-pointer"
                aria-label="Close camera"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M2 2L12 12M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {/* Viewfinder */}
            <div className="relative bg-black aspect-[4/3] w-full flex items-center justify-center overflow-hidden">
              {preview ? (
                <img
                  src={preview.src}
                  alt="Captured preview"
                  className="w-full h-full object-contain"
                />
              ) : error ? (
                <div className="px-6 text-center flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-white/60">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
                        stroke="currentColor"
                        strokeWidth="1.75"
                      />
                      <circle cx="12" cy="13" r="4" stroke="currentColor" strokeWidth="1.75" />
                    </svg>
                  </div>
                  <p className="text-[13px] text-white/70 max-w-[360px] leading-relaxed">{error}</p>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="w-full h-full object-cover"
                  />
                  {loading && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-[13px] text-white/80">
                      Starting camera...
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Controls */}
            <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 bg-[#18181b]">
              {/* Hidden native phone camera trigger */}
              <input
                ref={nativeInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleNativeFile}
                className="hidden"
              />

              {preview ? (
                <>
                  <button
                    type="button"
                    onClick={() => setPreview(null)}
                    className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-[13px] font-medium transition-colors cursor-pointer"
                  >
                    Retake
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="px-5 py-2.5 rounded-full bg-[#ff5100] hover:bg-[#e84a00] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    Add Photo to Canvas
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => nativeInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-[12.5px] font-medium text-white/90 transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                      <rect x="5" y="2" width="14" height="20" rx="2" stroke="currentColor" strokeWidth="1.8" />
                      <circle cx="12" cy="18" r="1" fill="currentColor" />
                    </svg>
                    Phone Camera
                  </button>

                  {!error && (
                    <button
                      type="button"
                      onClick={handleSnap}
                      disabled={loading}
                      className="w-13 h-13 rounded-full bg-white p-1 shadow-lg hover:scale-105 active:scale-95 transition-transform cursor-pointer disabled:opacity-40"
                      aria-label="Take photo"
                    >
                      <span className="block w-full h-full rounded-full border-2 border-[#141416] bg-white" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((prev) => (prev === "environment" ? "user" : "environment"))
                    }
                    className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-[12.5px] font-medium text-white/90 transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16M16 16h5v5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Flip
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
