import type {
  CanvasShape,
  ShapeFontFamily,
  ShapeStrokeStyle,
} from "@/types/minecraft";

/**
 * Deterministic PRNG so hand-drawn sketchy SVG strokes never jitter while moving/zooming.
 */
function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getFontCss(family: ShapeFontFamily | undefined): string {
  if (family === "mono") return "'JetBrains Mono', ui-monospace, monospace";
  if (family === "sans") return "'Inter', system-ui, sans-serif";
  return "'Caveat', 'Comic Sans MS', cursive";
}

export function getStrokeDashArray(
  style: ShapeStrokeStyle,
  strokeWidth: number
): string | undefined {
  if (style === "dashed") return `${strokeWidth * 3.2} ${strokeWidth * 2.2}`;
  if (style === "dotted") return `${strokeWidth * 0.6} ${strokeWidth * 2.4}`;
  return undefined;
}

function jitter(rand: () => number, amount: number): number {
  return (rand() - 0.5) * 2 * amount;
}

function roughSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rand: () => number,
  roughness: number
): string {
  if (roughness === 0) {
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }
  const len = Math.hypot(x2 - x1, y2 - y1);
  const maxOff = Math.min(4.5, (len / 95) * roughness * 1.45 + roughness * 0.75);
  const mx = (x1 + x2) / 2 + jitter(rand, maxOff);
  const my = (y1 + y2) / 2 + jitter(rand, maxOff);
  const sx = x1 + jitter(rand, maxOff * 0.55);
  const sy = y1 + jitter(rand, maxOff * 0.55);
  const ex = x2 + jitter(rand, maxOff * 0.55);
  const ey = y2 + jitter(rand, maxOff * 0.55);
  return `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}

/**
 * Generates deterministic Excalidraw-style hand-drawn outline path(s) in shape-local coordinates (0..width, 0..height).
 */
export function buildShapeOutlinePaths(shape: CanvasShape): {
  strokePaths: string[];
  clipPath: string;
} {
  const w = Math.max(4, shape.width);
  const h = Math.max(4, shape.height);
  const r = shape.roundness === "round" ? Math.min(20, w * 0.16, h * 0.16) : 0;
  const rough = shape.roughness ?? 1;
  const rand = mulberry32(shape.seed || 42);

  if (shape.type === "rectangle" || shape.type === "frame") {
    const cleanRect =
      r > 0
        ? `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - r} Q ${w} ${h} ${w - r} ${h} H ${r} Q 0 ${h} 0 ${h - r} V ${r} Q 0 0 ${r} 0 Z`
        : `M 0 0 H ${w} V ${h} H 0 Z`;

    if (rough === 0 || shape.type === "frame") {
      return { strokePaths: [cleanRect], clipPath: cleanRect };
    }

    const passes = rough === 2 ? 2 : 2;
    const strokePaths: string[] = [];
    for (let p = 0; p < passes; p++) {
      const k = p === 0 ? rough : rough * 0.75;
      const d = [
        roughSegment(r, 0, w - r, 0, rand, k),
        r > 0 ? `Q ${w} 0 ${w} ${r}` : "",
        roughSegment(w, r, w, h - r, rand, k),
        r > 0 ? `Q ${w} ${h} ${w - r} ${h}` : "",
        roughSegment(w - r, h, r, h, rand, k),
        r > 0 ? `Q 0 ${h} 0 ${h - r}` : "",
        roughSegment(0, h - r, 0, r, rand, k),
        r > 0 ? `Q 0 0 ${r} 0` : "",
      ]
        .filter(Boolean)
        .join(" ");
      strokePaths.push(d);
    }
    return { strokePaths, clipPath: cleanRect };
  }

  if (shape.type === "diamond") {
    const cx = w / 2;
    const cy = h / 2;
    const cleanDiamond = `M ${cx} 0 L ${w} ${cy} L ${cx} ${h} L 0 ${cy} Z`;
    if (rough === 0) {
      return { strokePaths: [cleanDiamond], clipPath: cleanDiamond };
    }
    const strokePaths: string[] = [];
    for (let p = 0; p < 2; p++) {
      const k = p === 0 ? rough : rough * 0.75;
      strokePaths.push(
        [
          roughSegment(cx, 0, w, cy, rand, k),
          roughSegment(w, cy, cx, h, rand, k),
          roughSegment(cx, h, 0, cy, rand, k),
          roughSegment(0, cy, cx, 0, rand, k),
        ].join(" ")
      );
    }
    return { strokePaths, clipPath: cleanDiamond };
  }

  if (shape.type === "ellipse") {
    const rx = w / 2;
    const ry = h / 2;
    const cleanEllipse = `M ${rx} 0 A ${rx} ${ry} 0 1 0 ${rx} ${h} A ${rx} ${ry} 0 1 0 ${rx} 0 Z`;
    if (rough === 0) {
      return { strokePaths: [cleanEllipse], clipPath: cleanEllipse };
    }
    const strokePaths: string[] = [];
    const steps = 22;
    for (let p = 0; p < 2; p++) {
      const k = (p === 0 ? rough : rough * 0.8) * 1.6;
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2 + (p === 1 ? 0.14 : 0);
        pts.push([
          rx + (rx + jitter(rand, k)) * Math.cos(theta),
          ry + (ry + jitter(rand, k)) * Math.sin(theta),
        ]);
      }
      let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const cur = pts[i];
        const mx = (prev[0] + cur[0]) / 2;
        const my = (prev[1] + cur[1]) / 2;
        d += ` Q ${prev[0].toFixed(1)} ${prev[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
      }
      strokePaths.push(d);
    }
    return { strokePaths, clipPath: cleanEllipse };
  }

  // Line & Arrow (local coords from (0,0) to (dx, dy))
  const dx = shape.x2 ?? w;
  const dy = shape.y2 ?? h;
  const strokePaths: string[] = [];
  const passes = rough === 0 ? 1 : 2;
  for (let p = 0; p < passes; p++) {
    strokePaths.push(roughSegment(0, 0, dx, dy, rand, p === 0 ? rough : rough * 0.7));
  }

  if (shape.type === "arrow" && shape.arrowEnd !== false) {
    const angle = Math.atan2(dy, dx);
    const headLen = Math.max(14, Math.min(26, Math.hypot(dx, dy) * 0.22));
    const spread = 0.46;
    const ax1 = dx - headLen * Math.cos(angle - spread);
    const ay1 = dy - headLen * Math.sin(angle - spread);
    const ax2 = dx - headLen * Math.cos(angle + spread);
    const ay2 = dy - headLen * Math.sin(angle + spread);
    strokePaths.push(roughSegment(dx, dy, ax1, ay1, rand, rough * 0.6));
    strokePaths.push(roughSegment(dx, dy, ax2, ay2, rand, rough * 0.6));
  }

  return { strokePaths, clipPath: "" };
}

/**
 * Computes tight world bounding box of any CanvasShape (including negative-direction lines/arrows).
 */
export function getShapeWorldBounds(shape: CanvasShape): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
} {
  if (shape.type === "line" || shape.type === "arrow") {
    const x2 = shape.x + (shape.x2 ?? shape.width);
    const y2 = shape.y + (shape.y2 ?? shape.height);
    const minX = Math.min(shape.x, x2);
    const minY = Math.min(shape.y, y2);
    const maxX = Math.max(shape.x, x2);
    const maxY = Math.max(shape.y, y2);
    return {
      minX,
      minY,
      maxX,
      maxY,
      width: Math.max(12, maxX - minX),
      height: Math.max(12, maxY - minY),
    };
  }
  return {
    minX: shape.x,
    minY: shape.y,
    maxX: shape.x + shape.width,
    maxY: shape.y + shape.height,
    width: shape.width,
    height: shape.height,
  };
}

/**
 * Generates deterministic Excalidraw-style diagonal hachure / cross-hatch fill lines inside a bounding box.
 */
export function buildHachurePath(
  w: number,
  h: number,
  crossHatch: boolean,
  gap = 12
): string {
  const parts: string[] = [];
  const diag = w + h;
  for (let d = -h; d < diag; d += gap) {
    parts.push(`M ${d} 0 L ${d - h} ${h}`);
  }
  if (crossHatch) {
    for (let d = -h; d < diag; d += gap) {
      parts.push(`M ${d} 0 L ${d + h} ${h}`);
    }
  }
  return parts.join(" ");
}

/**
 * Draws a CanvasShape onto a 2D canvas context for full-board PNG export.
 */
export function drawShapeToCanvas2D(
  ctx: CanvasRenderingContext2D,
  shape: CanvasShape,
  offsetX: number,
  offsetY: number
) {
  ctx.save();
  ctx.globalAlpha = shape.opacity ?? 1;

  const sx = shape.x - offsetX;
  const sy = shape.y - offsetY;

  if (shape.rotation && shape.type !== "line" && shape.type !== "arrow") {
    ctx.translate(sx + shape.width / 2, sy + shape.height / 2);
    ctx.rotate((shape.rotation * Math.PI) / 180);
    ctx.translate(-shape.width / 2, -shape.height / 2);
  } else {
    ctx.translate(sx, sy);
  }

  if (shape.type === "sticky") {
    ctx.shadowColor = "rgba(0,0,0,0.14)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = shape.fillColor !== "transparent" ? shape.fillColor : "#fff3a1";
    ctx.beginPath();
    ctx.roundRect(0, 0, shape.width, shape.height, 10);
    ctx.fill();
    ctx.shadowColor = "transparent";
  } else if (shape.type === "text") {
    // Text only
  } else {
    const { strokePaths, clipPath } = buildShapeOutlinePaths(shape);
    if (clipPath && shape.fillColor && shape.fillColor !== "transparent") {
      const path2d = new Path2D(clipPath);
      if (shape.fillStyle === "solid") {
        ctx.fillStyle = shape.fillColor;
        ctx.fill(path2d);
      } else {
        ctx.save();
        ctx.clip(path2d);
        ctx.strokeStyle = shape.fillColor;
        ctx.lineWidth = Math.max(1.5, shape.strokeWidth * 0.65);
        ctx.stroke(
          new Path2D(
            buildHachurePath(shape.width, shape.height, shape.fillStyle === "cross-hatch", 11)
          )
        );
        ctx.restore();
      }
    }

    ctx.strokeStyle = shape.strokeColor;
    ctx.lineWidth = shape.strokeWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (shape.strokeStyle === "dashed") {
      ctx.setLineDash([shape.strokeWidth * 3.2, shape.strokeWidth * 2.2]);
    } else if (shape.strokeStyle === "dotted") {
      ctx.setLineDash([shape.strokeWidth * 0.6, shape.strokeWidth * 2.4]);
    }
    for (const d of strokePaths) {
      ctx.stroke(new Path2D(d));
    }
  }

  // Draw inline text / sticky note text / frame label
  if (shape.text && shape.text.trim()) {
    const size = shape.fontSize || 24;
    ctx.font = `600 ${size}px ${getFontCss(shape.fontFamily)}`;
    ctx.fillStyle = shape.type === "sticky" ? "#1e1e1e" : shape.strokeColor;
    ctx.textBaseline = "top";
    const lines = shape.text.split("\n");
    const pad = shape.type === "sticky" ? 16 : 12;
    if (shape.type === "frame") {
      ctx.font = `600 14px Inter, sans-serif`;
      ctx.fillText(shape.text, 4, -22);
    } else {
      lines.forEach((line, idx) => {
        const yPos =
          shape.type === "text" || shape.type === "sticky"
            ? pad + idx * size * 1.3
            : shape.height / 2 - (lines.length * size * 1.25) / 2 + idx * size * 1.25;
        const align = shape.textAlign || (shape.type === "text" || shape.type === "sticky" ? "left" : "center");
        ctx.textAlign = align;
        const xPos =
          align === "center"
            ? shape.width / 2
            : align === "right"
            ? shape.width - pad
            : pad;
        ctx.fillText(line, xPos, yPos, Math.max(40, shape.width - pad * 2));
      });
    }
  }

  ctx.restore();
}
