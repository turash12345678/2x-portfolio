import { motion } from "framer-motion";
import type { ShapeType } from "@/types/minecraft";

export type CanvasToolMode =
  | "draw"
  | "select"
  | "pan"
  | "laser"
  | ShapeType;

interface ExcalidrawToolBarProps {
  activeTool: CanvasToolMode;
  isDark: boolean;
  snapToGrid: boolean;
  showMinimap: boolean;
  onSelectTool: (tool: CanvasToolMode) => void;
  onToggleGrid: () => void;
  onToggleMinimap: () => void;
  onToggleZen: () => void;
  onOpenCommandPalette: () => void;
}

const TOOLS: Array<{
  id: CanvasToolMode;
  label: string;
  keyHint: string;
  icon: React.ReactNode;
}> = [
  {
    id: "select",
    label: "Select",
    keyHint: "V",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path d="M4 4l7.07 17 2.51-7.39L21 11.07z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "pan",
    label: "Hand",
    keyHint: "H",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path
          d="M18 11V6a2 2 0 0 0-4 0v4M14 10V4a2 2 0 0 0-4 0v6M10 10V6a2 2 0 0 0-4 0v8l-1.5-1.5a2 2 0 0 0-2.8 2.8l5.6 5.6A6 6 0 0 0 11.5 22H14a6 6 0 0 0 6-6v-5a2 2 0 0 0-2-2z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: "draw",
    label: "Draw",
    keyHint: "D",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path d="M12 19l7-7 3 3-7 7-3-3z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "rectangle",
    label: "Rectangle",
    keyHint: "R",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <rect x="4" y="5" width="16" height="14" rx="2.5" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: "diamond",
    label: "Diamond",
    keyHint: "M",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path d="M12 3l9 9-9 9-9-9z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "ellipse",
    label: "Ellipse",
    keyHint: "O",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <ellipse cx="12" cy="12" rx="9" ry="7.5" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: "arrow",
    label: "Arrow",
    keyHint: "A",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path d="M5 19L19 5M19 5H9M19 5v10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "line",
    label: "Line",
    keyHint: "L",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path d="M5 19L19 5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "text",
    label: "Text",
    keyHint: "T",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path d="M4 7V5h16v2M12 5v14M9 19h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "sticky",
    label: "Sticky Note",
    keyHint: "N",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path d="M5 3h14a2 2 0 0 1 2 2v10l-6 6H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
        <path d="M15 21v-6h6" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "frame",
    label: "Frame",
    keyHint: "F",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path d="M7 3v18M17 3v18M3 7h18M3 17h18" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "laser",
    label: "Laser Pointer",
    keyHint: "K",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="3" fill="#ff2d20" />
        <path d="M12 2v4M12 18v4M2 12h4M18 12h4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M19.1 4.9l-2.8 2.8M7.7 16.3l-2.8 2.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    ),
  },
];

export default function ExcalidrawToolBar({
  activeTool,
  isDark,
  snapToGrid,
  showMinimap,
  onSelectTool,
  onToggleGrid,
  onToggleMinimap,
  onToggleZen,
  onOpenCommandPalette,
}: ExcalidrawToolBarProps) {
  const barClass = isDark
    ? "bg-[#151518]/92 border-white/10 text-white"
    : "bg-white/92 border-black/[0.08] text-[#1a1a1a]";
  const btnIdle = isDark
    ? "hover:bg-white/10 text-white/80"
    : "hover:bg-black/[0.05] text-[#444]";

  return (
    <div
      className={`pointer-events-auto flex items-center gap-0.5 p-1 rounded-full border backdrop-blur-xl shadow-lg max-w-[94vw] overflow-x-auto no-scrollbar ${barClass}`}
      style={{ scrollbarWidth: "none" }}
    >
      {TOOLS.map((t) => {
        const active = activeTool === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onSelectTool(t.id)}
            title={`${t.label} (${t.keyHint})`}
            className={`relative h-8 w-8 sm:w-auto sm:px-2 rounded-full flex items-center justify-center gap-1 text-[11.5px] font-medium shrink-0 transition-colors cursor-pointer ${
              active
                ? isDark
                  ? "text-[#141416]"
                  : "text-white"
                : btnIdle
            }`}
          >
            {active && (
              <motion.span
                layoutId="excalidraw-tool-pill"
                transition={{ type: "spring", stiffness: 520, damping: 36 }}
                className={`absolute inset-0 rounded-full z-0 ${
                  t.id === "laser"
                    ? "bg-[#ff2d20]"
                    : isDark
                    ? "bg-white"
                    : "bg-[#1a1a1a]"
                }`}
              />
            )}
            <span className="relative z-10 flex items-center justify-center">
              {t.icon}
            </span>
          </button>
        );
      })}

      <div className={`w-px h-4 mx-1 shrink-0 ${isDark ? "bg-white/15" : "bg-black/10"}`} />

      {/* Snap to Grid */}
      <button
        type="button"
        onClick={onToggleGrid}
        title="Snap to Grid (G)"
        className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
          snapToGrid ? "bg-[#ff5100] text-white" : btnIdle
        }`}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
          <path d="M3 9h18M3 15h18M9 3v18M15 3v18" stroke="currentColor" strokeWidth="1.9" />
        </svg>
      </button>

      {/* Minimap Toggle */}
      <button
        type="button"
        onClick={onToggleMinimap}
        title="Toggle Minimap"
        className={`hidden sm:flex h-8 w-8 rounded-full items-center justify-center shrink-0 transition-colors cursor-pointer ${
          showMinimap ? "bg-[#ff5100] text-white" : btnIdle
        }`}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="4" width="18" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
          <rect x="12" y="10" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </button>

      {/* Zen Mode */}
      <button
        type="button"
        onClick={onToggleZen}
        title="Zen Mode (Alt+Z)"
        className={`hidden md:flex h-8 w-8 rounded-full items-center justify-center shrink-0 transition-colors cursor-pointer ${btnIdle}`}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
          <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      </button>

      {/* Command Palette (Cmd+K / ?) */}
      <button
        type="button"
        onClick={onOpenCommandPalette}
        title="Command Palette & Shortcuts (Cmd/Ctrl+K)"
        className={`h-8 px-2 rounded-full flex items-center justify-center text-[11px] font-mono font-semibold shrink-0 transition-colors cursor-pointer ${btnIdle}`}
      >
        ⌘K
      </button>
    </div>
  );
}
