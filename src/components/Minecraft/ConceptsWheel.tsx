import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PENS,
  ToolIcon,
  type PenId,
  type ToolId,
  type ToolState,
} from "drawesome";

interface ConceptsWheelProps {
  toolState: ToolState;
  inkFor: (id: PenId) => string;
  isDark: boolean;
  isCompact: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onSelect: (id: ToolId) => void;
  onChange: (patch: Partial<ToolState>) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSwitchToBar: () => void;
}

// Authentic COPIC-inspired color wheel spokes (code + hex, outer deep -> inner pastel)
const COPIC_SPOKES: Array<{
  family: string;
  shades: Array<{ code: string; hex: string }>;
}> = [
  {
    family: "Gray",
    shades: [
      { code: "110", hex: "#141416" },
      { code: "C9", hex: "#383c42" },
      { code: "C6", hex: "#6b7280" },
      { code: "C3", hex: "#b4bcc7" },
      { code: "C0", hex: "#e8ecef" },
    ],
  },
  {
    family: "Red",
    shades: [
      { code: "R39", hex: "#c81d4e" },
      { code: "R27", hex: "#ef4444" },
      { code: "R24", hex: "#f87171" },
      { code: "R22", hex: "#fca5a5" },
      { code: "R00", hex: "#ffe4e6" },
    ],
  },
  {
    family: "Orange",
    shades: [
      { code: "YR09", hex: "#ea580c" },
      { code: "YR07", hex: "#ff5100" },
      { code: "YR04", hex: "#fb923c" },
      { code: "YR02", hex: "#fdba74" },
      { code: "YR00", hex: "#ffedd5" },
    ],
  },
  {
    family: "Earth",
    shades: [
      { code: "E79", hex: "#4a2c20" },
      { code: "E39", hex: "#9a5b32" },
      { code: "E35", hex: "#c98b5b" },
      { code: "E31", hex: "#e5c19b" },
      { code: "E00", hex: "#fdf2e4" },
    ],
  },
  {
    family: "Yellow",
    shades: [
      { code: "Y19", hex: "#eab308" },
      { code: "Y15", hex: "#facc15" },
      { code: "Y08", hex: "#ffe047" },
      { code: "Y02", hex: "#fef08a" },
      { code: "Y000", hex: "#fefce8" },
    ],
  },
  {
    family: "Y-Green",
    shades: [
      { code: "YG09", hex: "#4d7c0f" },
      { code: "YG07", hex: "#84cc16" },
      { code: "YG05", hex: "#a3e635" },
      { code: "YG03", hex: "#d9f99d" },
      { code: "YG000", hex: "#f7fee7" },
    ],
  },
  {
    family: "Green",
    shades: [
      { code: "G19", hex: "#15803d" },
      { code: "G07", hex: "#22c55e" },
      { code: "G05", hex: "#4ade80" },
      { code: "G02", hex: "#86efac" },
      { code: "G00", hex: "#dcfce7" },
    ],
  },
  {
    family: "Teal",
    shades: [
      { code: "BG09", hex: "#0f766e" },
      { code: "BG07", hex: "#14b8a6" },
      { code: "BG05", hex: "#2dd4bf" },
      { code: "BG02", hex: "#99f6e4" },
      { code: "BG00", hex: "#ccfbf1" },
    ],
  },
  {
    family: "Blue",
    shades: [
      { code: "B29", hex: "#1d4ed8" },
      { code: "B26", hex: "#3b82f6" },
      { code: "B23", hex: "#60a5fa" },
      { code: "B12", hex: "#93c5fd" },
      { code: "B00", hex: "#dbeafe" },
    ],
  },
  {
    family: "Indigo",
    shades: [
      { code: "BV08", hex: "#4338ca" },
      { code: "BV04", hex: "#6366f1" },
      { code: "BV02", hex: "#818cf8" },
      { code: "BV01", hex: "#a5b4fc" },
      { code: "BV00", hex: "#e0e7ff" },
    ],
  },
  {
    family: "Violet",
    shades: [
      { code: "V17", hex: "#7e22ce" },
      { code: "V15", hex: "#a855f7" },
      { code: "V12", hex: "#c084fc" },
      { code: "V04", hex: "#d8b4fe" },
      { code: "V00", hex: "#f3e8ff" },
    ],
  },
  {
    family: "Pink",
    shades: [
      { code: "RV19", hex: "#be185d" },
      { code: "RV14", hex: "#ec4899" },
      { code: "RV11", hex: "#f472b6" },
      { code: "RV04", hex: "#f9a8d4" },
      { code: "RV00", hex: "#fce7f3" },
    ],
  },
];

const ALL_TOOLS: ToolId[] = [...PENS.map((p) => p.id), "eraser"];

function haptic(ms = 8) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(ms);
    }
  } catch {}
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function annularSectorPath(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number
): string {
  const p1 = polarToCartesian(cx, cy, rOuter, startDeg);
  const p2 = polarToCartesian(cx, cy, rOuter, endDeg);
  const p3 = polarToCartesian(cx, cy, rInner, endDeg);
  const p4 = polarToCartesian(cx, cy, rInner, startDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export default function ConceptsWheel({
  toolState,
  inkFor,
  isDark,
  isCompact,
  canUndo,
  canRedo,
  onSelect,
  onChange,
  onUndo,
  onRedo,
  onSwitchToBar,
}: ConceptsWheelProps) {
  const [expanded, setExpanded] = useState(true);
  const [showCopic, setShowCopic] = useState(false);
  const [showSizePop, setShowSizePop] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [copicAngle, setCopicAngle] = useState(0);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const spinRef = useRef<{
    pointerId: number;
    cx: number;
    cy: number;
    startAngle: number;
    origWheelAngle: number;
    target: "tool" | "copic";
    moved: boolean;
  } | null>(null);

  const hubRef = useRef<HTMLDivElement | null>(null);
  const copicRef = useRef<HTMLDivElement | null>(null);

  const wheelSize = isCompact ? 176 : 210;
  const half = wheelSize / 2;
  const rInner = isCompact ? 34 : 42;
  const rOuter = isCompact ? 82 : 98;

  const currentSize =
    toolState.active === "eraser" ? toolState.eraserSize : toolState.size;

  const handleHubPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const el = hubRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
      moved: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handleHubPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) < 7) return;
    d.moved = true;
    e.preventDefault();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const boxSize = expanded ? wheelSize : 58;
    const nx = Math.min(Math.max(8, d.origX + dx), Math.max(8, vw - boxSize - 8));
    const ny = Math.min(Math.max(64, d.origY + dy), Math.max(64, vh - boxSize - 8));
    setPos({ x: nx, y: ny });
  };

  const handleHubPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    if (!d.moved) {
      haptic(10);
      setExpanded((prev) => {
        const next = !prev;
        if (!next) {
          setShowCopic(false);
          setShowSizePop(false);
        }
        return next;
      });
    }
  };

  // Tangential spin gesture for the tool ring or COPIC wheel
  const startSpin = (
    e: React.PointerEvent,
    target: "tool" | "copic",
    container: HTMLElement | null
  ) => {
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angle = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
    spinRef.current = {
      pointerId: e.pointerId,
      cx,
      cy,
      startAngle: angle,
      origWheelAngle: target === "tool" ? wheelAngle : copicAngle,
      target,
      moved: false,
    };
  };

  const moveSpin = (e: React.PointerEvent) => {
    const s = spinRef.current;
    if (!s || s.pointerId !== e.pointerId) return;
    const angle = (Math.atan2(e.clientY - s.cy, e.clientX - s.cx) * 180) / Math.PI;
    let delta = angle - s.startAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    if (!s.moved && Math.abs(delta) < 5) return;
    s.moved = true;
    e.preventDefault();
    if (s.target === "tool") setWheelAngle(s.origWheelAngle + delta);
    else setCopicAngle(s.origWheelAngle + delta);
  };

  const endSpin = (e: React.PointerEvent) => {
    if (spinRef.current?.pointerId === e.pointerId) {
      const wasMoved = spinRef.current.moved;
      spinRef.current = null;
      if (wasMoved) {
        e.stopPropagation();
      }
    }
  };

  const sliceAngle = 360 / ALL_TOOLS.length;
  const copicWheelSize = isCompact ? Math.min(286, window.innerHeight - 84) : 336;
  const cHalf = copicWheelSize / 2;

  return (
    <>
      {/* CONCEPTS-INSPIRED ROTATABLE COPIC COLOR WHEEL OVERLAY */}
      <AnimatePresence>
        {showCopic && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCopic(false)}
              className="fixed inset-0 z-[72] bg-black/20 backdrop-blur-[2px]"
            />
            <motion.div
              ref={copicRef}
              initial={{ opacity: 0, scale: 0.78, rotate: -18 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.78, rotate: 12 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              onPointerDown={(e) => {
                e.stopPropagation();
                startSpin(e, "copic", copicRef.current);
              }}
              onPointerMove={moveSpin}
              onPointerUp={endSpin}
              onPointerCancel={endSpin}
              onWheel={(e) => {
                e.stopPropagation();
                setCopicAngle((a) => a + e.deltaY * 0.25);
              }}
              style={{
                width: copicWheelSize,
                height: copicWheelSize,
                touchAction: "none",
              }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[75] rounded-full shadow-[0_24px_64px_rgba(0,0,0,0.34)] select-none"
            >
              {/* Soft outer ring backdrop */}
              <div
                className={`absolute inset-0 rounded-full border backdrop-blur-xl ${
                  isDark
                    ? "bg-[#18181c]/92 border-white/15"
                    : "bg-white/94 border-black/10"
                }`}
              />

              {/* Rotatable COPIC Radial Color Fan */}
              <svg
                width={copicWheelSize}
                height={copicWheelSize}
                viewBox={`0 0 ${copicWheelSize} ${copicWheelSize}`}
                className="relative z-10 overflow-visible"
              >
                <g transform={`rotate(${copicAngle} ${cHalf} ${cHalf})`}>
                  {COPIC_SPOKES.map((spoke, si) => {
                    const spokeDeg = 360 / COPIC_SPOKES.length;
                    const a0 = si * spokeDeg + 1.2;
                    const a1 = (si + 1) * spokeDeg - 1.2;
                    const ringMin = cHalf * 0.34;
                    const ringMax = cHalf * 0.96;
                    const ringStep = (ringMax - ringMin) / spoke.shades.length;

                    return spoke.shades.map((shade, ri) => {
                      const rOut = ringMax - ri * ringStep - 1.5;
                      const rIn = ringMax - (ri + 1) * ringStep + 1.5;
                      const isActive =
                        toolState.color.toLowerCase() === shade.hex.toLowerCase();
                      const midAngle = (a0 + a1) / 2;
                      const labelPos = polarToCartesian(
                        cHalf,
                        cHalf,
                        (rIn + rOut) / 2,
                        midAngle
                      );

                      return (
                        <g
                          key={`${spoke.family}-${shade.code}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (spinRef.current?.moved) return;
                            haptic(10);
                            if (toolState.active === "eraser") onSelect("pen");
                            onChange({ color: shade.hex });
                            setShowCopic(false);
                          }}
                          className="cursor-pointer"
                        >
                          <path
                            d={annularSectorPath(cHalf, cHalf, rIn, rOut, a0, a1)}
                            fill={shade.hex}
                            stroke={
                              isActive
                                ? "#ff5100"
                                : isDark
                                ? "rgba(255,255,255,0.12)"
                                : "rgba(0,0,0,0.08)"
                            }
                            strokeWidth={isActive ? 2.6 : 0.8}
                          />
                          {ri <= 2 && (
                            <text
                              x={labelPos.x}
                              y={labelPos.y}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize={isCompact ? 7 : 8}
                              fontWeight={600}
                              fill={ri === 0 ? "#ffffff" : "#1a1a1a"}
                              fillOpacity={ri === 0 ? 0.9 : 0.72}
                              pointerEvents="none"
                            >
                              {shade.code}
                            </text>
                          )}
                        </g>
                      );
                    });
                  })}
                </g>
              </svg>

              {/* Center COPIC Hub */}
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  setShowCopic(false);
                }}
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 rounded-full border shadow-lg flex flex-col items-center justify-center cursor-pointer ${
                  isDark
                    ? "bg-[#1a1a1f] border-white/15 text-white"
                    : "bg-white border-black/10 text-[#1a1a1a]"
                }`}
                style={{ width: cHalf * 0.62, height: cHalf * 0.62 }}
              >
                <span
                  className="w-6 h-6 rounded-full border border-black/15 shadow-inner mb-0.5"
                  style={{ backgroundColor: toolState.color }}
                />
                <span className="text-[9.5px] font-bold tracking-wider uppercase opacity-75">
                  COPIC
                </span>
                <span className="text-[8.5px] opacity-45">Spin / Tap</span>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* CONCEPTS-INSPIRED RADIAL TOOL WHEEL */}
      <div
        ref={hubRef}
        style={
          pos
            ? { position: "fixed", left: pos.x, top: pos.y, zIndex: 70 }
            : undefined
        }
        className={`${
          pos ? "" : "fixed bottom-4 left-3 z-[70]"
        } pointer-events-auto select-none flex items-end gap-2`}
      >
        <motion.div
          layout
          transition={{ type: "spring", stiffness: 460, damping: 32 }}
          className="relative"
          style={{
            width: expanded ? wheelSize : 56,
            height: expanded ? wheelSize : 56,
          }}
        >
          {/* Expanded Radial Tool Ring */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, scale: 0.55 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.55 }}
                transition={{ type: "spring", stiffness: 440, damping: 30 }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  startSpin(e, "tool", hubRef.current);
                }}
                onPointerMove={moveSpin}
                onPointerUp={endSpin}
                onPointerCancel={endSpin}
                onWheel={(e) => {
                  e.stopPropagation();
                  setWheelAngle((a) => a + e.deltaY * 0.28);
                }}
                style={{
                  width: wheelSize,
                  height: wheelSize,
                  touchAction: "none",
                }}
                className="relative rounded-full shadow-[0_14px_40px_rgba(0,0,0,0.22)]"
              >
                {/* Radial Slice Ring */}
                <svg
                  width={wheelSize}
                  height={wheelSize}
                  viewBox={`0 0 ${wheelSize} ${wheelSize}`}
                  className="absolute inset-0"
                >
                  <g transform={`rotate(${wheelAngle} ${half} ${half})`}>
                    {ALL_TOOLS.map((tid, idx) => {
                      const a0 = idx * sliceAngle + 2.2;
                      const a1 = (idx + 1) * sliceAngle - 2.2;
                      const active = toolState.active === tid;
                      const fill = active
                        ? "#ff5100"
                        : isDark
                        ? "rgba(28, 28, 34, 0.94)"
                        : "rgba(255, 255, 255, 0.95)";

                      return (
                        <path
                          key={tid}
                          d={annularSectorPath(half, half, rInner, rOuter, a0, a1)}
                          fill={fill}
                          stroke={
                            active
                              ? "#ff5100"
                              : isDark
                              ? "rgba(255,255,255,0.12)"
                              : "rgba(0,0,0,0.08)"
                          }
                          strokeWidth={1.2}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (spinRef.current?.moved) return;
                            haptic(10);
                            onSelect(tid);
                          }}
                          className="cursor-pointer transition-colors"
                        />
                      );
                    })}
                  </g>
                </svg>

                {/* Drawesome Studio Pen Icons positioned along the radial slices */}
                {ALL_TOOLS.map((tid, idx) => {
                  const midAngle = idx * sliceAngle + sliceAngle / 2 + wheelAngle;
                  const pt = polarToCartesian(
                    half,
                    half,
                    (rInner + rOuter) / 2,
                    midAngle
                  );
                  const active = toolState.active === tid;
                  const color = tid === "eraser" ? "#f4a8b8" : inkFor(tid);

                  return (
                    <button
                      key={`icon-${tid}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (spinRef.current?.moved) return;
                        haptic(10);
                        onSelect(tid);
                      }}
                      title={tid}
                      style={{
                        left: pt.x,
                        top: pt.y,
                        transform: `translate(-50%, -50%) rotate(${midAngle}deg)`,
                      }}
                      className="sd absolute w-7 h-7 flex items-center justify-center pointer-events-auto cursor-pointer"
                    >
                      <div
                        className={`transition-transform ${
                          active ? "scale-115 drop-shadow-md" : "scale-90 opacity-90"
                        }`}
                      >
                        <ToolIcon
                          id={tid}
                          color={active && tid !== "eraser" ? "#ffffff" : color}
                          look="studio"
                          size={isCompact ? 22 : 26}
                        />
                      </div>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Center Hub (Tap to Expand/Collapse · Drag to Move Wheel Anywhere!) */}
          <div
            onPointerDown={handleHubPointerDown}
            onPointerMove={handleHubPointerMove}
            onPointerUp={handleHubPointerUp}
            onPointerCancel={handleHubPointerUp}
            title={
              expanded
                ? "Tap to collapse · Drag to move wheel"
                : "Tap to expand wheel · Drag to move"
            }
            style={{
              width: expanded ? rInner * 1.9 : 56,
              height: expanded ? rInner * 1.9 : 56,
              touchAction: "none",
            }}
            className={`sd absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 shadow-xl flex flex-col items-center justify-center cursor-grab active:cursor-grabbing z-20 transition-colors ${
              isDark
                ? "bg-[#1a1a20] border-white/20 text-white"
                : "bg-white border-black/10 text-[#1a1a1a]"
            }`}
          >
            <ToolIcon
              id={toolState.active}
              color={toolState.color}
              look="studio"
              size={expanded ? (isCompact ? 28 : 34) : 34}
            />
          </div>
        </motion.div>

        {/* Compact Companion Action Stack beside Wheel: COPIC Color, Size, Undo/Redo, Switch to Drawesome Bar */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, x: -10, scale: 0.92 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -10, scale: 0.92 }}
              className={`flex flex-col gap-1.5 p-1.5 rounded-2xl border backdrop-blur-xl shadow-lg ${
                isDark
                  ? "bg-[#16161b]/92 border-white/12 text-white"
                  : "bg-white/94 border-black/[0.09] text-[#1a1a1a]"
              }`}
            >
              {/* COPIC Color Wheel Trigger */}
              <button
                type="button"
                onClick={() => {
                  haptic(8);
                  setShowCopic((v) => !v);
                  setShowSizePop(false);
                }}
                title="Open COPIC Color Wheel"
                className="w-8 h-8 rounded-xl flex items-center justify-center relative cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                style={{
                  background:
                    "conic-gradient(#ef4444, #f97316, #eab308, #22c55e, #3b82f6, #a855f7, #ec4899, #ef4444)",
                }}
              >
                <span
                  className="w-5 h-5 rounded-full border-2 border-white shadow-sm"
                  style={{ backgroundColor: toolState.color }}
                />
              </button>

              {/* Size & Opacity Quick Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    haptic(8);
                    setShowSizePop((v) => !v);
                    setShowCopic(false);
                  }}
                  title="Stroke Size & Opacity"
                  className={`w-8 h-8 rounded-xl text-[10.5px] font-bold tabular-nums flex items-center justify-center cursor-pointer transition-colors ${
                    showSizePop
                      ? "bg-[#ff5100] text-white"
                      : isDark
                      ? "bg-white/10 hover:bg-white/15"
                      : "bg-black/[0.05] hover:bg-black/[0.1]"
                  }`}
                >
                  {Math.round(currentSize)}
                </button>

                <AnimatePresence>
                  {showSizePop && (
                    <motion.div
                      initial={{ opacity: 0, x: -8, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -8, scale: 0.95 }}
                      className={`absolute left-[calc(100%+10px)] bottom-0 w-[190px] p-3 rounded-2xl border shadow-2xl backdrop-blur-xl z-50 ${
                        isDark
                          ? "bg-[#1a1a1f]/95 border-white/15 text-white"
                          : "bg-white/96 border-black/10 text-[#1a1a1a]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
                        <span>Size</span>
                        <span className="tabular-nums opacity-70">
                          {Math.round(currentSize)}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={toolState.active === "eraser" ? 72 : 48}
                        value={currentSize}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (toolState.active === "eraser") {
                            onChange({ eraserSize: val });
                          } else {
                            onChange({ size: val });
                          }
                        }}
                        className="w-full accent-[#ff5100] mb-2.5"
                      />
                      {toolState.active !== "eraser" && (
                        <>
                          <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
                            <span>Opacity</span>
                            <span className="tabular-nums opacity-70">
                              {Math.round(toolState.opacity * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={10}
                            max={100}
                            value={Math.round(toolState.opacity * 100)}
                            onChange={(e) =>
                              onChange({ opacity: Number(e.target.value) / 100 })
                            }
                            className="w-full accent-[#ff5100]"
                          />
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Undo / Redo */}
              <button
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                title="Undo"
                className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer disabled:opacity-30 ${
                  isDark ? "hover:bg-white/10" : "hover:bg-black/[0.06]"
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M9 14L4 9l5-5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M20 20v-7a4 4 0 0 0-4-4H4"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                disabled={!canRedo}
                onClick={onRedo}
                title="Redo"
                className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer disabled:opacity-30 ${
                  isDark ? "hover:bg-white/10" : "hover:bg-black/[0.06]"
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M15 14l5-5-5-5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M4 20v-7a4 4 0 0 1 4-4h12"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {/* Switch back to Drawesome Tray */}
              <button
                type="button"
                onClick={() => {
                  haptic(8);
                  onSwitchToBar();
                }}
                title="Switch to Drawesome Tray"
                className={`w-8 h-8 rounded-xl text-[9.5px] font-bold flex items-center justify-center cursor-pointer ${
                  isDark
                    ? "bg-white/10 hover:bg-white/15"
                    : "bg-black/[0.06] hover:bg-black/[0.12]"
                }`}
              >
                Bar
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
