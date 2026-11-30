import * as pdfjsLib from "pdfjs-dist";
import type { CanvasItem } from "@/types/minecraft";
import { uid } from "@/services/minecraftStore";

// Bundle worker locally with Vite so Vercel deploys work with zero external CDN dependencies
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

export interface PdfImportProgress {
  currentPage: number;
  totalPages: number;
  fileName: string;
}

/**
 * Renders every page of a PDF file into crisp high-DPI canvas images
 * and lays them out neatly in a grid on the infinite canvas.
 */
export async function importPdfToCanvasItems(
  file: File,
  originX: number,
  originY: number,
  startingZIndex: number,
  onProgress?: (progress: PdfImportProgress) => void
): Promise<CanvasItem[]> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const totalPages = pdf.numPages;
  const maxPages = Math.min(totalPages, 50); // Safety cap for huge PDFs
  const items: CanvasItem[] = [];

  const GAP = 48;
  const COLS = Math.min(4, maxPages);
  const RENDER_SCALE = 1.65;
  const TARGET_MAX_WIDTH = 760;

  let cursorX = originX;
  let cursorY = originY;
  let rowMaxHeight = 0;

  for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
    onProgress?.({
      currentPage: pageNum,
      totalPages: maxPages,
      fileName: file.name,
    });

    const page = await pdf.getPage(pageNum);
    const baseViewport = page.getViewport({ scale: 1 });
    const renderViewport = page.getViewport({ scale: RENDER_SCALE });

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;

    canvas.width = Math.floor(renderViewport.width);
    canvas.height = Math.floor(renderViewport.height);

    // Crisp white paper background behind transparent PDF regions
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport: renderViewport,
      canvas,
    }).promise;

    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);

    // Compute clean world display dimensions preserving aspect ratio
    const aspect = baseViewport.height / Math.max(1, baseViewport.width);
    const displayW = Math.min(TARGET_MAX_WIDTH, Math.max(520, Math.round(baseViewport.width * 1.15)));
    const displayH = Math.round(displayW * aspect);

    const colIndex = (pageNum - 1) % COLS;
    if (colIndex === 0 && pageNum > 1) {
      cursorX = originX;
      cursorY += rowMaxHeight + GAP;
      rowMaxHeight = 0;
    }

    items.push({
      id: uid("pdf"),
      type: "pdf-page",
      title: `${file.name.replace(/\.pdf$/i, "")} · p.${pageNum}`,
      x: Math.round(cursorX),
      y: Math.round(cursorY),
      width: displayW,
      height: displayH,
      zIndex: startingZIndex + pageNum,
      src: dataUrl,
      pdfName: file.name,
      pageNumber: pageNum,
      totalPages: maxPages,
    });

    cursorX += displayW + GAP;
    rowMaxHeight = Math.max(rowMaxHeight, displayH);

    // Release page memory promptly
    page.cleanup();
  }

  return items;
}

/**
 * Reads an image File (from device picker, drag & drop, clipboard, or phone camera)
 * and compresses ultra-huge camera captures smoothly so IndexedDB stays snappy.
 */
export async function readImageFileForCanvas(
  file: File
): Promise<{ src: string; width: number; height: number; name: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to decode image"));
      el.src = objectUrl;
    });

    const MAX_DIM = 2200;
    let outW = img.naturalWidth || 800;
    let outH = img.naturalHeight || 600;

    if (outW > MAX_DIM || outH > MAX_DIM) {
      const ratio = Math.min(MAX_DIM / outW, MAX_DIM / outH);
      outW = Math.round(outW * ratio);
      outH = Math.round(outH * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D unavailable");
    ctx.drawImage(img, 0, 0, outW, outH);

    const isPng = file.type === "image/png" || file.type === "image/webp";
    const src = isPng
      ? canvas.toDataURL("image/png")
      : canvas.toDataURL("image/jpeg", 0.9);

    // Scale initial placement width on canvas nicely
    const placeMax = 680;
    const placeScale = Math.min(1, placeMax / Math.max(outW, outH));
    return {
      src,
      width: Math.max(220, Math.round(outW * placeScale)),
      height: Math.max(180, Math.round(outH * placeScale)),
      name: file.name || "Imported Image",
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
