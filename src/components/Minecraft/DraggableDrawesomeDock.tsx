import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useMotionValue, animate } from "framer-motion";
import {
  Toolbar,
  ToolIcon,
  type Pen,
  type PenId,
  type ToolId,
  type ToolState,
} from "drawesome";

type DockEdge = "bottom" | "left" | "right" | "free";

interface DraggableDrawesomeDockProps {
  toolState: ToolState;
  inkFor: (id: PenId) => string;
  pens: Pen[];
  isNarrow: boolean;
  theme: "light" | "dark";
  shortcuts: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onCollapse: () => void;
  onExpand: () => void;
  onSelect: (id: ToolId) => void;
  onChange: (patch: Partial<ToolState>) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  hasStrokes: boolean;
  onNotify?: (msg: string) => void;
}

const SNAP_THRESHOLD = 78;

function haptic(ms = 10) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(ms);
    }
  } catch {}
}

export default function DraggableDrawesomeDock({
  toolState,
  inkFor,
  pens,
  isNarrow,
  theme,
  shortcuts,
  collapsed,
  onToggleCollapse,
  onCollapse,
  onExpand,
  onSelect,
  onChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClear,
  hasStrokes,
  onNotify,
}: DraggableDrawesomeDockProps) {
  const isDark = theme === "dark";
  const [dockEdge, setDockEdge] = useState<DockEdge>(() =>
    isNarrow ? "left" : "bottom"
  );
  const [freePos, setFreePos] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [snapPreview, setSnapPreview] = useState<"bottom" | "left" | "right" | null>(
    null
  );

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);

  const dragSessionRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startRect: DOMRect;
    active: boolean;
    fromHandle: boolean;
  } | null>(null);

  useEffect(() => {
    setDockEdge((prev) => {
      if (prev === "free") return prev;
      if (isNarrow && prev === "bottom") return "left";
      if (!isNarrow && prev === "left") return "bottom";
      return prev;
    });
  }, [isNarrow]);

  useEffect(() => {
    const onResize = () => {
      setFreePos((prev) => {
        if (!prev || !wrapRef.current) return prev;
        const rect = wrapRef.current.getBoundingClientRect();
        const maxX = Math.max(10, window.innerWidth - rect.width - 10);
        const maxY = Math.max(68, window.innerHeight - rect.height - 10);
        return {
          x: Math.min(Math.max(10, prev.x), maxX),
          y: Math.min(Math.max(68, prev.y), maxY),
        };
      });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const placement: "bottom" | "left" | "right" =
    dockEdge === "left"
      ? "left"
      : dockEdge === "right"
      ? "right"
      : dockEdge === "bottom"
      ? "bottom"
      : isNarrow
      ? "left"
      : "bottom";

  const detectSnapZone = (
    cx: number,
    cy: number
  ): "bottom" | "left" | "right" | null => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const distLeft = cx;
    const distRight = vw - cx;
    const distBottom = vh - cy;

    if (distLeft < SNAP_THRESHOLD && distLeft <= distRight && distLeft <= distBottom) {
      return "left";
    }
    if (distRight < SNAP_THRESHOLD && distRight <= distLeft && distRight <= distBottom) {
      return "right";
    }
    if (distBottom < SNAP_THRESHOLD + 18) {
      return "bottom";
    }
    return null;
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    fromHandle: boolean
  ) => {
    e.stopPropagation();
    const target = e.target as HTMLElement;
    if (
      !fromHandle &&
      target.closest("button,input,[role='slider'],a,select,textarea")
    ) {
      return;
    }
    const el = wrapRef.current;
    if (!el) return;

    if (fromHandle) {
      e.preventDefault();
    }

    try {
      el.setPointerCapture(e.pointerId);
    } catch {}

    const rect = el.getBoundingClientRect();
    dragSessionRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startRect: rect,
      active: fromHandle,
      fromHandle,
    };

    if (fromHandle) {
      haptic(8);
      setIsDragging(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = dragSessionRef.current;
    if (!s || s.pointerId !== e.pointerId) return;

    const dx = e.clientX - s.startClientX;
    const dy = e.clientY - s.startClientY;

    if (!s.active) {
      if (Math.hypot(dx, dy) < 6) return;
      s.active = true;
      haptic(8);
      setIsDragging(true);
    }

    e.preventDefault();
    dragX.set(dx);
    dragY.set(dy);

    const centerX = s.startRect.left + s.startRect.width / 2 + dx;
    const centerY = s.startRect.top + s.startRect.height / 2 + dy;
    const zone = detectSnapZone(centerX, centerY);
    setSnapPreview((prev) => {
      if (prev !== zone && zone !== null) haptic(6);
      return zone;
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = dragSessionRef.current;
    if (!s || s.pointerId !== e.pointerId) return;
    dragSessionRef.current = null;

    try {
      wrapRef.current?.releasePointerCapture(e.pointerId);
    } catch {}

    if (!s.active) return;

    const dx = e.clientX - s.startClientX;
    const dy = e.clientY - s.startClientY;
    const centerX = s.startRect.left + s.startRect.width / 2 + dx;
    const centerY = s.startRect.top + s.startRect.height / 2 + dy;
    const zone = detectSnapZone(centerX, centerY);

    setIsDragging(false);
    setSnapPreview(null);

    if (zone) {
      haptic(14);
      setDockEdge(zone);
      setFreePos(null);
      animate(dragX, 0, { type: "spring", stiffness: 460, damping: 32 });
      animate(dragY, 0, { type: "spring", stiffness: 460, damping: 32 });
    } else {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const nextX = Math.min(
        Math.max(10, s.startRect.left + dx),
        Math.max(10, vw - s.startRect.width - 10)
      );
      const nextY = Math.min(
        Math.max(68, s.startRect.top + dy),
        Math.max(68, vh - s.startRect.height - 10)
      );
      setDockEdge("free");
      setFreePos({ x: nextX, y: nextY });
      dragX.set(0);
      dragY.set(0);
    }
  };

  const resetPosition = () => {
    haptic(12);
    setDockEdge(isNarrow ? "left" : "bottom");
    setFreePos(null);
    animate(dragX, 0, { type: "spring", stiffness: 460, damping: 32 });
    animate(dragY, 0, { type: "spring", stiffness: 460, damping: 32 });
    onNotify?.("Toolbar docked to default edge");
  };

  const isVertical = placement === "left" || placement === "right";

  const positionClass =
    dockEdge === "free"
      ? "fixed z-[7000]"
      : dockEdge === "left"
      ? "fixed z-[7000] left-3 top-1/2 -translate-y-1/2"
      : dockEdge === "right"
      ? "fixed z-[7000] right-3 top-1/2 -translate-y-1/2"
      : "fixed z-[7000] bottom-5 left-1/2 -translate-x-1/2";

  return (
    <>
      {/* MAGNETIC EDGE SNAP GHOST PREVIEWS */}
      <AnimatePresence>
        {isDragging && snapPreview === "left" && (
          <motion.div
            key="snap-left"
            initial={{ opacity: 0, x: -16, scale: 0.92 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -16, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 500, damping: 34 }}
            className="fixed left-3 top-1/2 -translate-y-1/2 w-[72px] h-[300px] rounded-[36px] border-2 border-dashed border-[#ff5100] bg-[#ff5100]/12 backdrop-blur-xs z-[6900] pointer-events-none"
          />
        )}
        {isDragging && snapPreview === "right" && (
          <motion.div
            key="snap-right"
            initial={{ opacity: 0, x: 16, scale: 0.92 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 16, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 500, damping: 34 }}
            className="fixed right-3 top-1/2 -translate-y-1/2 w-[72px] h-[300px] rounded-[36px] border-2 border-dashed border-[#ff5100] bg-[#ff5100]/12 backdrop-blur-xs z-[6900] pointer-events-none"
          />
        )}
        {isDragging && snapPreview === "bottom" && (
          <motion.div
            key="snap-bottom"
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 500, damping: 34 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 w-[320px] sm:w-[460px] max-w-[90vw] h-[84px] rounded-[42px] border-2 border-dashed border-[#ff5100] bg-[#ff5100]/12 backdrop-blur-xs z-[6900] pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* DRAGGABLE DRAWESOME DOCK */}
      <motion.div
        ref={wrapRef}
        onPointerDown={(e) => handlePointerDown(e, false)}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        animate={{
          scale: isDragging ? 1.035 : 1,
        }}
        transition={{ type: "spring", stiffness: 480, damping: 30 }}
        style={{
          x: dragX,
          y: dragY,
          ...(dockEdge === "free" && freePos
            ? { left: freePos.x, top: freePos.y }
            : {}),
          touchAction: "none",
        }}
        className={`${positionClass} pointer-events-auto flex flex-col items-center gap-1.5 ${
          isDragging ? "cursor-grabbing" : ""
        }`}
        data-placement={placement}
      >
        {/* Dual-Action Control Capsule: Tap "Drawesome" to Expand/Collapse + Drag Handle to Move */}
        <div
          className={`flex items-center rounded-full border backdrop-blur-xl shadow-md overflow-hidden transition-colors ${
            isDragging
              ? "bg-[#ff5100] border-[#ff5100] text-white shadow-[0_6px_20px_rgba(255,81,0,0.38)]"
              : isDark
              ? "bg-[#1a1a1f]/92 border-white/15 text-white/85"
              : "bg-white/94 border-black/[0.09] text-[#222]"
          }`}
        >
          {/* Clickable Drawesome Expand / Collapse Toggle */}
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              haptic(8);
              onToggleCollapse();
            }}
            title={collapsed ? "Expand Drawesome tools" : "Collapse Drawesome tools"}
            className={`px-2.5 py-1.5 text-[11px] font-semibold tracking-[-0.01em] flex items-center gap-1.5 cursor-pointer transition-colors active:scale-95 ${
              isDragging
                ? "text-white"
                : isDark
                ? "hover:bg-white/10"
                : "hover:bg-black/[0.04]"
            }`}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor:
                  toolState.active === "eraser" ? "#9ca3af" : toolState.color,
              }}
            />
            {!isVertical && <span>Drawesome</span>}
            <motion.svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              animate={{ rotate: collapsed ? 180 : 0 }}
              transition={{ type: "spring", stiffness: 450, damping: 28 }}
            >
              <path
                d="M6 9l6 6 6-6"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </motion.svg>
          </button>

          <div
            className={`w-px h-3.5 ${
              isDragging
                ? "bg-white/30"
                : isDark
                ? "bg-white/15"
                : "bg-black/10"
            }`}
          />

          {/* Tactile Drag Grip */}
          <div
            onPointerDown={(e) => handlePointerDown(e, true)}
            onDoubleClick={resetPosition}
            title="Drag to move or snap to edges · Double-tap to reset"
            className="px-2.5 py-1.5 flex items-center gap-1 cursor-grab active:cursor-grabbing touch-none"
          >
            <svg width="12" height="6" viewBox="0 0 12 6" fill="currentColor">
              <circle cx="2" cy="1.5" r="1.15" />
              <circle cx="6" cy="1.5" r="1.15" />
              <circle cx="10" cy="1.5" r="1.15" />
              <circle cx="2" cy="4.5" r="1.15" />
              <circle cx="6" cy="4.5" r="1.15" />
              <circle cx="10" cy="4.5" r="1.15" />
            </svg>
            {isDragging && snapPreview && (
              <span className="text-[9.5px] font-bold uppercase tracking-wider">
                {snapPreview}
              </span>
            )}
          </div>
        </div>

        {/* Drawesome Toolbar (Click collapsed disc to expand; click minimize/toggle to collapse) */}
        <div
          className={`transition-shadow duration-200 rounded-[44px] ${
            isDragging ? "drop-shadow-[0_18px_36px_rgba(0,0,0,0.24)]" : ""
          }`}
        >
          <Toolbar
            placement={placement}
            collapsed={collapsed}
            onCollapse={onCollapse}
            onExpand={onExpand}
            icon={
              <ToolIcon
                id={toolState.active === "eraser" ? "eraser" : toolState.active}
                color={toolState.color}
                look="studio"
                size={42}
              />
            }
            tool={toolState}
            inkFor={inkFor}
            tooltips={!isNarrow && !isDragging}
            pens={pens}
            eraser={true}
            look="studio"
            gauge={true}
            theme={theme}
            shortcuts={shortcuts}
            controls={
              isVertical || isNarrow
                ? {
                    color: true,
                    size: true,
                    opacity: false,
                    undo: true,
                    clear: true,
                    custom: false,
                    minimize: true,
                  }
                : {
                    color: true,
                    size: true,
                    opacity: true,
                    undo: true,
                    clear: true,
                    custom: true,
                    minimize: true,
                  }
            }
            onSelect={onSelect}
            onChange={onChange}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={onUndo}
            onRedo={onRedo}
            onClear={onClear}
            hasStrokes={hasStrokes}
          />
        </div>
      </motion.div>
    </>
  );
}
