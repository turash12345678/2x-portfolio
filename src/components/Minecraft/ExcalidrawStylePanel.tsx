import { motion, AnimatePresence } from "framer-motion";
import {
  EXCALIDRAW_FILL_COLORS,
  EXCALIDRAW_STROKE_COLORS,
  STICKY_NOTE_COLORS,
  type CanvasShape,
  type ShapeFillStyle,
  type ShapeFontFamily,
  type ShapeRoughness,
  type ShapeStrokeStyle,
  type ShapeStyleConfig,
  type ShapeTextAlign,
} from "@/types/minecraft";

interface ExcalidrawStylePanelProps {
  visible: boolean;
  isDark: boolean;
  selectedShape: CanvasShape | null;
  styleConfig: ShapeStyleConfig;
  onChangeStyle: (patch: Partial<ShapeStyleConfig>) => void;
  onUpdateShape: (patch: Partial<CanvasShape>) => void;
  onLayerAction: (action: "front" | "forward" | "backward" | "back") => void;
  onDuplicate: () => void;
  onToggleLock: () => void;
  onDelete: () => void;
}

export default function ExcalidrawStylePanel({
  visible,
  isDark,
  selectedShape,
  styleConfig,
  onChangeStyle,
  onUpdateShape,
  onLayerAction,
  onDuplicate,
  onToggleLock,
  onDelete,
}: ExcalidrawStylePanelProps) {
  const activeStroke = selectedShape ? selectedShape.strokeColor : styleConfig.strokeColor;
  const activeFill = selectedShape ? selectedShape.fillColor : styleConfig.fillColor;
  const activeFillStyle = selectedShape ? selectedShape.fillStyle : styleConfig.fillStyle;
  const activeStrokeW = selectedShape ? selectedShape.strokeWidth : styleConfig.strokeWidth;
  const activeStrokeStyle = selectedShape ? selectedShape.strokeStyle : styleConfig.strokeStyle;
  const activeRoughness = selectedShape ? selectedShape.roughness : styleConfig.roughness;
  const activeRoundness = selectedShape ? selectedShape.roundness : styleConfig.roundness;
  const activeOpacity = selectedShape ? selectedShape.opacity : styleConfig.opacity;
  const activeFont = selectedShape?.fontFamily ?? styleConfig.fontFamily;
  const activeFontSize = selectedShape?.fontSize ?? styleConfig.fontSize;
  const activeAlign = selectedShape?.textAlign ?? styleConfig.textAlign;

  const isSticky = selectedShape?.type === "sticky";
  const isTextLike =
    !selectedShape ||
    selectedShape.type === "text" ||
    selectedShape.type === "sticky" ||
    selectedShape.type === "rectangle" ||
    selectedShape.type === "diamond" ||
    selectedShape.type === "ellipse";

  const apply = (patch: Partial<ShapeStyleConfig & CanvasShape>) => {
    onChangeStyle(patch);
    if (selectedShape) onUpdateShape(patch);
  };

  const panelClass = isDark
    ? "bg-[#151519]/94 border-white/12 text-white"
    : "bg-white/95 border-black/[0.08] text-[#1a1a1a]";
  const btnIdle = isDark
    ? "bg-white/[0.06] hover:bg-white/[0.12] text-white/80"
    : "bg-[#f3f3f6] hover:bg-[#e8e8ee] text-[#333]";
  const btnActive = "bg-[#ff5100] text-white shadow-xs";

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          initial={{ opacity: 0, x: -16, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -16, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
          onPointerDown={(e) => e.stopPropagation()}
          className={`fixed left-3 top-[68px] max-h-[calc(100dvh-146px)] overflow-y-auto z-[58] w-[216px] rounded-[20px] border backdrop-blur-xl shadow-2xl p-3 flex flex-col gap-3 ${panelClass}`}
        >
          {/* Stroke Color */}
          {!isSticky && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider opacity-55">
                  Stroke
                </span>
                <label className="text-[10px] font-medium text-[#ff5100] cursor-pointer hover:underline">
                  Pick
                  <input
                    type="color"
                    value={activeStroke}
                    onChange={(e) => apply({ strokeColor: e.target.value })}
                    className="sr-only"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {EXCALIDRAW_STROKE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => apply({ strokeColor: c })}
                    className={`w-5 h-5 rounded-md border cursor-pointer transition-transform ${
                      activeStroke.toLowerCase() === c.toLowerCase()
                        ? "scale-115 ring-2 ring-[#ff5100] ring-offset-1"
                        : "border-black/15 hover:scale-105"
                    }`}
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Background Fill Color */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider opacity-55">
                {isSticky ? "Note Color" : "Background"}
              </span>
              <label className="text-[10px] font-medium text-[#ff5100] cursor-pointer hover:underline">
                Pick
                <input
                  type="color"
                  value={activeFill === "transparent" ? "#fff3bf" : activeFill}
                  onChange={(e) => apply({ fillColor: e.target.value })}
                  className="sr-only"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(isSticky ? STICKY_NOTE_COLORS : EXCALIDRAW_FILL_COLORS).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => apply({ fillColor: c })}
                  className={`w-5 h-5 rounded-md border cursor-pointer transition-transform ${
                    activeFill.toLowerCase() === c.toLowerCase()
                      ? "scale-115 ring-2 ring-[#ff5100] ring-offset-1"
                      : "border-black/15 hover:scale-105"
                  }`}
                  style={
                    c === "transparent"
                      ? {
                          backgroundImage:
                            "linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)",
                          backgroundSize: "8px 8px",
                          backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0",
                        }
                      : { backgroundColor: c }
                  }
                  title={c}
                />
              ))}
            </div>
          </div>

          {/* Fill Style (Hachure / Cross-hatch / Solid) */}
          {!isSticky && activeFill !== "transparent" && (
            <div>
              <span className="block text-[10.5px] font-semibold uppercase tracking-wider opacity-55 mb-1.5">
                Fill Style
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: "hachure" as ShapeFillStyle, label: "Hatch" },
                    { id: "cross-hatch" as ShapeFillStyle, label: "Cross" },
                    { id: "solid" as ShapeFillStyle, label: "Solid" },
                  ]
                ).map((fs) => (
                  <button
                    key={fs.id}
                    type="button"
                    onClick={() => apply({ fillStyle: fs.id })}
                    className={`py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                      activeFillStyle === fs.id ? btnActive : btnIdle
                    }`}
                  >
                    {fs.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stroke Width & Dash Style */}
          {!isSticky && (
            <>
              <div>
                <span className="block text-[10.5px] font-semibold uppercase tracking-wider opacity-55 mb-1.5">
                  Stroke Width
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { w: 2, label: "Thin" },
                    { w: 4, label: "Bold" },
                    { w: 6, label: "Heavy" },
                  ].map((sw) => (
                    <button
                      key={sw.w}
                      type="button"
                      onClick={() => apply({ strokeWidth: sw.w })}
                      className={`py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                        activeStrokeW === sw.w ? btnActive : btnIdle
                      }`}
                    >
                      {sw.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[10.5px] font-semibold uppercase tracking-wider opacity-55 mb-1.5">
                  Stroke Style
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: "solid" as ShapeStrokeStyle, label: "Solid" },
                      { id: "dashed" as ShapeStrokeStyle, label: "Dash" },
                      { id: "dotted" as ShapeStrokeStyle, label: "Dot" },
                    ]
                  ).map((ss) => (
                    <button
                      key={ss.id}
                      type="button"
                      onClick={() => apply({ strokeStyle: ss.id })}
                      className={`py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                        activeStrokeStyle === ss.id ? btnActive : btnIdle
                      }`}
                    >
                      {ss.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sloppiness / Roughness (Signature Excalidraw feature!) */}
              <div>
                <span className="block text-[10.5px] font-semibold uppercase tracking-wider opacity-55 mb-1.5">
                  Sloppiness
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { r: 0 as ShapeRoughness, label: "Clean" },
                      { r: 1 as ShapeRoughness, label: "Artist" },
                      { r: 2 as ShapeRoughness, label: "Sketch" },
                    ]
                  ).map((item) => (
                    <button
                      key={item.r}
                      type="button"
                      onClick={() => apply({ roughness: item.r })}
                      className={`py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                        activeRoughness === item.r ? btnActive : btnIdle
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Edges */}
              <div>
                <span className="block text-[10.5px] font-semibold uppercase tracking-wider opacity-55 mb-1.5">
                  Edges
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {(["sharp", "round"] as const).map((rd) => (
                    <button
                      key={rd}
                      type="button"
                      onClick={() => apply({ roundness: rd })}
                      className={`py-1 rounded-lg text-[11px] font-medium capitalize cursor-pointer transition-colors ${
                        activeRoundness === rd ? btnActive : btnIdle
                      }`}
                    >
                      {rd}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Typography (Hand-drawn Caveat / Normal Inter / Code JetBrains Mono) */}
          {isTextLike && (
            <div>
              <span className="block text-[10.5px] font-semibold uppercase tracking-wider opacity-55 mb-1.5">
                Font & Size
              </span>
              <div className="grid grid-cols-3 gap-1 mb-1.5">
                {(
                  [
                    { id: "hand" as ShapeFontFamily, label: "Hand" },
                    { id: "sans" as ShapeFontFamily, label: "Sans" },
                    { id: "mono" as ShapeFontFamily, label: "Code" },
                  ]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => apply({ fontFamily: f.id })}
                    className={`py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                      activeFont === f.id ? btnActive : btnIdle
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1 mb-1.5">
                {[
                  { sz: 18, label: "S" },
                  { sz: 24, label: "M" },
                  { sz: 34, label: "L" },
                  { sz: 48, label: "XL" },
                ].map((s) => (
                  <button
                    key={s.sz}
                    type="button"
                    onClick={() => apply({ fontSize: s.sz })}
                    className={`py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                      activeFontSize === s.sz ? btnActive : btnIdle
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(["left", "center", "right"] as ShapeTextAlign[]).map((al) => (
                  <button
                    key={al}
                    type="button"
                    onClick={() => apply({ textAlign: al })}
                    className={`py-1 rounded-lg text-[10.5px] font-medium capitalize cursor-pointer transition-colors ${
                      activeAlign === al ? btnActive : btnIdle
                    }`}
                  >
                    {al}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Opacity */}
          <div>
            <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-wider opacity-55 mb-1">
              <span>Opacity</span>
              <span className="tabular-nums">{Math.round(activeOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={Math.round(activeOpacity * 100)}
              onChange={(e) => apply({ opacity: Number(e.target.value) / 100 })}
              className="w-full accent-[#ff5100]"
            />
          </div>

          {/* Layering & Actions when a shape is selected */}
          {selectedShape && (
            <div className="pt-2 border-t border-current/10 flex flex-col gap-1.5">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider opacity-55">
                Layers & Actions
              </span>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: "back" as const, label: "Back" },
                    { id: "backward" as const, label: "−1" },
                    { id: "forward" as const, label: "+1" },
                    { id: "front" as const, label: "Front" },
                  ]
                ).map((la) => (
                  <button
                    key={la.id}
                    type="button"
                    onClick={() => onLayerAction(la.id)}
                    className={`py-1 rounded-lg text-[10.5px] font-medium cursor-pointer ${btnIdle}`}
                  >
                    {la.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={onDuplicate}
                  className={`py-1.5 rounded-lg text-[11px] font-medium cursor-pointer ${btnIdle}`}
                >
                  Copy
                </button>
                <button
                  type="button"
                  onClick={onToggleLock}
                  className={`py-1.5 rounded-lg text-[11px] font-medium cursor-pointer ${btnIdle}`}
                >
                  {selectedShape.locked ? "Unlock" : "Lock"}
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  className="py-1.5 rounded-lg text-[11px] font-medium bg-red-500/12 text-red-500 hover:bg-red-500/22 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
