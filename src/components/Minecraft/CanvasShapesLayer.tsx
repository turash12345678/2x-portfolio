import { useEffect, useRef } from "react";
import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type CanvasShape,
  type CanvasViewport,
} from "@/types/minecraft";
import {
  buildHachurePath,
  buildShapeOutlinePaths,
  getFontCss,
  getShapeWorldBounds,
  getStrokeDashArray,
} from "@/services/roughShape";

export interface LaserPoint {
  x: number;
  y: number;
  t: number;
}

interface CanvasShapesLayerProps {
  shapes: CanvasShape[];
  draftShape: CanvasShape | null;
  viewport: CanvasViewport;
  isDark: boolean;
  interactive: boolean;
  selectedShapeIds: string[];
  editingShapeId: string | null;
  laserTrail: LaserPoint[];
  onPointerDownShape: (e: React.PointerEvent, shape: CanvasShape) => void;
  onStartResizeShape: (
    e: React.PointerEvent,
    shape: CanvasShape,
    handle: "nw" | "ne" | "sw" | "se" | "rotate"
  ) => void;
  onDoubleClickShape: (shape: CanvasShape) => void;
  onChangeShapeText: (shapeId: string, text: string) => void;
  onFinishEditingText: () => void;
}

export default function CanvasShapesLayer({
  shapes,
  draftShape,
  viewport,
  isDark,
  interactive,
  selectedShapeIds,
  editingShapeId,
  laserTrail,
  onPointerDownShape,
  onStartResizeShape,
  onDoubleClickShape,
  onChangeShapeText,
  onFinishEditingText,
}: CanvasShapesLayerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (editingShapeId && textareaRef.current) {
      textareaRef.current.focus();
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [editingShapeId]);

  const allShapes = draftShape ? [...shapes, draftShape] : shapes;
  const sorted = [...allShapes].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <>
      {/* 1. VECTOR SHAPES, STICKY NOTES, FRAMES & TEXT */}
      {sorted.map((shape) => {
        const isSelected = selectedShapeIds.includes(shape.id);
        const isEditing = editingShapeId === shape.id;
        const isDraft = draftShape?.id === shape.id;

        if (shape.type === "line" || shape.type === "arrow") {
          const bounds = getShapeWorldBounds(shape);
          const pad = 28;
          const svgX = bounds.minX - pad;
          const svgY = bounds.minY - pad;
          const svgW = bounds.width + pad * 2;
          const svgH = bounds.height + pad * 2;
          const localOriginX = shape.x - svgX;
          const localOriginY = shape.y - svgY;
          const { strokePaths } = buildShapeOutlinePaths(shape);
          const dash = getStrokeDashArray(shape.strokeStyle, shape.strokeWidth);

          return (
            <div
              key={shape.id}
              onPointerDown={(e) => {
                if (interactive && !isDraft) onPointerDownShape(e, shape);
              }}
              style={{
                position: "absolute",
                left: svgX * viewport.zoom + viewport.x,
                top: svgY * viewport.zoom + viewport.y,
                width: svgW * viewport.zoom,
                height: svgH * viewport.zoom,
                zIndex: 260 + Math.min(35, shape.zIndex),
                pointerEvents: interactive && !isDraft ? "auto" : "none",
                opacity: shape.opacity ?? 1,
              }}
              className={interactive ? "cursor-move" : ""}
            >
              <svg
                width="100%"
                height="100%"
                viewBox={`0 0 ${svgW} ${svgH}`}
                style={{ overflow: "visible", shapeRendering: "geometricPrecision" }}
              >
                <g transform={`translate(${localOriginX}, ${localOriginY})`}>
                  {strokePaths.map((d, i) => (
                    <path
                      key={i}
                      d={d}
                      fill="none"
                      stroke={shape.strokeColor}
                      strokeWidth={shape.strokeWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={dash}
                    />
                  ))}
                  {isSelected && (
                    <>
                      <circle cx={0} cy={0} r={6} fill="#ffffff" stroke="#ff5100" strokeWidth={2.2} />
                      <circle
                        cx={shape.x2 ?? shape.width}
                        cy={shape.y2 ?? shape.height}
                        r={6}
                        fill="#ffffff"
                        stroke="#ff5100"
                        strokeWidth={2.2}
                      />
                    </>
                  )}
                </g>
              </svg>
            </div>
          );
        }

        const screenX = shape.x * viewport.zoom + viewport.x;
        const screenY = shape.y * viewport.zoom + viewport.y;
        const screenW = Math.max(12, shape.width * viewport.zoom);
        const screenH = Math.max(12, shape.height * viewport.zoom);
        const { strokePaths, clipPath } =
          shape.type === "sticky" || shape.type === "text"
            ? { strokePaths: [], clipPath: "" }
            : buildShapeOutlinePaths(shape);
        const dash = getStrokeDashArray(shape.strokeStyle, shape.strokeWidth);
        const fontSizePx = Math.max(10, (shape.fontSize || 24) * viewport.zoom);

        return (
          <div
            key={shape.id}
            onPointerDown={(e) => {
              if (interactive && !isDraft && !isEditing) onPointerDownShape(e, shape);
            }}
            onDoubleClick={(e) => {
              if (!isDraft) {
                e.stopPropagation();
                onDoubleClickShape(shape);
              }
            }}
            style={{
              position: "absolute",
              left: screenX,
              top: screenY,
              width: screenW,
              height: screenH,
              transform: shape.rotation ? `rotate(${shape.rotation}deg)` : undefined,
              zIndex:
                shape.type === "frame"
                  ? 180
                  : 260 + Math.min(35, shape.zIndex),
              pointerEvents:
                (interactive || isEditing) && !isDraft ? "auto" : "none",
              opacity: shape.opacity ?? 1,
            }}
            className={`group ${
              interactive && !isEditing ? "cursor-move" : ""
            } ${
              isSelected
                ? "ring-2 ring-[#ff5100] ring-offset-2 ring-offset-transparent rounded-[4px]"
                : ""
            }`}
          >
            {/* Frame Top Title Tag */}
            {shape.type === "frame" && (
              <div
                className={`absolute -top-6 left-0 text-[12px] font-semibold tracking-tight whitespace-nowrap ${
                  isDark ? "text-white/65" : "text-black/55"
                }`}
              >
                {shape.text || "Frame"}
              </div>
            )}

            {/* Sticky Note Visual */}
            {shape.type === "sticky" && (
              <div
                className="w-full h-full rounded-[10px] shadow-[0_12px_28px_rgba(0,0,0,0.14)] border border-black/[0.07]"
                style={{
                  backgroundColor:
                    shape.fillColor && shape.fillColor !== "transparent"
                      ? shape.fillColor
                      : "#fff3a1",
                }}
              />
            )}

            {/* Vector SVG Shape (Rectangle, Diamond, Ellipse, Frame) */}
            {shape.type !== "sticky" && shape.type !== "text" && (
              <svg
                width="100%"
                height="100%"
                viewBox={`0 0 ${Math.max(4, shape.width)} ${Math.max(4, shape.height)}`}
                preserveAspectRatio="none"
                style={{
                  position: "absolute",
                  inset: 0,
                  overflow: "visible",
                  shapeRendering: "geometricPrecision",
                }}
              >
                {clipPath && shape.fillColor && shape.fillColor !== "transparent" && (
                  <>
                    <defs>
                      <clipPath id={`clip_${shape.id}`}>
                        <path d={clipPath} />
                      </clipPath>
                    </defs>
                    {shape.fillStyle === "solid" ? (
                      <path d={clipPath} fill={shape.fillColor} />
                    ) : (
                      <path
                        d={buildHachurePath(
                          shape.width,
                          shape.height,
                          shape.fillStyle === "cross-hatch",
                          11
                        )}
                        clipPath={`url(#clip_${shape.id})`}
                        stroke={shape.fillColor}
                        strokeWidth={Math.max(1.6, shape.strokeWidth * 0.65)}
                        strokeLinecap="round"
                        fill="none"
                      />
                    )}
                  </>
                )}

                {strokePaths.map((d, idx) => (
                  <path
                    key={idx}
                    d={d}
                    fill="none"
                    stroke={
                      shape.type === "frame"
                        ? isDark
                          ? "rgba(255,255,255,0.35)"
                          : "rgba(0,0,0,0.28)"
                        : shape.strokeColor
                    }
                    strokeWidth={shape.type === "frame" ? 2 : shape.strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={shape.type === "frame" ? "8 6" : dash}
                  />
                ))}
              </svg>
            )}

            {/* Inline Text / Sticky / Shape Label Editor or Display */}
            {isEditing ? (
              <textarea
                ref={textareaRef}
                value={shape.text || ""}
                onChange={(e) => onChangeShapeText(shape.id, e.target.value)}
                onBlur={onFinishEditingText}
                onKeyDown={(e) => {
                  if (e.key === "Escape" || ((e.metaKey || e.ctrlKey) && e.key === "Enter")) {
                    e.preventDefault();
                    onFinishEditingText();
                  }
                }}
                onPointerDown={(e) => e.stopPropagation()}
                placeholder={shape.type === "sticky" ? "Write a note..." : "Type here..."}
                style={{
                  fontFamily: getFontCss(shape.fontFamily),
                  fontSize: fontSizePx,
                  color: shape.type === "sticky" ? "#1e1e1e" : shape.strokeColor,
                  textAlign:
                    shape.textAlign ||
                    (shape.type === "text" || shape.type === "sticky" ? "left" : "center"),
                }}
                className="absolute inset-0 w-full h-full bg-transparent resize-none outline-none p-2.5 leading-snug font-semibold z-20"
              />
            ) : (
              shape.type !== "frame" &&
              (shape.text || shape.type === "text" || shape.type === "sticky") && (
                <div
                  style={{
                    fontFamily: getFontCss(shape.fontFamily),
                    fontSize: fontSizePx,
                    color: shape.type === "sticky" ? "#1e1e1e" : shape.strokeColor,
                    textAlign:
                      shape.textAlign ||
                      (shape.type === "text" || shape.type === "sticky" ? "left" : "center"),
                  }}
                  className={`absolute inset-0 p-2.5 leading-snug font-semibold whitespace-pre-wrap break-words overflow-hidden pointer-events-none flex flex-col ${
                    shape.type === "text" || shape.type === "sticky"
                      ? "justify-start"
                      : "justify-center"
                  }`}
                >
                  {shape.text || (
                    <span className="opacity-35 text-[0.75em]">
                      {shape.type === "sticky" ? "Double-click note..." : "Double-click text"}
                    </span>
                  )}
                </div>
              )
            )}

            {/* 4 Corner Resize Handles + Top Rotation Handle */}
            {isSelected && !isEditing && !shape.locked && (
              <>
                {(
                  [
                    { id: "nw" as const, cls: "-left-2 -top-2 cursor-nwse-resize" },
                    { id: "ne" as const, cls: "-right-2 -top-2 cursor-nesw-resize" },
                    { id: "sw" as const, cls: "-left-2 -bottom-2 cursor-nesw-resize" },
                    { id: "se" as const, cls: "-right-2 -bottom-2 cursor-nwse-resize" },
                  ]
                ).map((h) => (
                  <div
                    key={h.id}
                    onPointerDown={(e) => onStartResizeShape(e, shape, h.id)}
                    className={`absolute w-3.5 h-3.5 rounded-full bg-white border-2 border-[#ff5100] shadow-sm z-30 ${h.cls}`}
                  />
                ))}

                {/* Rotation Handle */}
                <div
                  onPointerDown={(e) => onStartResizeShape(e, shape, "rotate")}
                  title="Drag to rotate"
                  className="absolute left-1/2 -translate-x-1/2 -top-8 w-4 h-4 rounded-full bg-white border-2 border-[#ff5100] shadow-sm cursor-grab active:cursor-grabbing z-30"
                />
              </>
            )}
          </div>
        );
      })}

      {/* 2. EXCALIDRAW LASER POINTER FADING TRAIL */}
      {laserTrail.length > 1 && (
        <svg
          viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
          style={{
            position: "absolute",
            left: viewport.x,
            top: viewport.y,
            width: WORLD_WIDTH * viewport.zoom,
            height: WORLD_HEIGHT * viewport.zoom,
            zIndex: 350,
            pointerEvents: "none",
          }}
        >
          {laserTrail.slice(1).map((pt, idx) => {
            const prev = laserTrail[idx];
            const ratio = (idx + 1) / laserTrail.length;
            return (
              <line
                key={`${pt.t}-${idx}`}
                x1={prev.x}
                y1={prev.y}
                x2={pt.x}
                y2={pt.y}
                stroke="#ff2d20"
                strokeWidth={Math.max(2, ratio * 9)}
                strokeOpacity={ratio * 0.9}
                strokeLinecap="round"
              />
            );
          })}
          <circle
            cx={laserTrail[laserTrail.length - 1].x}
            cy={laserTrail[laserTrail.length - 1].y}
            r={8}
            fill="#ff2d20"
            fillOpacity={0.3}
          />
          <circle
            cx={laserTrail[laserTrail.length - 1].x}
            cy={laserTrail[laserTrail.length - 1].y}
            r={4}
            fill="#ff2d20"
          />
        </svg>
      )}
    </>
  );
}
