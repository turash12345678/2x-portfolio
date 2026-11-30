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

const SNAP_THRESHOLD = 76;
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
 * Pure, directly-draggable Drawesome component with zero extra bolted-on chrome:
 * - Drag directly on the Drawesome bar (or collapsed disc) to move & magnetically snap Left/Right/Bottom or float freely
 * - Double-tap the currently selected tool to collapse ("disexpand") into the floating disc
 * - Tap the collapsed disc to expand back into the full pen tray
 */
export default function DraggableDrawesomeDock({
  toolState,
  inkFor,
  pens,
  isNarrow,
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
        const maxY = Math.max(76, window.innerHeight - rect.height - 12);
        return {
          x: Math.min(Math.max(10, prev.x), maxX),
          y: Math.min(Math.max(76, prev.y), maxY),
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

  // Directly drag the Drawesome component itself (ignores sliders/text inputs so size/color sliders work smoothly)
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
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const nextX = Math.min(
        Math.max(10, s.startRect.left + dx),
        Math.max(10, vw - s.startRect.width - 10)
      );
      const nextY = Math.min(
        Math.max(76, s.startRect.top + dy),
        Math.max(76, vh - s.startRect.height - 12)
      );
      setDockEdge("free");
      setFreePos({ x: nextX, y: nextY });
      dragX.set(0);
      dragY.set(0);
    }

    // Suppress the trailing click event after finishing a drag
    window.setTimeout(() => {
      justDraggedRef.current = false;
    }, 120);
  };

  // Swallow stray click immediately after drag
  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (justDraggedRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  // Double-tap / re-click on the currently selected tool -> collapse ("disexpand") Drawesome!
  const handleToolSelect = (id: ToolId) => {
    if (justDraggedRef.current) return;
    const now = Date.now();
    const prev = lastToolTapRef.current;

    if (toolState.active === id && prev && prev.id === id && now - prev.time < DOUBLE_TAP_MS) {
      lastToolTapRef.current = null;
      haptic(10);
      onCollapse();
      return;
    }

    // Also if tapping an already-active tool, record tap time for double-tap collapse
    lastToolTapRef.current = { id, time: now };
    onSelect(id);
  };

  const handleExpand = () => {
    if (justDraggedRef.current) return;
    haptic(8);
    onExpand();
  };

  const isVertical = placement === "left" || placement === "right";

  // Safe dock positions that NEVER collide with the top navbar or bottom zoom HUD
  const positionClass =
    dockEdge === "free"
      ? "fixed z-[70]"
      : dockEdge === "left"
      ? "fixed z-[70] left-3 top-[54%] -translate-y-1/2"
      : dockEdge === "right"
      ? "fixed z-[70] right-3 top-[54%] -translate-y-1/2"
      : "fixed z-[70] bottom-5 left-1/2 -translate-x-1/2";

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
            className="fixed left-3 top-[54%] -translate-y-1/2 w-[68px] h-[300px] rounded-[34px] border-2 border-dashed border-[#ff5100] bg-[#ff5100]/12 backdrop-blur-xs z-[68] pointer-events-none"
          />
        )}
        {isDragging && snapPreview === "right" && (
          <motion.div
            key="snap-right"
            initial={{ opacity: 0, x: 16, scale: 0.92 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 16, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 500, damping: 34 }}
            className="fixed right-3 top-[54%] -translate-y-1/2 w-[68px] h-[300px] rounded-[34px] border-2 border-dashed border-[#ff5100] bg-[#ff5100]/12 backdrop-blur-xs z-[68] pointer-events-none"
          />
        )}
        {isDragging && snapPreview === "bottom" && (
          <motion.div
            key="snap-bottom"
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 500, damping: 34 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 w-[320px] sm:w-[460px] max-w-[90vw] h-[84px] rounded-[42px] border-2 border-dashed border-[#ff5100] bg-[#ff5100]/12 backdrop-blur-xs z-[68] pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* PURE DIRECTLY-DRAGGABLE DRAWESOME COMPONENT */}
      <motion.div
        ref={wrapRef}
        onPointerDownCapture={handlePointerDownCapture}
        onPointerMoveCapture={handlePointerMoveCapture}
        onPointerUpCapture={handlePointerUpCapture}
        onPointerCancelCapture={handlePointerUpCapture}
        onClickCapture={handleClickCapture}
        animate={{
          scale: isDragging ? 1.04 : 1,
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
        className={`${positionClass} pointer-events-auto ${
          isDragging
            ? "cursor-grabbing drop-shadow-[0_18px_36px_rgba(0,0,0,0.25)]"
            : "cursor-grab"
        }`}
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
