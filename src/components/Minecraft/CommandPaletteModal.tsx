import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type CanvasItem,
  type CanvasShape,
  type CanvasViewport,
} from "@/types/minecraft";

export interface CommandItem {
  id: string;
  label: string;
  shortcut?: string;
  category: string;
  onRun: () => void;
}

interface CommandPaletteModalProps {
  isOpen: boolean;
  isDark: boolean;
  commands: CommandItem[];
  onClose: () => void;
}

export function CommandPaletteModal({
  isOpen,
  isDark,
  commands,
  onClose,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState("");

  const filtered = commands.filter(
    (c) =>
      c.label.toLowerCase().includes(query.trim().toLowerCase()) ||
      c.category.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-[120] bg-black/45 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-4"
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className={`w-full max-w-[460px] rounded-[22px] border shadow-2xl overflow-hidden ${
              isDark
                ? "bg-[#16161b] border-white/12 text-white"
                : "bg-white border-black/10 text-[#1a1a1a]"
            }`}
          >
            <div className="px-4 py-3 border-b border-current/10 flex items-center gap-2.5">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="opacity-50">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") onClose();
                  if (e.key === "Enter" && filtered[0]) {
                    filtered[0].onRun();
                    onClose();
                  }
                }}
                placeholder="Search commands & shortcuts..."
                className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-current/40"
              />
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-current/10 opacity-60">ESC</kbd>
            </div>

            <div className="max-h-[52vh] overflow-y-auto p-1.5 flex flex-col gap-0.5">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-[12.5px] opacity-50">No matching commands</p>
              ) : (
                filtered.map((cmd) => (
                  <button
                    key={cmd.id}
                    type="button"
                    onClick={() => {
                      cmd.onRun();
                      onClose();
                    }}
                    className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-left transition-colors cursor-pointer ${
                      isDark ? "hover:bg-white/10" : "hover:bg-black/[0.04]"
                    }`}
                  >
                    <div>
                      <span className="text-[13px] font-medium block">{cmd.label}</span>
                      <span className="text-[10.5px] opacity-45">{cmd.category}</span>
                    </div>
                    {cmd.shortcut && (
                      <kbd
                        className={`text-[10.5px] font-mono px-2 py-0.5 rounded-md ${
                          isDark ? "bg-white/10 text-white/75" : "bg-black/[0.06] text-[#555]"
                        }`}
                      >
                        {cmd.shortcut}
                      </kbd>
                    )}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface CanvasMinimapProps {
  items: CanvasItem[];
  shapes: CanvasShape[];
  viewport: CanvasViewport;
  isDark: boolean;
  onJumpToWorld: (wx: number, wy: number) => void;
}

export function CanvasMinimap({
  items,
  shapes,
  viewport,
  isDark,
  onJumpToWorld,
}: CanvasMinimapProps) {
  const mapW = 148;
  const mapH = 104;
  const scaleX = mapW / WORLD_WIDTH;
  const scaleY = mapH / WORLD_HEIGHT;

  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;

  const viewWorldX = -viewport.x / viewport.zoom;
  const viewWorldY = -viewport.y / viewport.zoom;
  const viewWorldW = vw / viewport.zoom;
  const viewWorldH = vh / viewport.zoom;

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const wx = (e.clientX - rect.left) / scaleX;
    const wy = (e.clientY - rect.top) / scaleY;
    onJumpToWorld(wx, wy);
  };

  return (
    <div
      onClick={handleClick}
      onPointerDown={(e) => e.stopPropagation()}
      title="Minimap — click anywhere to jump"
      style={{ width: mapW, height: mapH }}
      className={`hidden sm:block fixed bottom-[56px] right-4 z-[64] rounded-2xl border backdrop-blur-xl shadow-lg overflow-hidden cursor-pointer ${
        isDark
          ? "bg-[#15151a]/90 border-white/12"
          : "bg-white/90 border-black/[0.08]"
      }`}
    >
      <svg width={mapW} height={mapH} className="block">
        {items.map((it) => (
          <rect
            key={it.id}
            x={it.x * scaleX}
            y={it.y * scaleY}
            width={Math.max(3, it.width * scaleX)}
            height={Math.max(3, it.height * scaleY)}
            fill={it.type === "page" ? "#9ca3af" : "#3b82f6"}
            fillOpacity={0.5}
            rx={1}
          />
        ))}
        {shapes.map((sh) => (
          <rect
            key={sh.id}
            x={sh.x * scaleX}
            y={sh.y * scaleY}
            width={Math.max(2.5, Math.abs(sh.width) * scaleX)}
            height={Math.max(2.5, Math.abs(sh.height) * scaleY)}
            fill={sh.type === "sticky" ? "#facc15" : "#ff5100"}
            fillOpacity={0.75}
            rx={1}
          />
        ))}
        <rect
          x={viewWorldX * scaleX}
          y={viewWorldY * scaleY}
          width={Math.max(8, viewWorldW * scaleX)}
          height={Math.max(6, viewWorldH * scaleY)}
          fill="rgba(255, 81, 0, 0.14)"
          stroke="#ff5100"
          strokeWidth={1.3}
          rx={2}
        />
      </svg>
    </div>
  );
}
