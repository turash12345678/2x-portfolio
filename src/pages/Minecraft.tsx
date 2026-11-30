import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DrawSurface,
  Toolbar,
  ToolIcon,
  useDrawing,
  PENS,
  PEN_BY_ID,
  toSvg,
  type PenId,
  type Stroke,
  type Tool,
  type ToolId,
  type ToolState,
} from "drawesome";
import "drawesome/styles.css";
import { motion, AnimatePresence } from "framer-motion";
import {
  PAGE_PRESETS,
  WORLD_CENTER_X,
  WORLD_CENTER_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type CanvasItem,
  type CanvasViewport,
  type MinecraftBoard,
  type MinecraftWorkspace,
  type PagePattern,
} from "@/types/minecraft";
import {
  createDefaultWorkspace,
  createStarterBoard,
  loadWorkspace,
  saveWorkspace,
  uid,
} from "@/services/minecraftStore";
import {
  importPdfToCanvasItems,
  readImageFileForCanvas,
  type PdfImportProgress,
} from "@/services/pdfImporter";
import FolderSidebar from "@/components/Minecraft/FolderSidebar";
import CameraCaptureModal from "@/components/Minecraft/CameraCaptureModal";

interface MinecraftProps {
  onBack: () => void;
}

type InteractionMode = "draw" | "select" | "pan";

const MOBILE_PEN_IDS: PenId[] = ["pencil", "pen", "marker", "highlighter", "brush"];
const HIGHLIGHTER_DEFAULT = "#ffe047";
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 3.5;

function clampZoom(z: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
}

function getPageBackgroundStyle(pattern: PagePattern | undefined, color: string): React.CSSProperties {
  if (pattern === "dotted") {
    return {
      backgroundColor: color,
      backgroundImage: "radial-gradient(rgba(0, 0, 0, 0.16) 1.25px, transparent 1.25px)",
      backgroundSize: "22px 22px",
    };
  }
  if (pattern === "lined") {
    return {
      backgroundColor: color,
      backgroundImage:
        "linear-gradient(to bottom, transparent 31px, rgba(59, 130, 246, 0.16) 32px)",
      backgroundSize: "100% 32px",
    };
  }
  if (pattern === "grid") {
    return {
      backgroundColor: color,
      backgroundImage:
        "linear-gradient(to right, rgba(0, 0, 0, 0.065) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 0, 0, 0.065) 1px, transparent 1px)",
      backgroundSize: "24px 24px",
    };
  }
  return { backgroundColor: color };
}

export default function Minecraft({ onBack }: MinecraftProps) {
  const [workspace, setWorkspace] = useState<MinecraftWorkspace>(() => createDefaultWorkspace());
  const [hydrated, setHydrated] = useState(false);

  // Responsive check for Drawesome placement (bottom desktop / left narrow phone)
  const [isNarrow, setIsNarrow] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 680 : false
  );

  // Canvas camera viewport
  const [viewport, setViewport] = useState<CanvasViewport>(() => {
    const w = typeof window !== "undefined" ? window.innerWidth : 1280;
    const h = typeof window !== "undefined" ? window.innerHeight : 800;
    const zoom = w < 680 ? 0.45 : 0.72;
    return {
      x: w / 2 - WORLD_CENTER_X * zoom,
      y: h / 2 - WORLD_CENTER_Y * zoom,
      zoom,
    };
  });

  // UI panels & menus
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1100 : false
  );
  const [interactionMode, setInteractionMode] = useState<InteractionMode>("draw");
  const [spacePressed, setSpacePressed] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [showPageMenu, setShowPageMenu] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<PdfImportProgress | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  // Drawesome tool state (auto ink mode: highlighter remembers yellow, others share ink)
  const [sharedInk, setSharedInk] = useState("#1a1a1a");
  const [highlighterInk, setHighlighterInk] = useState(HIGHLIGHTER_DEFAULT);
  const [toolState, setToolState] = useState<ToolState>({
    active: "pen",
    color: "#1a1a1a",
    size: PEN_BY_ID.pen.defaultSize,
    opacity: PEN_BY_ID.pen.defaultOpacity,
    eraserSize: 22,
  });

  // Refs
  const viewportContainerRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const phoneCameraInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const lastLoadedBoardIdRef = useRef<string | null>(null);
  const isSyncingBoardRef = useRef(false);

  // Panning / dragging / pinching refs
  const panDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const itemDragRef = useRef<{
    itemId: string;
    mode: "move" | "resize";
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    preserveRatio: boolean;
  } | null>(null);

  const touchPointsRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStateRef = useRef<{
    dist: number;
    midX: number;
    midY: number;
    origViewport: CanvasViewport;
  } | null>(null);
  const [isPinching, setIsPinching] = useState(false);

  // Drawesome drawing controller
  const drawing = useDrawing([]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Load workspace from IndexedDB on mount
  useEffect(() => {
    let active = true;
    loadWorkspace().then((loaded) => {
      if (!active) return;
      setWorkspace(loaded);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Window resize listener for narrow screen Drawesome layout
  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 680);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const activeBoard: MinecraftBoard = useMemo(() => {
    return (
      workspace.boards.find((b) => b.id === workspace.activeBoardId) ||
      workspace.boards[0]
    );
  }, [workspace.boards, workspace.activeBoardId]);

  const isDark = workspace.theme === "dark";

  // Helper to center viewport on content or world center
  const centerViewportOnItems = useCallback((items: CanvasItem[]) => {
    const container = viewportContainerRef.current;
    const vw = container?.clientWidth || window.innerWidth;
    const vh = container?.clientHeight || window.innerHeight;

    if (items.length === 0) {
      const zoom = vw < 680 ? 0.55 : 0.8;
      setViewport({
        x: vw / 2 - WORLD_CENTER_X * zoom,
        y: vh / 2 - WORLD_CENTER_Y * zoom,
        zoom,
      });
      return;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const item of items) {
      minX = Math.min(minX, item.x);
      minY = Math.min(minY, item.y);
      maxX = Math.max(maxX, item.x + item.width);
      maxY = Math.max(maxY, item.y + item.height);
    }

    const contentW = Math.max(200, maxX - minX);
    const contentH = Math.max(200, maxY - minY);
    const padX = vw < 680 ? 56 : 160;
    const padY = vw < 680 ? 150 : 190;
    const fitZoom = clampZoom(
      Math.min((vw - padX) / contentW, (vh - padY) / contentH, 1.05)
    );
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    setViewport({
      x: vw / 2 - cx * fitZoom,
      y: vh / 2 - cy * fitZoom,
      zoom: fitZoom,
    });
  }, []);

  // Sync Drawesome strokes & camera when active board changes
  useEffect(() => {
    if (!hydrated || !activeBoard) return;
    if (lastLoadedBoardIdRef.current === activeBoard.id) return;

    isSyncingBoardRef.current = true;
    lastLoadedBoardIdRef.current = activeBoard.id;
    drawing.reset(activeBoard.strokes || []);
    setSelectedItemId(null);

    if (activeBoard.viewport && (activeBoard.viewport.x !== 0 || activeBoard.viewport.y !== 0)) {
      setViewport(activeBoard.viewport);
    } else {
      centerViewportOnItems(activeBoard.items);
    }

    // Release sync lock on next tick
    window.setTimeout(() => {
      isSyncingBoardRef.current = false;
    }, 30);
  }, [hydrated, activeBoard, drawing, centerViewportOnItems]);

  // Persist strokes into active board whenever drawing.strokes updates
  useEffect(() => {
    if (!hydrated || isSyncingBoardRef.current) return;
    const strokes = drawing.strokes;
    setWorkspace((prev) => {
      const idx = prev.boards.findIndex((b) => b.id === prev.activeBoardId);
      if (idx === -1) return prev;
      if (prev.boards[idx].strokes === strokes) return prev;
      const nextBoards = [...prev.boards];
      nextBoards[idx] = {
        ...nextBoards[idx],
        strokes,
        updatedAt: Date.now(),
      };
      return { ...prev, boards: nextBoards };
    });
  }, [drawing.strokes, hydrated]);

  // Debounced auto-save to IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveWorkspace(workspace);
    }, 350);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [workspace, hydrated]);

  // Keep ink color appropriate when toggling dark/light theme if default black/white
  useEffect(() => {
    setSharedInk((prev) => {
      if (isDark && prev.toLowerCase() === "#1a1a1a") return "#f5f5f5";
      if (!isDark && prev.toLowerCase() === "#f5f5f5") return "#1a1a1a";
      return prev;
    });
    setToolState((prev) => {
      if (prev.active === "highlighter") return prev;
      if (isDark && prev.color.toLowerCase() === "#1a1a1a") {
        return { ...prev, color: "#f5f5f5" };
      }
      if (!isDark && prev.color.toLowerCase() === "#f5f5f5") {
        return { ...prev, color: "#1a1a1a" };
      }
      return prev;
    });
  }, [isDark]);

  // Mutate active board helper
  const updateActiveBoard = useCallback(
    (updater: (board: MinecraftBoard) => MinecraftBoard) => {
      setWorkspace((prev) => {
        const idx = prev.boards.findIndex((b) => b.id === prev.activeBoardId);
        if (idx === -1) return prev;
        const nextBoards = [...prev.boards];
        nextBoards[idx] = {
          ...updater(nextBoards[idx]),
          updatedAt: Date.now(),
        };
        return { ...prev, boards: nextBoards };
      });
    },
    []
  );

  // Save camera viewport changes lazily into active board
  useEffect(() => {
    if (!hydrated || isSyncingBoardRef.current) return;
    const t = window.setTimeout(() => {
      setWorkspace((prev) => {
        const idx = prev.boards.findIndex((b) => b.id === prev.activeBoardId);
        if (idx === -1) return prev;
        const cur = prev.boards[idx].viewport;
        if (
          Math.abs(cur.x - viewport.x) < 1 &&
          Math.abs(cur.y - viewport.y) < 1 &&
          Math.abs(cur.zoom - viewport.zoom) < 0.005
        ) {
          return prev;
        }
        const nextBoards = [...prev.boards];
        nextBoards[idx] = { ...nextBoards[idx], viewport };
        return { ...prev, boards: nextBoards };
      });
    }, 500);
    return () => window.clearTimeout(t);
  }, [viewport, hydrated]);

  // Compute current center of viewport in world coordinates
  const getViewportWorldCenter = useCallback(() => {
    const el = viewportContainerRef.current;
    const vw = el?.clientWidth || window.innerWidth;
    const vh = el?.clientHeight || window.innerHeight;
    return {
      x: (vw / 2 - viewport.x) / viewport.zoom,
      y: (vh / 2 - viewport.y) / viewport.zoom,
    };
  }, [viewport]);

  // Smart non-overlapping placement for new pages/images
  const findNextPlacement = useCallback(
    (width: number, height: number, existing: CanvasItem[]) => {
      const center = getViewportWorldCenter();
      if (existing.length === 0) {
        return {
          x: Math.round(center.x - width / 2),
          y: Math.round(center.y - height / 2),
        };
      }
      // Place neatly to the right of the rightmost item if near viewport, or offset from center
      const last = existing[existing.length - 1];
      const candidateX = Math.round(last.x + last.width + 48);
      const candidateY = Math.round(last.y);
      if (candidateX + width < WORLD_WIDTH - 200) {
        return { x: candidateX, y: candidateY };
      }
      return {
        x: Math.round(Math.max(120, Math.min(WORLD_WIDTH - width - 120, center.x - width / 2 + 24))),
        y: Math.round(Math.max(120, Math.min(WORLD_HEIGHT - height - 120, center.y - height / 2 + 24))),
      };
    },
    [getViewportWorldCenter]
  );

  // Add a blank/dotted/lined/grid page
  const handleAddPage = useCallback(
    (presetId: string) => {
      const preset = PAGE_PRESETS.find((p) => p.id === presetId) || PAGE_PRESETS[0];
      const maxZ = activeBoard.items.reduce((m, it) => Math.max(m, it.zIndex), 0);
      const pageCount = activeBoard.items.filter((it) => it.type === "page").length;
      const pos = findNextPlacement(preset.width, preset.height, activeBoard.items);

      const newPage: CanvasItem = {
        id: uid("page"),
        type: "page",
        title: `Page ${pageCount + 1} · ${preset.label}`,
        x: pos.x,
        y: pos.y,
        width: preset.width,
        height: preset.height,
        zIndex: maxZ + 1,
        pagePattern: preset.pattern,
        pageColor: preset.color,
      };

      updateActiveBoard((b) => ({ ...b, items: [...b.items, newPage] }));
      setShowPageMenu(false);

      // Smoothly pan camera to show newly added page
      const el = viewportContainerRef.current;
      const vw = el?.clientWidth || window.innerWidth;
      const vh = el?.clientHeight || window.innerHeight;
      setViewport((v) => ({
        ...v,
        x: vw / 2 - (newPage.x + newPage.width / 2) * v.zoom,
        y: vh / 2 - (newPage.y + newPage.height / 2) * v.zoom,
      }));
      showToast(`Added ${preset.label}`);
    },
    [activeBoard.items, findNextPlacement, updateActiveBoard, showToast]
  );

  // Add image(s) from device, drop, paste, or camera
  const handleInsertImageData = useCallback(
    (data: { src: string; width: number; height: number; name: string }) => {
      const maxZ = activeBoard.items.reduce((m, it) => Math.max(m, it.zIndex), 0);
      const center = getViewportWorldCenter();
      const x = Math.round(
        Math.max(80, Math.min(WORLD_WIDTH - data.width - 80, center.x - data.width / 2))
      );
      const y = Math.round(
        Math.max(80, Math.min(WORLD_HEIGHT - data.height - 80, center.y - data.height / 2))
      );

      const newItem: CanvasItem = {
        id: uid("img"),
        type: "image",
        title: data.name,
        x,
        y,
        width: data.width,
        height: data.height,
        zIndex: maxZ + 1,
        src: data.src,
      };

      updateActiveBoard((b) => ({ ...b, items: [...b.items, newItem] }));
      setSelectedItemId(newItem.id);
      showToast(`Added "${data.name}"`);
    },
    [activeBoard.items, getViewportWorldCenter, updateActiveBoard, showToast]
  );

  const handleImageFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
      if (list.length === 0) return;

      const center = getViewportWorldCenter();
      const maxZ = activeBoard.items.reduce((m, it) => Math.max(m, it.zIndex), 0);
      const newItems: CanvasItem[] = [];

      let offsetX = 0;
      for (let i = 0; i < list.length; i++) {
        try {
          const processed = await readImageFileForCanvas(list[i]);
          newItems.push({
            id: uid("img"),
            type: "image",
            title: processed.name,
            x: Math.round(
              Math.max(
                80,
                Math.min(
                  WORLD_WIDTH - processed.width - 80,
                  center.x - processed.width / 2 + offsetX
                )
              )
            ),
            y: Math.round(
              Math.max(
                80,
                Math.min(WORLD_HEIGHT - processed.height - 80, center.y - processed.height / 2)
              )
            ),
            width: processed.width,
            height: processed.height,
            zIndex: maxZ + 1 + i,
            src: processed.src,
          });
          offsetX += processed.width + 36;
        } catch (err) {
          console.error("Image import error:", err);
        }
      }

      if (newItems.length > 0) {
        updateActiveBoard((b) => ({ ...b, items: [...b.items, ...newItems] }));
        setSelectedItemId(newItems[0].id);
        showToast(
          newItems.length === 1
            ? `Imported "${newItems[0].title}"`
            : `Imported ${newItems.length} images`
        );
      }
    },
    [activeBoard.items, getViewportWorldCenter, updateActiveBoard, showToast]
  );

  // Import PDF file
  const handlePdfFile = useCallback(
    async (file: File) => {
      if (!file) return;
      try {
        const center = getViewportWorldCenter();
        const maxZ = activeBoard.items.reduce((m, it) => Math.max(m, it.zIndex), 0);
        const startX = Math.max(120, Math.round(center.x - 360));
        const startY = Math.max(120, Math.round(center.y - 460));

        const pdfItems = await importPdfToCanvasItems(
          file,
          startX,
          startY,
          maxZ,
          (progress) => setPdfProgress(progress)
        );
        setPdfProgress(null);

        if (pdfItems.length > 0) {
          updateActiveBoard((b) => ({ ...b, items: [...b.items, ...pdfItems] }));
          centerViewportOnItems(pdfItems);
          showToast(`Imported ${pdfItems.length} PDF page${pdfItems.length > 1 ? "s" : ""}`);
        }
      } catch (err) {
        console.error("PDF import error:", err);
        setPdfProgress(null);
        showToast("Could not import PDF. Please check the file and try again.");
      }
    },
    [activeBoard.items, getViewportWorldCenter, updateActiveBoard, centerViewportOnItems, showToast]
  );

  // Paste images directly from clipboard
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) imageFiles.push(f);
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        handleImageFiles(imageFiles);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleImageFiles]);

  // Keyboard shortcuts (Space to pan, V select, D draw, H pan, Delete selected item, Cmd/Ctrl+Z undo/redo, 1-7/E/[/] for Drawesome)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        setSpacePressed(true);
        return;
      }

      // Undo / Redo
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) drawing.redo();
        else drawing.undo();
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === "v") {
        setInteractionMode("select");
        return;
      }
      if (key === "h") {
        setInteractionMode("pan");
        return;
      }
      if (key === "d") {
        setInteractionMode("draw");
        return;
      }
      if ((key === "backspace" || key === "delete") && selectedItemId && interactionMode === "select") {
        e.preventDefault();
        updateActiveBoard((b) => ({
          ...b,
          items: b.items.filter((it) => it.id !== selectedItemId),
        }));
        setSelectedItemId(null);
        return;
      }

      // Drawesome shortcuts when in draw mode
      if (interactionMode === "draw") {
        if (key === "e") {
          setToolState((t) => ({ ...t, active: "eraser" }));
          return;
        }
        const matchedPen = PENS.find((p) => p.key.toLowerCase() === key);
        if (matchedPen) {
          setToolState((t) => ({
            ...t,
            active: matchedPen.id,
            color: matchedPen.id === "highlighter" ? highlighterInk : sharedInk,
            size: matchedPen.defaultSize,
            opacity: matchedPen.defaultOpacity,
          }));
          return;
        }
        if (e.key === "[") {
          setToolState((t) =>
            t.active === "eraser"
              ? { ...t, eraserSize: Math.max(4, t.eraserSize - 3) }
              : { ...t, size: Math.max(1, t.size - 2) }
          );
          return;
        }
        if (e.key === "]") {
          setToolState((t) =>
            t.active === "eraser"
              ? { ...t, eraserSize: Math.min(80, t.eraserSize + 3) }
              : { ...t, size: Math.min(64, t.size + 2) }
          );
          return;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setSpacePressed(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [
    drawing,
    interactionMode,
    selectedItemId,
    updateActiveBoard,
    highlighterInk,
    sharedInk,
  ]);

  // Native non-passive wheel listener for silky zoom & pan
  useEffect(() => {
    const el = viewportContainerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;

      if (e.ctrlKey || e.metaKey) {
        // Trackpad pinch or Ctrl+Wheel -> smooth zoom toward cursor
        setViewport((v) => {
          const factor = Math.exp(-e.deltaY * 0.008);
          const nextZoom = clampZoom(v.zoom * factor);
          const worldX = (cursorX - v.x) / v.zoom;
          const worldY = (cursorY - v.y) / v.zoom;
          return {
            zoom: nextZoom,
            x: cursorX - worldX * nextZoom,
            y: cursorY - worldY * nextZoom,
          };
        });
      } else {
        // Two-finger scroll / wheel pan
        setViewport((v) => ({
          ...v,
          x: v.x - (e.shiftKey ? e.deltaY : e.deltaX),
          y: v.y - (e.shiftKey ? 0 : e.deltaY),
        }));
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Zoom buttons helper (zoom toward viewport center)
  const zoomBy = useCallback((multiplier: number) => {
    const el = viewportContainerRef.current;
    const vw = el?.clientWidth || window.innerWidth;
    const vh = el?.clientHeight || window.innerHeight;
    setViewport((v) => {
      const nextZoom = clampZoom(v.zoom * multiplier);
      const worldX = (vw / 2 - v.x) / v.zoom;
      const worldY = (vh / 2 - v.y) / v.zoom;
      return {
        zoom: nextZoom,
        x: vw / 2 - worldX * nextZoom,
        y: vh / 2 - worldY * nextZoom,
      };
    });
  }, []);

  // Canvas viewport pointer handlers (panning & two-finger touch pinch)
  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Close popovers if clicking on canvas
    if (showPageMenu) setShowPageMenu(false);
    if (showExportMenu) setShowExportMenu(false);

    // Track touch pointers for pinch-to-zoom
    if (e.pointerType === "touch") {
      touchPointsRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touchPointsRef.current.size === 2) {
        const pts = Array.from(touchPointsRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        pinchStateRef.current = {
          dist: Math.max(1, dist),
          midX,
          midY,
          origViewport: { ...viewport },
        };
        setIsPinching(true);
        return;
      }
    }

    const shouldPan =
      e.button === 1 || spacePressed || interactionMode === "pan";

    if (shouldPan) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      panDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: viewport.x,
        origY: viewport.y,
      };
      return;
    }

    if (interactionMode === "select" && e.target === e.currentTarget) {
      setSelectedItemId(null);
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" && touchPointsRef.current.has(e.pointerId)) {
      touchPointsRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touchPointsRef.current.size === 2 && pinchStateRef.current) {
        const pts = Array.from(touchPointsRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const start = pinchStateRef.current;
        const rect = viewportContainerRef.current?.getBoundingClientRect();
        const offsetLeft = rect?.left || 0;
        const offsetTop = rect?.top || 0;

        const nextZoom = clampZoom(start.origViewport.zoom * (dist / start.dist));
        const worldMidX = (start.midX - offsetLeft - start.origViewport.x) / start.origViewport.zoom;
        const worldMidY = (start.midY - offsetTop - start.origViewport.y) / start.origViewport.zoom;

        setViewport({
          zoom: nextZoom,
          x: midX - offsetLeft - worldMidX * nextZoom,
          y: midY - offsetTop - worldMidY * nextZoom,
        });
        return;
      }
    }

    if (panDragRef.current && panDragRef.current.pointerId === e.pointerId) {
      const dx = e.clientX - panDragRef.current.startX;
      const dy = e.clientY - panDragRef.current.startY;
      setViewport((v) => ({
        ...v,
        x: panDragRef.current!.origX + dx,
        y: panDragRef.current!.origY + dy,
      }));
      return;
    }

    if (itemDragRef.current && itemDragRef.current.pointerId === e.pointerId) {
      const drag = itemDragRef.current;
      const dx = (e.clientX - drag.startClientX) / viewport.zoom;
      const dy = (e.clientY - drag.startClientY) / viewport.zoom;

      updateActiveBoard((board) => ({
        ...board,
        items: board.items.map((it) => {
          if (it.id !== drag.itemId) return it;
          if (drag.mode === "move") {
            return {
              ...it,
              x: Math.round(drag.origX + dx),
              y: Math.round(drag.origY + dy),
            };
          }
          // Resize
          const nextW = Math.max(160, Math.round(drag.origW + dx));
          const nextH = drag.preserveRatio
            ? Math.max(120, Math.round((nextW * drag.origH) / Math.max(1, drag.origW)))
            : Math.max(120, Math.round(drag.origH + dy));
          return { ...it, width: nextW, height: nextH };
        }),
      }));
    }
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") {
      touchPointsRef.current.delete(e.pointerId);
      if (touchPointsRef.current.size < 2) {
        pinchStateRef.current = null;
        setIsPinching(false);
      }
    }
    if (panDragRef.current?.pointerId === e.pointerId) {
      panDragRef.current = null;
    }
    if (itemDragRef.current?.pointerId === e.pointerId) {
      itemDragRef.current = null;
    }
  };

  // Start moving or resizing a canvas item
  const startItemDrag = (
    e: React.PointerEvent,
    item: CanvasItem,
    mode: "move" | "resize"
  ) => {
    if (interactionMode !== "select" || spacePressed || item.locked) return;
    e.stopPropagation();
    setSelectedItemId(item.id);
    viewportContainerRef.current?.setPointerCapture(e.pointerId);
    itemDragRef.current = {
      itemId: item.id,
      mode,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: item.x,
      origY: item.y,
      origW: item.width,
      origH: item.height,
      preserveRatio: item.type === "image" || item.type === "pdf-page",
    };
  };

  // Drag & drop images or PDFs directly onto the infinite canvas
  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFiles(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    const pdfs = files.filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    const images = files.filter((f) => f.type.startsWith("image/"));

    if (images.length > 0) {
      await handleImageFiles(images);
    }
    for (const pdf of pdfs) {
      await handlePdfFile(pdf);
    }
  };

  // Drawesome toolbar handlers
  const inkFor = useCallback(
    (id: PenId) => (id === "highlighter" ? highlighterInk : sharedInk),
    [highlighterInk, sharedInk]
  );

  const handleSelectTool = useCallback(
    (id: ToolId) => {
      setInteractionMode("draw");
      setToolState((prev) => {
        if (id === "eraser") {
          return { ...prev, active: "eraser" };
        }
        const pen = PEN_BY_ID[id];
        return {
          ...prev,
          active: id,
          color: id === "highlighter" ? highlighterInk : sharedInk,
          size: pen.defaultSize,
          opacity: pen.defaultOpacity,
        };
      });
    },
    [highlighterInk, sharedInk]
  );

  const handleToolChange = useCallback(
    (patch: Partial<ToolState>) => {
      setToolState((prev) => {
        const next = { ...prev, ...patch };
        if (patch.color !== undefined) {
          if (next.active === "highlighter") {
            setHighlighterInk(patch.color);
          } else {
            setSharedInk(patch.color);
          }
        }
        return next;
      });
    },
    []
  );

  const surfaceTool: Tool = useMemo(() => {
    if (toolState.active === "eraser") {
      return { kind: "eraser", size: toolState.eraserSize };
    }
    return {
      kind: "pen",
      pen: toolState.active,
      color: toolState.color,
      size: toolState.size,
      opacity: toolState.opacity,
    };
  }, [toolState]);

  const activePens = useMemo(() => {
    if (!isNarrow) return PENS;
    return PENS.filter((p) => MOBILE_PEN_IDS.includes(p.id));
  }, [isNarrow]);

  // Export Drawesome strokes SVG
  const handleExportSvg = () => {
    const svg = toSvg(drawing.strokes, WORLD_WIDTH, WORLD_HEIGHT, null);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeBoard.title.replace(/[^a-z0-9-_]+/gi, "_")}_strokes.svg`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
    showToast("Exported Drawesome SVG");
  };

  // Export Full Composite Board PNG (background + pages + images + PDF pages + Drawesome strokes)
  const handleExportFullPng = async () => {
    setShowExportMenu(false);
    showToast("Rendering board PNG...");
    try {
      // Compute tight bounding box across items and strokes
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      for (const item of activeBoard.items) {
        minX = Math.min(minX, item.x);
        minY = Math.min(minY, item.y);
        maxX = Math.max(maxX, item.x + item.width);
        maxY = Math.max(maxY, item.y + item.height);
      }

      for (const s of drawing.strokes) {
        const pts = (s as Stroke & { pts?: Array<[number, number, number]> }).pts;
        if (Array.isArray(pts)) {
          for (const p of pts) {
            minX = Math.min(minX, p[0]);
            minY = Math.min(minY, p[1]);
            maxX = Math.max(maxX, p[0]);
            maxY = Math.max(maxY, p[1]);
          }
        }
      }

      if (!Number.isFinite(minX)) {
        minX = WORLD_CENTER_X - 500;
        minY = WORLD_CENTER_Y - 400;
        maxX = WORLD_CENTER_X + 500;
        maxY = WORLD_CENTER_Y + 400;
      }

      const pad = 64;
      minX = Math.max(0, Math.floor(minX - pad));
      minY = Math.max(0, Math.floor(minY - pad));
      maxX = Math.min(WORLD_WIDTH, Math.ceil(maxX + pad));
      maxY = Math.min(WORLD_HEIGHT, Math.ceil(maxY + pad));

      const cropW = Math.max(400, maxX - minX);
      const cropH = Math.max(300, maxY - minY);
      const scale = Math.min(2, 3200 / Math.max(cropW, cropH));

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(cropW * scale);
      canvas.height = Math.round(cropH * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.scale(scale, scale);
      ctx.fillStyle = isDark ? "#0e0e11" : "#f7f7f8";
      ctx.fillRect(0, 0, cropW, cropH);

      // Draw subtle dotted background
      ctx.fillStyle = isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.14)";
      const dotGap = 24;
      for (let gx = (dotGap - (minX % dotGap)) % dotGap; gx < cropW; gx += dotGap) {
        for (let gy = (dotGap - (minY % dotGap)) % dotGap; gy < cropH; gy += dotGap) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw items sorted by zIndex
      const sorted = [...activeBoard.items].sort((a, b) => a.zIndex - b.zIndex);
      for (const item of sorted) {
        const ix = item.x - minX;
        const iy = item.y - minY;
        if (item.type === "page") {
          ctx.save();
          ctx.shadowColor = "rgba(0,0,0,0.12)";
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 6;
          ctx.fillStyle = item.pageColor || "#ffffff";
          ctx.fillRect(ix, iy, item.width, item.height);
          ctx.restore();
        } else if (item.src) {
          await new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              ctx.drawImage(img, ix, iy, item.width, item.height);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = item.src!;
          });
        }
      }

      // Overlay Drawesome SVG strokes cleanly cropped to the same region
      if (drawing.strokes.length > 0) {
        const rawSvg = toSvg(drawing.strokes, WORLD_WIDTH, WORLD_HEIGHT, null);
        // Rewrite viewBox to crop region so strokes align pixel-perfectly
        const croppedSvg = rawSvg.replace(
          /viewBox="[^"]*"/,
          `viewBox="${minX} ${minY} ${cropW} ${cropH}"`
        );
        const svgBlob = new Blob([croppedSvg], { type: "image/svg+xml;charset=utf-8" });
        const svgUrl = URL.createObjectURL(svgBlob);
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            ctx.drawImage(img, 0, 0, cropW, cropH);
            URL.revokeObjectURL(svgUrl);
            resolve();
          };
          img.onerror = () => {
            URL.revokeObjectURL(svgUrl);
            resolve();
          };
          img.src = svgUrl;
        });
      }

      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${activeBoard.title.replace(/[^a-z0-9-_]+/gi, "_")}.png`;
        a.click();
        URL.revokeObjectURL(url);
        showToast("Board PNG downloaded");
      }, "image/png");
    } catch (err) {
      console.error("Export error:", err);
      showToast("Failed to export PNG");
    }
  };

  // Folder & Board CRUD handlers
  const handleCreateFolder = (name: string, color: string) => {
    const newFolder = { id: uid("folder"), name, color, createdAt: Date.now() };
    setWorkspace((prev) => ({
      ...prev,
      folders: [...prev.folders, newFolder],
      activeFolderId: newFolder.id,
    }));
    showToast(`Created folder "${name}"`);
  };

  const handleRenameFolder = (folderId: string, name: string) => {
    setWorkspace((prev) => ({
      ...prev,
      folders: prev.folders.map((f) => (f.id === folderId ? { ...f, name } : f)),
    }));
  };

  const handleDeleteFolder = (folderId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      folders: prev.folders.filter((f) => f.id !== folderId),
      boards: prev.boards.map((b) => (b.folderId === folderId ? { ...b, folderId: null } : b)),
      activeFolderId: prev.activeFolderId === folderId ? null : prev.activeFolderId,
    }));
    showToast("Folder deleted (canvases moved to All Canvases)");
  };

  const handleCreateBoard = (folderId: string | null) => {
    const count = workspace.boards.length + 1;
    const newBoard = createStarterBoard(`Canvas ${count}`, folderId, true);
    setWorkspace((prev) => ({
      ...prev,
      boards: [newBoard, ...prev.boards],
      activeBoardId: newBoard.id,
    }));
    showToast(`Created "${newBoard.title}"`);
  };

  const handleRenameBoard = (boardId: string, title: string) => {
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) =>
        b.id === boardId ? { ...b, title, updatedAt: Date.now() } : b
      ),
    }));
  };

  const handleMoveBoard = (boardId: string, folderId: string | null) => {
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) =>
        b.id === boardId ? { ...b, folderId, updatedAt: Date.now() } : b
      ),
    }));
    showToast("Moved canvas");
  };

  const handleDuplicateBoard = (boardId: string) => {
    const src = workspace.boards.find((b) => b.id === boardId);
    if (!src) return;
    const now = Date.now();
    const copy: MinecraftBoard = {
      ...src,
      id: uid("board"),
      title: `${src.title} (Copy)`,
      items: src.items.map((it) => ({ ...it, id: uid(it.type) })),
      strokes: [...src.strokes],
      createdAt: now,
      updatedAt: now,
    };
    setWorkspace((prev) => ({
      ...prev,
      boards: [copy, ...prev.boards],
      activeBoardId: copy.id,
    }));
    showToast(`Duplicated "${src.title}"`);
  };

  const handleDeleteBoard = (boardId: string) => {
    if (workspace.boards.length <= 1) return;
    setWorkspace((prev) => {
      const remaining = prev.boards.filter((b) => b.id !== boardId);
      const nextActive =
        prev.activeBoardId === boardId ? remaining[0].id : prev.activeBoardId;
      return {
        ...prev,
        boards: remaining,
        activeBoardId: nextActive,
      };
    });
    showToast("Canvas deleted");
  };

  // Item actions
  const handleDeleteItem = (itemId: string) => {
    updateActiveBoard((b) => ({
      ...b,
      items: b.items.filter((it) => it.id !== itemId),
    }));
    if (selectedItemId === itemId) setSelectedItemId(null);
  };

  const handleDuplicateItem = (item: CanvasItem) => {
    const maxZ = activeBoard.items.reduce((m, it) => Math.max(m, it.zIndex), 0);
    const copy: CanvasItem = {
      ...item,
      id: uid(item.type),
      title: `${item.title} copy`,
      x: item.x + 36,
      y: item.y + 36,
      zIndex: maxZ + 1,
      locked: false,
    };
    updateActiveBoard((b) => ({ ...b, items: [...b.items, copy] }));
    setSelectedItemId(copy.id);
  };

  const handleToggleLockItem = (itemId: string) => {
    updateActiveBoard((b) => ({
      ...b,
      items: b.items.map((it) =>
        it.id === itemId ? { ...it, locked: !it.locked } : it
      ),
    }));
  };

  const handleBringToFront = (itemId: string) => {
    const maxZ = activeBoard.items.reduce((m, it) => Math.max(m, it.zIndex), 0);
    updateActiveBoard((b) => ({
      ...b,
      items: b.items.map((it) => (it.id === itemId ? { ...it, zIndex: maxZ + 1 } : it)),
    }));
  };

  // Infinite dotted canvas background style synced with pan & zoom
  const dotSpacing = Math.max(10, 24 * viewport.zoom);
  const dotRadius = Math.max(0.85, Math.min(2, 1.25 * viewport.zoom));
  const dotColor = isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.16)";
  const canvasBgColor = isDark ? "#0e0e11" : "#f6f6f8";

  const drawActive = interactionMode === "draw" && !spacePressed && !isPinching;
  const cursorClass =
    spacePressed || interactionMode === "pan"
      ? "cursor-grab active:cursor-grabbing"
      : interactionMode === "select"
      ? "cursor-default"
      : "cursor-crosshair";

  const topBarClass = isDark
    ? "bg-[#151518]/90 border-white/10 text-white"
    : "bg-white/90 border-black/[0.08] text-[#1a1a1a]";
  const pillBtnClass = isDark
    ? "hover:bg-white/10 text-white/85"
    : "hover:bg-black/[0.05] text-[#333]";

  return (
    <div
      className={`sd fixed inset-0 w-screen h-[100dvh] overflow-hidden select-none ${
        isDark ? "text-white" : "text-[#1a1a1a]"
      }`}
      data-theme={workspace.theme}
      data-depth="regular"
      data-placement={isNarrow ? "left" : "bottom"}
      style={{ fontFamily: "Inter, sans-serif", backgroundColor: canvasBgColor }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDraggingFiles) setIsDraggingFiles(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingFiles(false);
      }}
      onDrop={handleDrop}
    >
      {/* Hidden native file inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleImageFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={phoneCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleImageFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handlePdfFile(f);
          e.target.value = "";
        }}
      />

      {/* TOP FLOATING HEADER BAR */}
      <header className="fixed top-3 left-3 right-3 z-50 flex items-center justify-between gap-2 pointer-events-none">
        {/* Left Cluster: Back + Folders + Board Name */}
        <div
          className={`pointer-events-auto flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 rounded-full border backdrop-blur-xl shadow-lg max-w-[52vw] sm:max-w-none ${topBarClass}`}
        >
          <button
            type="button"
            onClick={onBack}
            title="Back to Portfolio"
            className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer shrink-0 ${pillBtnClass}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontFamily: "'Inclusive Sans', sans-serif" }} className="text-[15px] font-bold tracking-tight">
              2x<span className="text-[#ff5100]">.</span>
            </span>
          </button>

          <div className={`w-px h-4 ${isDark ? "bg-white/15" : "bg-black/10"}`} />

          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title="Folders & Canvases"
            className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[12.5px] font-medium transition-colors cursor-pointer shrink-0 ${
              sidebarOpen
                ? "bg-[#ff5100] text-white"
                : pillBtnClass
            }`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" stroke="currentColor" strokeWidth="1.9" />
            </svg>
            <span className="hidden sm:inline">Folders</span>
          </button>

          <div className="hidden md:flex items-center gap-1.5 px-2 min-w-0">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-[#ff5100]">
              Minecraft
            </span>
            <span className="opacity-30">/</span>
            <input
              type="text"
              value={activeBoard.title}
              onChange={(e) => handleRenameBoard(activeBoard.id, e.target.value)}
              aria-label="Canvas title"
              className="bg-transparent text-[13px] font-semibold outline-none w-[125px] lg:w-[165px] truncate focus:underline"
            />
          </div>
        </div>

        {/* Center Cluster: Mode Switcher (Draw / Select / Pan) */}
        <div
          className={`pointer-events-auto hidden sm:flex items-center gap-0.5 p-1 rounded-full border backdrop-blur-xl shadow-lg ${topBarClass}`}
        >
          {(
            [
              {
                id: "draw" as const,
                label: "Draw",
                hint: "D",
                icon: (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <path d="M12 19l7-7 3 3-7 7-3-3z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ),
              },
              {
                id: "select" as const,
                label: "Arrange",
                hint: "V",
                icon: (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <path d="M4 4l7.07 17 2.51-7.39L21 11.07z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                  </svg>
                ),
              },
              {
                id: "pan" as const,
                label: "Pan",
                hint: "H",
                icon: (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <path d="M18 11V6a2 2 0 0 0-4 0v4M14 10V4a2 2 0 0 0-4 0v6M10 10V6a2 2 0 0 0-4 0v8l-1.5-1.5a2 2 0 0 0-2.8 2.8l5.6 5.6A6 6 0 0 0 11.5 22H14a6 6 0 0 0 6-6v-5a2 2 0 0 0-2-2z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ),
              },
            ]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setInteractionMode(m.id)}
              title={`${m.label} (${m.hint})`}
              className={`h-8 px-3 rounded-full flex items-center gap-1.5 text-[12.5px] font-medium transition-all cursor-pointer ${
                interactionMode === m.id
                  ? isDark
                    ? "bg-white text-[#141416] shadow-sm"
                    : "bg-[#1a1a1a] text-white shadow-sm"
                  : pillBtnClass
              }`}
            >
              {m.icon}
              <span>{m.label}</span>
            </button>
          ))}
        </div>

        {/* Right Cluster: +Page, Camera, Image, PDF, Theme, Export */}
        <div
          className={`pointer-events-auto flex items-center gap-0.5 sm:gap-1 px-1.5 py-1.5 rounded-full border backdrop-blur-xl shadow-lg ${topBarClass}`}
        >
          {/* + Page Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowPageMenu((v) => !v);
                setShowExportMenu(false);
              }}
              className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[12px] sm:text-[12.5px] font-medium transition-colors cursor-pointer ${
                showPageMenu ? "bg-[#ff5100] text-white" : pillBtnClass
              }`}
              title="Add Page to Canvas"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="1.9" />
                <path d="M14 2v6h6M12 18v-6M9 15h6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
              <span className="hidden lg:inline">Page</span>
            </button>

            <AnimatePresence>
              {showPageMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.14 }}
                  className={`absolute right-0 top-[calc(100%+10px)] w-[228px] rounded-2xl border p-1.5 shadow-2xl backdrop-blur-xl z-50 ${
                    isDark
                      ? "bg-[#1a1a1e]/95 border-white/10 text-white"
                      : "bg-white/95 border-black/10 text-[#1a1a1a]"
                  }`}
                >
                  <p className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider opacity-50">
                    Insert Page
                  </p>
                  {PAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleAddPage(preset.id)}
                      className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between text-left transition-colors cursor-pointer ${
                        isDark ? "hover:bg-white/10" : "hover:bg-black/[0.04]"
                      }`}
                    >
                      <span className="text-[12.5px] font-medium">{preset.label}</span>
                      <span className="text-[11px] opacity-50">{preset.sublabel}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Camera Capture (Live modal on desktop + direct phone camera option) */}
          <button
            type="button"
            onClick={() => {
              // On touch-first narrow phones, user can either open live modal or native capture
              setShowCameraModal(true);
            }}
            title="Capture photo with Phone / Camera"
            className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[12px] sm:text-[12.5px] font-medium transition-colors cursor-pointer ${pillBtnClass}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" stroke="currentColor" strokeWidth="1.9" />
              <circle cx="12" cy="13" r="4" stroke="currentColor" strokeWidth="1.9" />
            </svg>
            <span className="hidden lg:inline">Camera</span>
          </button>

          {/* Import Image from Device */}
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            title="Import Image from Device"
            className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[12px] sm:text-[12.5px] font-medium transition-colors cursor-pointer ${pillBtnClass}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.9" />
              <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
              <path d="M21 15l-5-5L5 21" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="hidden lg:inline">Image</span>
          </button>

          {/* Import PDF */}
          <button
            type="button"
            onClick={() => pdfInputRef.current?.click()}
            title="Import PDF Pages"
            className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[12px] sm:text-[12.5px] font-medium transition-colors cursor-pointer ${pillBtnClass}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="1.9" />
              <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.9" />
              <path d="M8 15h8M8 11h3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
            <span className="hidden md:inline">PDF</span>
          </button>

          <div className={`w-px h-4 ${isDark ? "bg-white/15" : "bg-black/10"}`} />

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={() =>
              setWorkspace((prev) => ({
                ...prev,
                theme: prev.theme === "dark" ? "light" : "dark",
              }))
            }
            title={isDark ? "Switch to Light Canvas" : "Switch to Dark Canvas"}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${pillBtnClass}`}
          >
            {isDark ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.9" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>

          {/* Export Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowExportMenu((v) => !v);
                setShowPageMenu(false);
              }}
              title="Export Canvas"
              className="h-8 px-2.5 sm:px-3 rounded-full bg-[#1a1a1a] hover:bg-[#333] text-white text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="hidden sm:inline">Export</span>
            </button>

            <AnimatePresence>
              {showExportMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.14 }}
                  className={`absolute right-0 top-[calc(100%+10px)] w-[210px] rounded-2xl border p-1.5 shadow-2xl backdrop-blur-xl z-50 ${
                    isDark
                      ? "bg-[#1a1a1e]/95 border-white/10 text-white"
                      : "bg-white/95 border-black/10 text-[#1a1a1a]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={handleExportFullPng}
                    className={`w-full px-3 py-2 rounded-xl text-left text-[12.5px] font-medium transition-colors cursor-pointer ${
                      isDark ? "hover:bg-white/10" : "hover:bg-black/[0.04]"
                    }`}
                  >
                    Export Full Board (PNG)
                    <span className="block text-[10.5px] opacity-55">
                      Pages, images, PDFs & strokes
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportSvg}
                    className={`w-full px-3 py-2 rounded-xl text-left text-[12.5px] font-medium transition-colors cursor-pointer ${
                      isDark ? "hover:bg-white/10" : "hover:bg-black/[0.04]"
                    }`}
                  >
                    Export Strokes (SVG)
                    <span className="block text-[10.5px] opacity-55">
                      Vector output via Drawesome
                    </span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Mobile Compact Mode Switcher Pill */}
      <div className="sm:hidden fixed top-[60px] left-1/2 -translate-x-1/2 z-40">
        <div
          className={`flex items-center gap-0.5 p-1 rounded-full border backdrop-blur-xl shadow-md ${topBarClass}`}
        >
          {(["draw", "select", "pan"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setInteractionMode(m)}
              className={`px-3 py-1 rounded-full text-[11.5px] font-medium capitalize transition-colors cursor-pointer ${
                interactionMode === m
                  ? isDark
                    ? "bg-white text-[#141416]"
                    : "bg-[#1a1a1a] text-white"
                  : pillBtnClass
              }`}
            >
              {m === "select" ? "Arrange" : m}
            </button>
          ))}
          <button
            type="button"
            onClick={() => phoneCameraInputRef.current?.click()}
            className="px-2.5 py-1 rounded-full text-[11.5px] font-medium text-[#ff5100] cursor-pointer"
          >
            Snap
          </button>
        </div>
      </div>

      {/* FOLDER & BOARD SIDEBAR */}
      <FolderSidebar
        isOpen={sidebarOpen}
        isDark={isDark}
        folders={workspace.folders}
        boards={workspace.boards}
        activeFolderId={workspace.activeFolderId}
        activeBoardId={activeBoard.id}
        onClose={() => setSidebarOpen(false)}
        onSelectFolder={(folderId) =>
          setWorkspace((prev) => ({ ...prev, activeFolderId: folderId }))
        }
        onCreateFolder={handleCreateFolder}
        onRenameFolder={handleRenameFolder}
        onDeleteFolder={handleDeleteFolder}
        onSelectBoard={(boardId) =>
          setWorkspace((prev) => ({ ...prev, activeBoardId: boardId }))
        }
        onCreateBoard={handleCreateBoard}
        onRenameBoard={handleRenameBoard}
        onMoveBoard={handleMoveBoard}
        onDuplicateBoard={handleDuplicateBoard}
        onDeleteBoard={handleDeleteBoard}
      />

      {/* INFINITE DOTTED CANVAS VIEWPORT */}
      <div
        ref={viewportContainerRef}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerUp}
        onPointerCancel={handleViewportPointerUp}
        className={`relative w-full h-full overflow-hidden touch-none ${cursorClass}`}
        style={{
          backgroundColor: canvasBgColor,
          backgroundImage: `radial-gradient(${dotColor} ${dotRadius}px, transparent ${dotRadius}px)`,
          backgroundSize: `${dotSpacing}px ${dotSpacing}px`,
          backgroundPosition: `${viewport.x}px ${viewport.y}px`,
        }}
      >
        {/* TRANSFORMED WORLD STAGE */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: WORLD_WIDTH,
            height: WORLD_HEIGHT,
            transform: `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.zoom})`,
            transformOrigin: "0 0",
            willChange: "transform",
          }}
        >
          {/* CANVAS ITEMS LAYER (Pages, Images, Camera Captures, PDF Pages) */}
          {activeBoard.items.map((item) => {
            const isSelected = selectedItemId === item.id && interactionMode === "select";

            return (
              <div
                key={item.id}
                onPointerDown={(e) => startItemDrag(e, item, "move")}
                style={{
                  position: "absolute",
                  left: item.x,
                  top: item.y,
                  width: item.width,
                  height: item.height,
                  zIndex: item.zIndex,
                  pointerEvents: interactionMode === "select" && !spacePressed ? "auto" : "none",
                }}
                className={`group rounded-[10px] transition-shadow ${
                  item.type === "page"
                    ? "shadow-[0_10px_36px_rgba(0,0,0,0.09)] border border-black/[0.08]"
                    : "shadow-[0_8px_28px_rgba(0,0,0,0.12)] border border-black/[0.08] bg-white"
                } ${
                  isSelected
                    ? "ring-2 ring-[#ff5100] ring-offset-2 ring-offset-transparent"
                    : interactionMode === "select"
                    ? "hover:ring-2 hover:ring-[#ff5100]/45 cursor-move"
                    : ""
                }`}
              >
                {/* Item Header Label above page/PDF */}
                <div
                  className={`absolute -top-7 left-0 flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap ${
                    isDark ? "text-white/55" : "text-black/45"
                  }`}
                >
                  <span>{item.title}</span>
                  {item.locked && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/10">Locked</span>
                  )}
                </div>

                {/* Page or Image / PDF Content */}
                {item.type === "page" ? (
                  <div
                    className="w-full h-full rounded-[9px] overflow-hidden"
                    style={getPageBackgroundStyle(item.pagePattern, item.pageColor || "#ffffff")}
                  />
                ) : (
                  <img
                    src={item.src}
                    alt={item.title}
                    draggable={false}
                    className="w-full h-full object-contain rounded-[9px] bg-white select-none pointer-events-none"
                  />
                )}

                {/* Selection Mini Action Bar + Resize Handle */}
                {isSelected && (
                  <>
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      style={{
                        transform: `scale(${Math.min(1.6, Math.max(0.7, 1 / viewport.zoom))})`,
                        transformOrigin: "bottom center",
                      }}
                      className="absolute -top-12 right-0 flex items-center gap-1 px-1.5 py-1 rounded-full bg-[#141416] text-white shadow-xl border border-white/10 z-50"
                    >
                      <button
                        type="button"
                        onClick={() => handleBringToFront(item.id)}
                        title="Bring to Front"
                        className="px-2 py-1 rounded-full text-[11px] hover:bg-white/15 cursor-pointer"
                      >
                        Front
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateItem(item)}
                        title="Duplicate"
                        className="px-2 py-1 rounded-full text-[11px] hover:bg-white/15 cursor-pointer"
                      >
                        Copy
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleLockItem(item.id)}
                        title={item.locked ? "Unlock" : "Lock"}
                        className="px-2 py-1 rounded-full text-[11px] hover:bg-white/15 cursor-pointer"
                      >
                        {item.locked ? "Unlock" : "Lock"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item.id)}
                        title="Delete"
                        className="px-2 py-1 rounded-full text-[11px] text-red-400 hover:bg-red-500/20 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>

                    {!item.locked && (
                      <div
                        onPointerDown={(e) => startItemDrag(e, item, "resize")}
                        title="Drag to resize"
                        style={{
                          transform: `scale(${Math.min(1.8, Math.max(0.75, 1 / viewport.zoom))})`,
                        }}
                        className="absolute -right-2.5 -bottom-2.5 w-5 h-5 rounded-full bg-[#ff5100] border-2 border-white shadow-md cursor-nwse-resize"
                      />
                    )}
                  </>
                )}
              </div>
            );
          })}

          {/* DRAWESOME VECTOR DRAWING SURFACE (aligned 1:1 with infinite world coordinates) */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 9999,
              pointerEvents: drawActive ? "auto" : "none",
            }}
          >
            <DrawSurface
              drawing={drawing}
              board={{ w: WORLD_WIDTH, h: WORLD_HEIGHT }}
              background="transparent"
              tool={surfaceTool}
              disabled={!drawActive}
              showBrushCursor={drawActive && !isNarrow}
              style={{
                width: "100%",
                height: "100%",
                position: "absolute",
                inset: 0,
              }}
            />
          </div>
        </div>
      </div>

      {/* DRAWESOME STUDIO TOOLBAR (Fixed to screen edge — never scales or pans away) */}
      <div
        className={`fixed z-50 pointer-events-auto ${
          isNarrow
            ? "left-3 top-1/2 -translate-y-1/2"
            : "bottom-5 left-1/2 -translate-x-1/2"
        }`}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <Toolbar
          placement={isNarrow ? "left" : "bottom"}
          collapsed={toolbarCollapsed}
          onCollapse={() => setToolbarCollapsed(true)}
          onExpand={() => setToolbarCollapsed(false)}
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
          tooltips={!isNarrow}
          pens={activePens}
          eraser={true}
          look="studio"
          gauge={true}
          theme={workspace.theme}
          shortcuts={interactionMode === "draw"}
          controls={
            isNarrow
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
          onSelect={handleSelectTool}
          onChange={handleToolChange}
          canUndo={drawing.canUndo}
          canRedo={drawing.canRedo}
          onUndo={drawing.undo}
          onRedo={drawing.redo}
          onClear={drawing.clear}
          hasStrokes={drawing.strokes.length > 0}
        />
      </div>

      {/* BOTTOM-RIGHT ZOOM & VIEWPORT HUD */}
      <div
        className={`fixed bottom-5 right-3 sm:right-4 z-40 flex items-center gap-0.5 px-1.5 py-1 rounded-full border backdrop-blur-xl shadow-lg ${topBarClass}`}
      >
        <button
          type="button"
          onClick={() => zoomBy(0.84)}
          title="Zoom Out"
          className={`w-7 h-7 rounded-full flex items-center justify-center text-[15px] font-medium cursor-pointer ${pillBtnClass}`}
        >
          −
        </button>
        <button
          type="button"
          onClick={() => centerViewportOnItems(activeBoard.items)}
          title="Fit Content to Screen"
          className={`px-2 h-7 rounded-full text-[11.5px] font-semibold tabular-nums cursor-pointer ${pillBtnClass}`}
        >
          {Math.round(viewport.zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1.18)}
          title="Zoom In"
          className={`w-7 h-7 rounded-full flex items-center justify-center text-[15px] font-medium cursor-pointer ${pillBtnClass}`}
        >
          +
        </button>
      </div>

      {/* DRAG & DROP OVERLAY */}
      <AnimatePresence>
        {isDraggingFiles && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-[#ff5100]/12 backdrop-blur-xs border-2 border-dashed border-[#ff5100] m-3 rounded-[28px] flex items-center justify-center pointer-events-none"
          >
            <div className="px-6 py-4 rounded-2xl bg-[#141416] text-white shadow-2xl text-center">
              <p className="text-[15px] font-semibold">Drop Images or PDFs onto Canvas</p>
              <p className="text-[12px] text-white/65 mt-0.5">
                PDF pages will automatically unpack side-by-side for drawing
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PDF IMPORT PROGRESS PILL */}
      <AnimatePresence>
        {pdfProgress && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-[72px] left-1/2 -translate-x-1/2 z-[115] px-4 py-2.5 rounded-full bg-[#141416] text-white shadow-2xl border border-white/10 flex items-center gap-3 text-[12.5px] font-medium"
          >
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[#ff5100] border-t-transparent animate-spin" />
            <span>
              Importing {pdfProgress.fileName} · Page {pdfProgress.currentPage} /{" "}
              {pdfProgress.totalPages}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* STATUS TOAST */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            className="fixed top-[72px] left-1/2 -translate-x-1/2 z-[110] px-4 py-2 rounded-full bg-[#1a1a1a] text-white text-[12.5px] font-medium shadow-xl border border-white/10 pointer-events-none whitespace-nowrap"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* CAMERA CAPTURE MODAL */}
      <CameraCaptureModal
        isOpen={showCameraModal}
        onClose={() => setShowCameraModal(false)}
        onCapture={handleInsertImageData}
      />
    </div>
  );
}
