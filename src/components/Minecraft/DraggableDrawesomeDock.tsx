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
  isCompact: boolean;
  isShortLandscape: boolean;
  theme: "light" | "dark";
  shortcuts: boolean;
  collapsed: boolean;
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
}

const SNAP_THRESHOLD = 72;
const DRAG_INTENT_PX = 9;
const DOUBLE_TAP_MS = 380;

function haptic(ms = 10) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(ms);
    }
  } catch {}
}

/**
 * Directly-draggable, auto-fitted Drawesome bar:
 * - Scopes `.sd` CSS tokens strictly here so Tailwind buttons outside are never overridden
 * - Dynamically scales to fit portrait phones AND short landscape phones without ever clipping off screen
 * - Drag directly on the bar or collapsed disc to move & magnetically snap Left/Right/Bottom or float freely
 * - Double-tap the currently selected tool to collapse into the floating disc; tap disc to expand
 */
export default function DraggableDrawesomeDock({
  toolState,
  inkFor,
  pens,
  isCompact,
  isShortLandscape,
  theme,
  shortcuts,
  collapsed,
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
}: DraggableDrawesomeDockProps) {
  const [vw, setVw] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1280
  );
  const [vh, setVh] = useState(() =>
    typeof window !== "undefined" ? window.innerHeight : 800
  );

  // Landscape phones default to bottom horizontal tray so it never clips top/bottom!
  const [dockEdge, setDockEdge] = useState<DockEdge>(() =>
    isCompact && !isShortLandscape ? "left" : "bottom"
  );
  const [freePos, setFreePos] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [snapPreview, setSnapPreview] = useState<"bottom" | "left" | "right" | null>(
    null
  );

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const justDraggedRef = useRef(false);
  const lastToolTapRef = useRef<{ id: ToolId; time: number } | null>(null);

  const dragSessionRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startRect: DOMRect;
    active: boolean;
  } | null>(null);

  useEffect(() => {
    const onResize = () => {
      setVw(window.innerWidth);
      setVh(window.innerHeight);
      setFreePos((prev) => {
        if (!prev || !wrapRef.current) return prev;
        const rect = wrapRef.current.getBoundingClientRect();
        const maxX = Math.max(8, window.innerWidth - rect.width - 8);
        const maxY = Math.max(60, window.innerHeight - rect.height - 8);
        return {
          x: Math.min(Math.max(8, prev.x), maxX),
          y: Math.min(Math.max(60, prev.y), maxY),
        };
      });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Automatically pick the safest edge when rotating between portrait & landscape phone
  useEffect(() => {
    setDockEdge((prev) => {
      if (prev === "free") return prev;
      if (isShortLandscape) return "bottom";
      if (isCompact) return "left";
      return "bottom";
    });
  }, [isCompact, isShortLandscape]);

  const placement: "bottom" | "left" | "right" =
    dockEdge === "left"
      ? "left"
      : dockEdge === "right"
      ? "right"
      : dockEdge === "bottom"
      ? "bottom"
      : isCompact && !isShortLandscape
      ? "left"
      : "bottom";

  const isVertical = placement === "left" || placement === "right";

  // Dynamically compute fitScale so Drawesome NEVER breaks off screen on portrait OR landscape phones!
  const fitScale = (() => {
    if (collapsed) return isCompact ? 0.88 : 1;
    if (isVertical) {
      // Full vertical rail with 5-7 tools is ~440-540px tall; fit comfortably inside available height
      const estHeight = pens.length * 46 + 170;
      const availHeight = Math.max(200, vh - 110);
      const raw = availHeight / estHeight;
      return Math.min(isCompact ? 0.82 : 0.96, Math.max(0.56, raw));
    } else {
      // Horizontal bottom bar is ~520-640px wide; fit comfortably inside available width
      const estWidth = pens.length * 50 + 230;
      const availWidth = Math.max(260, vw - 24);
      const rawW = availWidth / estWidth;
      const cap = isShortLandscape ? 0.74 : isCompact ? 0.82 : 0.96;
      return Math.min(cap, Math.max(0.58, rawW));
    }
  })();

  const detectSnapZone = (
    cx: number,
    cy: number
  ): "bottom" | "left" | "right" | null => {
    const distLeft = cx;
    const distRight = vw - cx;
    const distBottom = vh - cy;

    if (distLeft < SNAP_THRESHOLD && distLeft <= distRight && distLeft <= distBottom) {
      return "left";
    }
    if (distRight < SNAP_THRESHOLD && distRight <= distLeft && distRight <= distBottom) {
      return "right";
    }
    if (distBottom < SNAP_THRESHOLD + 16) {
      return "bottom";
    }
    return null;
  };

  const handlePointerDownCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const target = e.target as HTMLElement;
    if (
      target.closest(
        "input,textarea,select,[role='slider'],[class*='BarSlider'],[class*='Spectrum']"
      )
    ) {
      return;
    }

    const el = wrapRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    dragSessionRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startRect: rect,
      active: false,
    };
  };

  const handlePointerMoveCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = dragSessionRef.current;
    if (!s || s.pointerId !== e.pointerId) return;

    const dx = e.clientX - s.startClientX;
    const dy = e.clientY - s.startClientY;

    if (!s.active) {
      if (Math.hypot(dx, dy) < DRAG_INTENT_PX) return;
      s.active = true;
      justDraggedRef.current = true;
      haptic(8);
      setIsDragging(true);
      try {
        wrapRef.current?.setPointerCapture(e.pointerId);
      } catch {}
    }

    e.preventDefault();
    e.stopPropagation();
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

  const handlePointerUpCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = dragSessionRef.current;
    if (!s || s.pointerId !== e.pointerId) return;
    dragSessionRef.current = null;

    if (!s.active) return;

    e.stopPropagation();
    try {
      wrapRef.current?.releasePointerCapture(e.pointerId);
    } catch {}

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
      const nextX = Math.min(
        Math.max(8, s.startRect.left + dx),
        Math.max(8, vw - s.startRect.width - 8)
      );
      const nextY = Math.min(
        Math.max(60, s.startRect.top + dy),
        Math.max(60, vh - s.startRect.height - 8)
      );
      setDockEdge("free");
      setFreePos({ x: nextX, y: nextY });
      dragX.set(0);
      dragY.set(0);
    }

    window.setTimeout(() => {
      justDraggedRef.current = false;
    }, 120);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (justDraggedRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handleToolSelect = (id: ToolId) => {
    if (justDraggedRef.current) return;
    const now = Date.now();
    const prev = lastToolTapRef.current;

    if (
      toolState.active === id &&
      prev &&
      prev.id === id &&
      now - prev.time < DOUBLE_TAP_MS
    ) {
      lastToolTapRef.current = null;
      haptic(10);
      onCollapse();
      return;
    }

    lastToolTapRef.current = { id, time: now };
    onSelect(id);
  };

  const handleExpand = () => {
    if (justDraggedRef.current) return;
    haptic(8);
    onExpand();
  };

  const positionClass =
    dockEdge === "free"
      ? "fixed z-[70]"
      : dockEdge === "left"
      ? "fixed z-[70] left-2.5 top-[55%] -translate-y-1/2"
      : dockEdge === "right"
      ? "fixed z-[70] right-2.5 top-[55%] -translate-y-1/2"
      : "fixed z-[70] bottom-3 left-1/2 -translate-x-1/2";

  const transformOrigin =
    dockEdge === "left"
      ? "left center"
      : dockEdge === "right"
      ? "right center"
      : dockEdge === "bottom"
      ? "bottom center"
      : "top left";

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
            className="fixed left-2.5 top-[55%] -translate-y-1/2 w-[56px] h-[220px] rounded-[28px] border-2 border-dashed border-[#ff5100] bg-[#ff5100]/12 backdrop-blur-xs z-[68] pointer-events-none"
          />
        )}
        {isDragging && snapPreview === "right" && (
          <motion.div
            key="snap-right"
            initial={{ opacity: 0, x: 16, scale: 0.92 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 16, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 500, damping: 34 }}
            className="fixed right-2.5 top-[55%] -translate-y-1/2 w-[56px] h-[220px] rounded-[28px] border-2 border-dashed border-[#ff5100] bg-[#ff5100]/12 backdrop-blur-xs z-[68] pointer-events-none"
          />
        )}
        {isDragging && snapPreview === "bottom" && (
          <motion.div
            key="snap-bottom"
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 500, damping: 34 }}
            className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[280px] sm:w-[400px] max-w-[88vw] h-[64px] rounded-[32px] border-2 border-dashed border-[#ff5100] bg-[#ff5100]/12 backdrop-blur-xs z-[68] pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* SCOPED `.sd` DRAWESOME COMPONENT — AUTO-FITTED TO NEVER BREAK SCREEN */}
      <motion.div
        ref={wrapRef}
        onPointerDownCapture={handlePointerDownCapture}
        onPointerMoveCapture={handlePointerMoveCapture}
        onPointerUpCapture={handlePointerUpCapture}
        onPointerCancelCapture={handlePointerUpCapture}
        onClickCapture={handleClickCapture}
        animate={{
          scale: isDragging ? fitScale * 1.04 : fitScale,
        }}
        transition={{ type: "spring", stiffness: 480, damping: 30 }}
        style={{
          x: dragX,
          y: dragY,
          transformOrigin,
          ...(dockEdge === "free" && freePos
            ? { left: freePos.x, top: freePos.y }
            : {}),
          touchAction: "none",
        }}
        className={`sd ${positionClass} pointer-events-auto ${
          isDragging
            ? "cursor-grabbing drop-shadow-[0_18px_36px_rgba(0,0,0,0.25)]"
            : "cursor-grab"
        }`}
        data-theme={theme}
        data-depth="regular"
        data-placement={placement}
      >
        <Toolbar
          placement={placement}
          collapsed={collapsed}
          onCollapse={onCollapse}
          onExpand={handleExpand}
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
          tooltips={!isCompact && !isDragging}
          pens={pens}
          eraser={true}
          look="studio"
          gauge={true}
          theme={theme}
          shortcuts={shortcuts}
          controls={
            isVertical || isCompact
              ? {
                  color: true,
                  size: true,
                  opacity: false,
                  undo: true,
                  clear: !isCompact,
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
          onSelect={handleToolSelect}
          onChange={onChange}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={onUndo}
          onRedo={onRedo}
          onClear={onClear}
          hasStrokes={hasStrokes}
        />
      </motion.div>
    </>
  );
}
