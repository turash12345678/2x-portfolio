import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DrawSurface,
  useDrawing,
  PENS,
  PEN_BY_ID,
  strokePath,
  dotRadius as strokeDotRadius,
  toSvg,
  type PenId,
  type Point,
  type Stroke,
  type Tool,
  type ToolId,
  type ToolState,
} from "drawesome";
import "drawesome/styles.css";
import { motion, AnimatePresence } from "framer-motion";
import {
  DEFAULT_SHAPE_STYLE,
  PAGE_BG_COLORS,
  PAGE_PATTERNS,
  PAGE_PRESETS,
  STICKY_NOTE_COLORS,
  WORLD_CENTER_X,
  WORLD_CENTER_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type CanvasItem,
  type CanvasShape,
  type CanvasStyle,
  type CanvasViewport,
  type MinecraftBoard,
  type MinecraftWorkspace,
  type PagePattern,
  type ShapeStyleConfig,
  type ShapeType,
} from "@/types/minecraft";
import {
  createDefaultWorkspace,
  createStarterBoard,
  loadWorkspace,
  saveWorkspace,
  uid,
} from "@/services/minecraftStore";
import {
  SYNC_CLIENT_ID,
  ensureBoardAssetsUploaded,
  pullRemoteWorkspace,
  pushLiveStroke,
  pushRemoteUpdate,
  seedRemoteWorkspace,
  type LiveRemoteStroke,
  type LiveStrokeData,
} from "@/services/minecraftSync";
import {
  importPdfToCanvasItems,
  readImageFileForCanvas,
  type PdfImportProgress,
} from "@/services/pdfImporter";
import { drawShapeToCanvas2D, getShapeWorldBounds } from "@/services/roughShape";
import FolderSidebar from "@/components/Minecraft/FolderSidebar";
import CameraCaptureModal from "@/components/Minecraft/CameraCaptureModal";
import DraggableDrawesomeDock from "@/components/Minecraft/DraggableDrawesomeDock";
import ConceptsWheel from "@/components/Minecraft/ConceptsWheel";
import ExcalidrawToolBar, {
  type CanvasToolMode,
} from "@/components/Minecraft/ExcalidrawToolBar";
import ExcalidrawStylePanel from "@/components/Minecraft/ExcalidrawStylePanel";
import CanvasShapesLayer, {
  type LaserPoint,
} from "@/components/Minecraft/CanvasShapesLayer";
import {
  CanvasMinimap,
  CommandPaletteModal,
  type CommandItem,
} from "@/components/Minecraft/CommandPaletteModal";

interface MinecraftProps {
  onBack: () => void;
}

type SyncStatus = "connecting" | "live" | "syncing" | "offline";

const MOBILE_PEN_IDS: PenId[] = ["pencil", "pen", "marker", "highlighter", "brush"];
const HIGHLIGHTER_DEFAULT = "#ffe047";
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 4.5;
const LIVE_POLL_INTERVAL_MS = 380;
const LIVE_STREAM_THROTTLE_MS = 95;
const GRID_STEP = 16;

const CANVAS_STYLE_OPTIONS: Array<{
  id: CanvasStyle;
  label: string;
  description: string;
}> = [
  { id: "horizontal", label: "Horizontal", description: "Pan left to right" },
  { id: "vertical", label: "Vertical", description: "Pan top to bottom" },
  { id: "infinite", label: "Infinite Canvas", description: "Pan in both directions" },
];

const SHAPE_TOOLS: ShapeType[] = [
  "rectangle",
  "diamond",
  "ellipse",
  "arrow",
  "line",
  "text",
  "sticky",
  "frame",
];

function isShapeTool(mode: CanvasToolMode): mode is ShapeType {
  return SHAPE_TOOLS.includes(mode as ShapeType);
}

function clampZoom(z: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
}

function keepViewportOnCanvasAxis(
  current: CanvasViewport,
  next: CanvasViewport,
  style: CanvasStyle,
  width: number,
  height: number
): CanvasViewport {
  if (style === "horizontal") {
    const worldY = (height / 2 - current.y) / current.zoom;
    return { ...next, y: height / 2 - worldY * next.zoom };
  }
  if (style === "vertical") {
    const worldX = (width / 2 - current.x) / current.zoom;
    return { ...next, x: width / 2 - worldX * next.zoom };
  }
  return next;
}

function isLegacyStarterPage(item: CanvasItem): boolean {
  return (
    item.type === "page" &&
    item.title === "Page 1" &&
    item.width === 820 &&
    item.height === 1040 &&
    item.x === WORLD_CENTER_X - 410 &&
    item.y === WORLD_CENTER_Y - 520 &&
    item.zIndex === 1 &&
    (item.pagePattern ?? "blank") === "blank" &&
    (item.pageColor ?? "#ffffff") === "#ffffff"
  );
}

function removeAutomaticCanvasPages(board: MinecraftBoard): MinecraftBoard {
  const items = board.items.filter(
    (item) => item.id !== board.canvasStyleItemId && !isLegacyStarterPage(item)
  );
  if (!board.canvasStyleItemId && items.length === board.items.length) return board;
  return { ...board, canvasStyleItemId: undefined, items };
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 110;
}

function getPageBackgroundStyle(
  pattern: PagePattern | undefined,
  color: string,
  zoom: number
): React.CSSProperties {
  const darkPage = isDarkHex(color);
  if (pattern === "dotted") {
    const gap = Math.max(8, 22 * zoom);
    const radius = Math.max(0.8, Math.min(2.4, 1.2 * zoom));
    const dot = darkPage ? "rgba(255, 255, 255, 0.22)" : "rgba(0, 0, 0, 0.18)";
    return {
      backgroundColor: color,
      backgroundImage: `radial-gradient(${dot} ${radius}px, transparent ${radius}px)`,
      backgroundSize: `${gap}px ${gap}px`,
    };
  }
  if (pattern === "lined") {
    const lineGap = Math.max(10, 32 * zoom);
    const lineColor = darkPage
      ? "rgba(147, 197, 253, 0.22)"
      : "rgba(59, 130, 246, 0.18)";
    return {
      backgroundColor: color,
      backgroundImage: `linear-gradient(to bottom, transparent ${Math.max(
        1,
        lineGap - 1
      )}px, ${lineColor} ${lineGap}px)`,
      backgroundSize: `100% ${lineGap}px`,
    };
  }
  if (pattern === "grid") {
    const gridGap = Math.max(8, 24 * zoom);
    const gridColor = darkPage
      ? "rgba(255, 255, 255, 0.10)"
      : "rgba(0, 0, 0, 0.075)";
    return {
      backgroundColor: color,
      backgroundImage: `linear-gradient(to right, ${gridColor} 1px, transparent 1px), linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)`,
      backgroundSize: `${gridGap}px ${gridGap}px`,
    };
  }
  return { backgroundColor: color };
}

function strokesSignature(strokes: Stroke[]): string {
  if (!strokes || strokes.length === 0) return "0";
  const last = strokes[strokes.length - 1];
  return `${strokes.length}:${last?.id ?? ""}:${last?.points?.length ?? 0}`;
}

export default function Minecraft({ onBack }: MinecraftProps) {
  const [workspace, setWorkspace] = useState<MinecraftWorkspace>(() =>
    createDefaultWorkspace()
  );
  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("connecting");
  const [showSyncPopover, setShowSyncPopover] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  // Responsive breakpoint check (portrait & landscape phones)
  const [isNarrow, setIsNarrow] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 680 : false
  );
  const [isCompact, setIsCompact] = useState(() =>
    typeof window !== "undefined"
      ? window.innerWidth < 768 || window.innerHeight < 560
      : false
  );
  const [isShortLandscape, setIsShortLandscape] = useState(() =>
    typeof window !== "undefined"
      ? window.innerHeight < 520 && window.innerWidth > window.innerHeight
      : false
  );

  // Tool & Excalidraw Workspace Modes
  const [activeTool, setActiveTool] = useState<CanvasToolMode>("draw");
  const [toolUiMode, setToolUiMode] = useState<"bar" | "wheel">("bar");
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [showMinimap, setShowMinimap] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);

  // Camera viewport
  const [viewport, setViewport] = useState<CanvasViewport>(() => {
    const w = typeof window !== "undefined" ? window.innerWidth : 1280;
    const h = typeof window !== "undefined" ? window.innerHeight : 800;
    const zoom = w < 680 ? 0.48 : h < 520 ? 0.52 : 0.75;
    return {
      x: w / 2 - WORLD_CENTER_X * zoom,
      y: h / 2 - WORLD_CENTER_Y * zoom,
      zoom,
    };
  });

  // Panels, selection & menus
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined"
      ? window.innerWidth >= 1180 && window.innerHeight >= 560
      : false
  );
  const [spacePressed, setSpacePressed] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedShapeIds, setSelectedShapeIds] = useState<string[]>([]);
  const [editingShapeId, setEditingShapeId] = useState<string | null>(null);
  const [draftShape, setDraftShape] = useState<CanvasShape | null>(null);
  const [shapeStyle, setShapeStyle] = useState<ShapeStyleConfig>(DEFAULT_SHAPE_STYLE);
  const [laserTrail, setLaserTrail] = useState<LaserPoint[]>([]);
  const [editingPageStyleId, setEditingPageStyleId] = useState<string | null>(null);
  const [showPageMenu, setShowPageMenu] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showMobileSheet, setShowMobileSheet] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false);
  const [surfaceResetKey, setSurfaceResetKey] = useState(0);
  const [pdfProgress, setPdfProgress] = useState<PdfImportProgress | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  // Shape undo/redo stacks + clipboard
  const shapeUndoRef = useRef<CanvasShape[][]>([]);
  const shapeRedoRef = useRef<CanvasShape[][]>([]);
  const clipboardShapesRef = useRef<CanvasShape[]>([]);

  // Drawesome tool state
  const [sharedInk, setSharedInk] = useState("#1a1a1a");
  const [highlighterInk, setHighlighterInk] = useState(HIGHLIGHTER_DEFAULT);
  const [toolState, setToolState] = useState<ToolState>({
    active: "pen",
    color: "#1a1a1a",
    size: Math.max(4, PEN_BY_ID.pen.defaultSize),
    opacity: PEN_BY_ID.pen.defaultOpacity,
    eraserSize: 24,
  });

  // Drawesome drawing controller + stable refs
  const drawing = useDrawing([]);
  const drawingRef = useRef(drawing);
  drawingRef.current = drawing;
  const resetDrawing = drawing.reset;

  // DOM & sync refs
  const viewportContainerRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const phoneCameraInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const localSaveTimerRef = useRef<number | null>(null);
  const cloudPushTimerRef = useRef<number | null>(null);

  const hasBootstrappedRef = useRef(false);
  const lastLoadedBoardIdRef = useRef<string | null>(null);
  const lastCommittedStrokesRef = useRef<Stroke[]>(drawing.strokes);
  const isSyncingBoardRef = useRef(false);
  const isPointerDrawingRef = useRef(false);
  const remoteRevisionRef = useRef<number>(0);
  const pushInFlightRef = useRef(false);
  const pendingPushRef = useRef(false);
  const pendingRemoteWorkspaceRef = useRef<MinecraftWorkspace | null>(null);
  const workspaceRef = useRef<MinecraftWorkspace>(workspace);
  workspaceRef.current = workspace;
  const viewportRef = useRef<CanvasViewport>(viewport);
  viewportRef.current = viewport;

  // Interactive gesture refs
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

  const shapeCreateRef = useRef<{
    pointerId: number;
    type: ShapeType;
    startWX: number;
    startWY: number;
    shape: CanvasShape;
  } | null>(null);

  const shapeDragRef = useRef<{
    pointerId: number;
    mode: "move" | "nw" | "ne" | "sw" | "se" | "rotate";
    startClientX: number;
    startClientY: number;
    origShapes: CanvasShape[];
    targetId: string;
    centerWX: number;
    centerWY: number;
  } | null>(null);

  const laserActiveRef = useRef(false);

  const pinchStateRef = useRef<{
    dist: number;
    midX: number;
    midY: number;
    origViewport: CanvasViewport;
  } | null>(null);
  const [isPinching, setIsPinching] = useState(false);

  // Real-time live strokes
  const [liveRemoteStrokes, setLiveRemoteStrokes] = useState<LiveRemoteStroke[]>([]);
  const activeLiveStrokeRef = useRef<LiveStrokeData | null>(null);
  const lastLivePushAtRef = useRef<number>(0);
  const livePollInFlightRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const snapVal = useCallback(
    (v: number) => (snapToGrid ? Math.round(v / GRID_STEP) * GRID_STEP : Math.round(v)),
    [snapToGrid]
  );

  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setIsNarrow(w < 680);
      setIsCompact(w < 768 || h < 560);
      setIsShortLandscape(h < 520 && w > h);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Fading Laser Pointer animation loop
  useEffect(() => {
    if (laserTrail.length === 0) return;
    const timer = window.setInterval(() => {
      const cutoff = Date.now() - 620;
      setLaserTrail((prev) => {
        const next = prev.filter((p) => p.t > cutoff);
        return next.length === prev.length ? prev : next;
      });
    }, 32);
    return () => window.clearInterval(timer);
  }, [laserTrail.length]);

  // Apply remote workspace cleanly
  const applyRemoteWorkspace = useCallback(
    (remoteWs: MinecraftWorkspace) => {
      if (
        isPointerDrawingRef.current ||
        itemDragRef.current ||
        shapeDragRef.current ||
        shapeCreateRef.current
      ) {
        pendingRemoteWorkspaceRef.current = remoteWs;
        return;
      }

      isSyncingBoardRef.current = true;
      const curActiveId = workspaceRef.current.activeBoardId;
      const keepActiveBoard = remoteWs.boards.some((b) => b.id === curActiveId)
        ? curActiveId
        : remoteWs.activeBoardId;

      setWorkspace((prev) => {
        const keepActiveFolder =
          prev.activeFolderId &&
          remoteWs.folders.some((f) => f.id === prev.activeFolderId)
            ? prev.activeFolderId
            : null;
        return {
          ...remoteWs,
          activeBoardId: keepActiveBoard,
          activeFolderId: keepActiveFolder,
          theme: prev.theme,
        };
      });

      const targetBoard =
        remoteWs.boards.find((b) => b.id === keepActiveBoard) || remoteWs.boards[0];

      if (targetBoard) {
        lastLoadedBoardIdRef.current = targetBoard.id;
        const incomingStrokes = targetBoard.strokes || [];
        const curSig = strokesSignature(drawingRef.current.strokes);
        const nextSig = strokesSignature(incomingStrokes);
        if (curSig !== nextSig) {
          lastCommittedStrokesRef.current = incomingStrokes;
          resetDrawing(incomingStrokes);
        }
      }

      window.setTimeout(() => {
        isSyncingBoardRef.current = false;
      }, 60);
    },
    [resetDrawing]
  );

  const flushPendingRemote = useCallback(() => {
    if (
      pendingRemoteWorkspaceRef.current &&
      !isPointerDrawingRef.current &&
      !itemDragRef.current &&
      !shapeDragRef.current &&
      !shapeCreateRef.current
    ) {
      const queued = pendingRemoteWorkspaceRef.current;
      pendingRemoteWorkspaceRef.current = null;
      applyRemoteWorkspace(queued);
    }
  }, [applyRemoteWorkspace]);

  // Cloud sync push
  const syncActiveBoardToCloud = useCallback(
    async (extra?: {
      deleteBoardId?: string;
      clearFolderId?: string;
      allBoards?: boolean;
    }) => {
      if (pushInFlightRef.current) {
        pendingPushRef.current = true;
        return;
      }
      pushInFlightRef.current = true;
      setSyncStatus("syncing");

      try {
        const snap = workspaceRef.current;
        const active =
          snap.boards.find((b) => b.id === snap.activeBoardId) || snap.boards[0];
        if (!active) return;

        const boardWithLatest: MinecraftBoard = {
          ...active,
          strokes:
            lastLoadedBoardIdRef.current === active.id
              ? drawingRef.current.strokes
              : active.strokes,
          shapes: active.shapes || [],
        };

        const { board: cloudBoard, changed } = await ensureBoardAssetsUploaded(
          boardWithLatest
        );

        if (changed) {
          isSyncingBoardRef.current = true;
          setWorkspace((prev) => ({
            ...prev,
            boards: prev.boards.map((b) =>
              b.id === cloudBoard.id ? { ...b, items: cloudBoard.items } : b
            ),
          }));
          window.setTimeout(() => {
            isSyncingBoardRef.current = false;
          }, 30);
        }

        const rev = await pushRemoteUpdate({
          board: extra?.allBoards ? undefined : cloudBoard,
          boards: extra?.allBoards ? snap.boards : undefined,
          folders: snap.folders,
          activeBoardId: snap.activeBoardId,
          theme: snap.theme,
          deleteBoardId: extra?.deleteBoardId,
          clearFolderId: extra?.clearFolderId,
        });

        if (rev !== null) {
          remoteRevisionRef.current = Math.max(remoteRevisionRef.current, rev);
          setLastSyncedAt(Date.now());
          setSyncStatus("live");
        } else {
          setSyncStatus("offline");
        }
      } catch {
        setSyncStatus("offline");
      } finally {
        pushInFlightRef.current = false;
        if (pendingPushRef.current) {
          pendingPushRef.current = false;
          syncActiveBoardToCloud();
        }
      }
    },
    []
  );

  const scheduleCloudPush = useCallback(
    (delayMs = 240, extra?: { deleteBoardId?: string; clearFolderId?: string }) => {
      if (cloudPushTimerRef.current) window.clearTimeout(cloudPushTimerRef.current);
      cloudPushTimerRef.current = window.setTimeout(() => {
        cloudPushTimerRef.current = null;
        syncActiveBoardToCloud(extra);
      }, delayMs);
    },
    [syncActiveBoardToCloud]
  );

  // Strictly once on mount: IndexedDB -> live Turso cloud
  useEffect(() => {
    if (hasBootstrappedRef.current) return;
    hasBootstrappedRef.current = true;

    let active = true;
    (async () => {
      const localWs = await loadWorkspace();
      if (!active) return;

      isSyncingBoardRef.current = true;
      setWorkspace(localWs);
      const localActive =
        localWs.boards.find((b) => b.id === localWs.activeBoardId) || localWs.boards[0];
      if (localActive) {
        lastLoadedBoardIdRef.current = localActive.id;
        lastCommittedStrokesRef.current = localActive.strokes || [];
        resetDrawing(localActive.strokes || []);
      }
      setHydrated(true);
      window.setTimeout(() => {
        isSyncingBoardRef.current = false;
      }, 40);

      const remote = await pullRemoteWorkspace(0, localActive?.id || "");
      if (!active) return;

      if (!remote) {
        setSyncStatus("offline");
        return;
      }

      if (remote.empty || !remote.boards || remote.boards.length === 0) {
        const seededRev = await seedRemoteWorkspace(localWs);
        if (!active) return;
        if (seededRev !== null) {
          remoteRevisionRef.current = seededRev;
          setLastSyncedAt(Date.now());
          setSyncStatus("live");
        } else {
          setSyncStatus("offline");
        }
      } else {
        remoteRevisionRef.current = remote.revision;
        const mergedWs: MinecraftWorkspace = {
          folders: Array.isArray(remote.folders) ? remote.folders : localWs.folders,
          boards: remote.boards,
          activeBoardId:
            remote.activeBoardId &&
            remote.boards.some((b) => b.id === remote.activeBoardId)
              ? remote.activeBoardId
              : remote.boards[0].id,
          activeFolderId: null,
          theme: localWs.theme,
        };
        applyRemoteWorkspace(mergedWs);
        setLastSyncedAt(Date.now());
        setSyncStatus("live");
      }
    })();

    return () => {
      active = false;
    };
  }, [applyRemoteWorkspace, resetDrawing]);

  // Real-time runtime sync loop (~380ms)
  useEffect(() => {
    if (!hydrated) return;

    let cancelled = false;
    const pollOnce = async () => {
      if (cancelled || document.hidden || livePollInFlightRef.current) return;
      livePollInFlightRef.current = true;

      try {
        const boardId = workspaceRef.current.activeBoardId;
        const remote = await pullRemoteWorkspace(remoteRevisionRef.current, boardId);
        if (cancelled) return;

        if (!remote) {
          setSyncStatus("offline");
          return;
        }

        setSyncStatus((prev) => (prev === "syncing" ? prev : "live"));

        const incomingLive = Array.isArray(remote.liveStrokes) ? remote.liveStrokes : [];
        setLiveRemoteStrokes((prev) =>
          prev.length === 0 && incomingLive.length === 0 ? prev : incomingLive
        );

        if (remote.unchanged) return;
        if (remote.empty || !remote.boards || remote.boards.length === 0) return;

        if (
          isPointerDrawingRef.current ||
          itemDragRef.current ||
          shapeDragRef.current ||
          shapeCreateRef.current ||
          pushInFlightRef.current ||
          pendingPushRef.current ||
          cloudPushTimerRef.current !== null
        ) {
          return;
        }

        if (remote.revision > remoteRevisionRef.current) {
          remoteRevisionRef.current = remote.revision;
          setLastSyncedAt(Date.now());
          if (remote.updatedBy === SYNC_CLIENT_ID) return;

          const nextWs: MinecraftWorkspace = {
            folders: Array.isArray(remote.folders)
              ? remote.folders
              : workspaceRef.current.folders,
            boards: remote.boards,
            activeBoardId:
              remote.activeBoardId &&
              remote.boards.some((b) => b.id === remote.activeBoardId)
                ? remote.activeBoardId
                : remote.boards[0].id,
            activeFolderId: workspaceRef.current.activeFolderId,
            theme: workspaceRef.current.theme,
          };
          applyRemoteWorkspace(nextWs);
        }
      } finally {
        livePollInFlightRef.current = false;
      }
    };

    const timer = window.setInterval(pollOnce, LIVE_POLL_INTERVAL_MS);
    const onWake = () => {
      if (!document.hidden) pollOnce();
    };
    window.addEventListener("focus", onWake);
    window.addEventListener("online", onWake);
    document.addEventListener("visibilitychange", onWake);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", onWake);
      window.removeEventListener("online", onWake);
      document.removeEventListener("visibilitychange", onWake);
    };
  }, [hydrated, applyRemoteWorkspace]);

  const activeBoard: MinecraftBoard = useMemo(() => {
    return (
      workspace.boards.find((b) => b.id === workspace.activeBoardId) ||
      workspace.boards[0]
    );
  }, [workspace.boards, workspace.activeBoardId]);

  const activeShapes = useMemo(() => activeBoard.shapes || [], [activeBoard.shapes]);
  const activeCanvasStyle = activeBoard.canvasStyle ?? "infinite";
  const activeCanvasItems = useMemo(
    () =>
      activeBoard.items.filter(
        (item) =>
          item.id !== activeBoard.canvasStyleItemId && !isLegacyStarterPage(item)
      ),
    [activeBoard.items, activeBoard.canvasStyleItemId]
  );
  const selectedPrimaryShape = useMemo(
    () =>
      selectedShapeIds.length > 0
        ? activeShapes.find((s) => s.id === selectedShapeIds[selectedShapeIds.length - 1]) ||
          null
        : null,
    [activeShapes, selectedShapeIds]
  );

  const isDark = workspace.theme === "dark";

  // Center viewport on content
  const centerViewportOnContent = useCallback(
    (items: CanvasItem[], shapes: CanvasShape[] = []) => {
      const container = viewportContainerRef.current;
      const vw = container?.clientWidth || window.innerWidth;
      const vh = container?.clientHeight || window.innerHeight;

      if (items.length === 0 && shapes.length === 0) {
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
      for (const sh of shapes) {
        const b = getShapeWorldBounds(sh);
        minX = Math.min(minX, b.minX);
        minY = Math.min(minY, b.minY);
        maxX = Math.max(maxX, b.maxX);
        maxY = Math.max(maxY, b.maxY);
      }

      const contentW = Math.max(200, maxX - minX);
      const contentH = Math.max(200, maxY - minY);
      const padX = vw < 680 ? 48 : 160;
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
    },
    []
  );

  // Sync strokes when switching boards
  useEffect(() => {
    if (!hydrated || !activeBoard) return;
    if (lastLoadedBoardIdRef.current === activeBoard.id) return;

    isSyncingBoardRef.current = true;
    lastLoadedBoardIdRef.current = activeBoard.id;
    const boardStrokes = activeBoard.strokes || [];
    lastCommittedStrokesRef.current = boardStrokes;
    resetDrawing(boardStrokes);
    setSelectedItemId(null);
    setSelectedShapeIds([]);
    setEditingShapeId(null);
    setEditingPageStyleId(null);
    shapeUndoRef.current = [];
    shapeRedoRef.current = [];

    if (
      activeBoard.viewport &&
      (activeBoard.viewport.x !== 0 || activeBoard.viewport.y !== 0)
    ) {
      setViewport(activeBoard.viewport);
    } else {
      centerViewportOnContent(activeBoard.items, activeBoard.shapes || []);
    }

    window.setTimeout(() => {
      isSyncingBoardRef.current = false;
    }, 40);
  }, [hydrated, activeBoard, resetDrawing, centerViewportOnContent]);

  // Persist finished Drawesome strokes synchronously & push live
  useEffect(() => {
    if (!hydrated || isSyncingBoardRef.current) return;
    const strokes = drawing.strokes;
    if (strokes === lastCommittedStrokesRef.current) return;

    lastCommittedStrokesRef.current = strokes;
    setWorkspace((prev) => {
      const idx = prev.boards.findIndex((b) => b.id === prev.activeBoardId);
      if (idx === -1) return prev;
      const nextBoards = [...prev.boards];
      nextBoards[idx] = { ...nextBoards[idx], strokes, updatedAt: Date.now() };
      return { ...prev, boards: nextBoards };
    });
    scheduleCloudPush(220);
  }, [drawing.strokes, hydrated, scheduleCloudPush]);

  // Debounced IndexedDB cache
  useEffect(() => {
    if (!hydrated) return;
    if (localSaveTimerRef.current) window.clearTimeout(localSaveTimerRef.current);
    localSaveTimerRef.current = window.setTimeout(() => {
      saveWorkspace(workspace);
    }, 350);
    return () => {
      if (localSaveTimerRef.current) window.clearTimeout(localSaveTimerRef.current);
    };
  }, [workspace, hydrated]);

  // Adapt default stroke/ink on dark/light switch
  useEffect(() => {
    setSharedInk((prev) => {
      if (isDark && prev.toLowerCase() === "#1a1a1a") return "#f5f5f5";
      if (!isDark && prev.toLowerCase() === "#f5f5f5") return "#1a1a1a";
      return prev;
    });
    setToolState((prev) => {
      if (prev.active === "highlighter") return prev;
      if (isDark && prev.color.toLowerCase() === "#1a1a1a") return { ...prev, color: "#f5f5f5" };
      if (!isDark && prev.color.toLowerCase() === "#f5f5f5") return { ...prev, color: "#1a1a1a" };
      return prev;
    });
    setShapeStyle((prev) => {
      if (isDark && prev.strokeColor.toLowerCase() === "#1e1e1e") {
        return { ...prev, strokeColor: "#f5f5f5" };
      }
      if (!isDark && prev.strokeColor.toLowerCase() === "#f5f5f5") {
        return { ...prev, strokeColor: "#1e1e1e" };
      }
      return prev;
    });
  }, [isDark]);

  // Mutate active board + cloud push
  const updateActiveBoard = useCallback(
    (updater: (board: MinecraftBoard) => MinecraftBoard, syncDelay = 200) => {
      setWorkspace((prev) => {
        const idx = prev.boards.findIndex((b) => b.id === prev.activeBoardId);
        if (idx === -1) return prev;
        const nextBoards = [...prev.boards];
        nextBoards[idx] = { ...updater(nextBoards[idx]), updatedAt: Date.now() };
        return { ...prev, boards: nextBoards };
      });
      scheduleCloudPush(syncDelay);
    },
    [scheduleCloudPush]
  );

  useEffect(() => {
    if (!hydrated || !activeBoard) return;
    const cleanedBoard = removeAutomaticCanvasPages(activeBoard);
    if (cleanedBoard === activeBoard) return;
    updateActiveBoard(() => cleanedBoard, 80);
  }, [activeBoard, hydrated, updateActiveBoard]);

  // Shape mutation with Undo/Redo snapshot support
  const mutateShapes = useCallback(
    (
      updater: (shapes: CanvasShape[]) => CanvasShape[],
      recordHistory = true,
      syncDelay = 160
    ) => {
      const curShapes =
        workspaceRef.current.boards.find(
          (b) => b.id === workspaceRef.current.activeBoardId
        )?.shapes || [];
      if (recordHistory) {
        shapeUndoRef.current = [...shapeUndoRef.current.slice(-49), curShapes];
        shapeRedoRef.current = [];
      }
      updateActiveBoard(
        (b) => ({ ...b, shapes: updater(b.shapes || []) }),
        syncDelay
      );
    },
    [updateActiveBoard]
  );

  const undoShapes = useCallback(() => {
    if (shapeUndoRef.current.length === 0) return false;
    const cur =
      workspaceRef.current.boards.find(
        (b) => b.id === workspaceRef.current.activeBoardId
      )?.shapes || [];
    const prev = shapeUndoRef.current[shapeUndoRef.current.length - 1];
    shapeUndoRef.current = shapeUndoRef.current.slice(0, -1);
    shapeRedoRef.current = [cur, ...shapeRedoRef.current.slice(0, 49)];
    updateActiveBoard((b) => ({ ...b, shapes: prev }), 120);
    return true;
  }, [updateActiveBoard]);

  const redoShapes = useCallback(() => {
    if (shapeRedoRef.current.length === 0) return false;
    const cur =
      workspaceRef.current.boards.find(
        (b) => b.id === workspaceRef.current.activeBoardId
      )?.shapes || [];
    const next = shapeRedoRef.current[0];
    shapeRedoRef.current = shapeRedoRef.current.slice(1);
    shapeUndoRef.current = [...shapeUndoRef.current.slice(-49), cur];
    updateActiveBoard((b) => ({ ...b, shapes: next }), 120);
    return true;
  }, [updateActiveBoard]);

  // Save camera locally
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
    }, 550);
    return () => window.clearTimeout(t);
  }, [viewport, hydrated]);

  const getViewportWorldCenter = useCallback(() => {
    const el = viewportContainerRef.current;
    const vw = el?.clientWidth || window.innerWidth;
    const vh = el?.clientHeight || window.innerHeight;
    return {
      x: (vw / 2 - viewport.x) / viewport.zoom,
      y: (vh / 2 - viewport.y) / viewport.zoom,
    };
  }, [viewport]);

  const clientToWorld = useCallback((clientX: number, clientY: number) => {
    const rect = viewportContainerRef.current?.getBoundingClientRect();
    const ox = rect?.left || 0;
    const oy = rect?.top || 0;
    const vp = viewportRef.current;
    return {
      x: (clientX - ox - vp.x) / vp.zoom,
      y: (clientY - oy - vp.y) / vp.zoom,
    };
  }, []);

  // Smart placement for pages
  const findNextPlacement = useCallback(
    (width: number, height: number, existing: CanvasItem[]) => {
      const center = getViewportWorldCenter();
      if (existing.length === 0) {
        return {
          x: Math.round(center.x - width / 2),
          y: Math.round(center.y - height / 2),
        };
      }
      const last = existing[existing.length - 1];
      const candidateX = Math.round(last.x + last.width + 48);
      const candidateY = Math.round(last.y);
      if (candidateX + width < WORLD_WIDTH - 200) {
        return { x: candidateX, y: candidateY };
      }
      return {
        x: Math.round(
          Math.max(120, Math.min(WORLD_WIDTH - width - 120, center.x - width / 2 + 24))
        ),
        y: Math.round(
          Math.max(120, Math.min(WORLD_HEIGHT - height - 120, center.y - height / 2 + 24))
        ),
      };
    },
    [getViewportWorldCenter]
  );

  // Page, Image & PDF actions
  const handleAddPage = useCallback(
    (presetId: string) => {
      const preset = PAGE_PRESETS.find((p) => p.id === presetId) || PAGE_PRESETS[0];
      const maxZ = activeBoard.items.reduce((m, it) => Math.max(m, it.zIndex), 0);
      const pageCount = activeBoard.items.filter((it) => it.type === "page").length;
      const pos = findNextPlacement(preset.width, preset.height, activeBoard.items);

      const newPage: CanvasItem = {
        id: uid("page"),
        type: "page",
        title: `Page ${pageCount + 1}`,
        x: pos.x,
        y: pos.y,
        width: preset.width,
        height: preset.height,
        zIndex: maxZ + 1,
        pagePattern: preset.pattern,
        pageColor: preset.color,
      };

      updateActiveBoard((b) => ({ ...b, items: [...b.items, newPage] }), 80);
      setShowPageMenu(false);
      setShowMobileSheet(false);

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

  const handleCanvasStyleChange = useCallback(
    (style: CanvasStyle) => {
      const hasAutomaticPages =
        Boolean(activeBoard.canvasStyleItemId) ||
        activeBoard.items.some(isLegacyStarterPage);
      if (style === activeCanvasStyle && !hasAutomaticPages) {
        setShowPageMenu(false);
        setShowMobileSheet(false);
        return;
      }

      updateActiveBoard(
        (board) => ({
          ...removeAutomaticCanvasPages(board),
          canvasStyle: style,
        }),
        80
      );
      showToast(
        style === "infinite"
          ? "Canvas pans in both directions"
          : `${style === "horizontal" ? "Horizontal" : "Vertical"} canvas selected`
      );

      setSelectedItemId(null);
      setShowPageMenu(false);
      setShowMobileSheet(false);
    },
    [
      activeBoard,
      activeCanvasStyle,
      showToast,
      updateActiveBoard,
    ]
  );

  const handleUpdatePageStyle = useCallback(
    (
      itemId: string,
      patch: Partial<Pick<CanvasItem, "pagePattern" | "pageColor" | "width" | "height">>
    ) => {
      updateActiveBoard(
        (b) => ({
          ...b,
          items: b.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
        }),
        100
      );
    },
    [updateActiveBoard]
  );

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

      updateActiveBoard((b) => ({ ...b, items: [...b.items, newItem] }), 50);
      setSelectedItemId(newItem.id);
      showToast(`Added & syncing "${data.name}"`);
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
                Math.min(
                  WORLD_HEIGHT - processed.height - 80,
                  center.y - processed.height / 2
                )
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
        updateActiveBoard((b) => ({ ...b, items: [...b.items, ...newItems] }), 50);
        setSelectedItemId(newItems[0].id);
        showToast(
          newItems.length === 1
            ? `Imported & syncing "${newItems[0].title}"`
            : `Imported & syncing ${newItems.length} images`
        );
      }
    },
    [activeBoard.items, getViewportWorldCenter, updateActiveBoard, showToast]
  );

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
          updateActiveBoard((b) => ({ ...b, items: [...b.items, ...pdfItems] }), 80);
          centerViewportOnContent(pdfItems, []);
          showToast(
            `Imported & syncing ${pdfItems.length} PDF page${pdfItems.length > 1 ? "s" : ""}`
          );
        }
      } catch (err) {
        console.error("PDF import error:", err);
        setPdfProgress(null);
        showToast("Could not import PDF. Please check the file and try again.");
      }
    },
    [
      activeBoard.items,
      getViewportWorldCenter,
      updateActiveBoard,
      centerViewportOnContent,
      showToast,
    ]
  );

  // Portable Scene JSON Export / Import (like .excalidraw!)
  const handleExportSceneJson = () => {
    const payload = {
      type: "minecraft-excalidraw-scene",
      version: 1,
      title: activeBoard.title,
      exportedAt: Date.now(),
      items: activeBoard.items,
      shapes: activeBoard.shapes || [],
      strokes: drawing.strokes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeBoard.title.replace(/[^a-z0-9-_]+/gi, "_")}.minecraft.json`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
    showToast("Saved portable .minecraft.json scene");
  };

  const handleImportSceneJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const importedItems: CanvasItem[] = Array.isArray(parsed.items) ? parsed.items : [];
      const importedShapes: CanvasShape[] = Array.isArray(parsed.shapes)
        ? parsed.shapes
        : [];
      const importedStrokes: Stroke[] = Array.isArray(parsed.strokes)
        ? parsed.strokes
        : [];

      isSyncingBoardRef.current = true;
      lastCommittedStrokesRef.current = importedStrokes;
      resetDrawing(importedStrokes);
      updateActiveBoard(
        (b) => ({
          ...b,
          title: typeof parsed.title === "string" ? parsed.title : b.title,
          items: importedItems,
          shapes: importedShapes,
          strokes: importedStrokes,
        }),
        80
      );
      window.setTimeout(() => {
        isSyncingBoardRef.current = false;
      }, 40);
      centerViewportOnContent(importedItems, importedShapes);
      showToast(`Loaded "${file.name}"`);
    } catch {
      showToast("Invalid scene JSON file");
    }
  };

  // Shape layer ordering & actions
  const handleShapeLayerAction = (action: "front" | "forward" | "backward" | "back") => {
    if (selectedShapeIds.length === 0) return;
    const targetId = selectedShapeIds[selectedShapeIds.length - 1];
    mutateShapes((list) => {
      const sorted = [...list].sort((a, b) => a.zIndex - b.zIndex);
      const idx = sorted.findIndex((s) => s.id === targetId);
      if (idx === -1) return list;
      const [item] = sorted.splice(idx, 1);
      if (action === "front") sorted.push(item);
      else if (action === "back") sorted.unshift(item);
      else if (action === "forward") sorted.splice(Math.min(sorted.length, idx + 1), 0, item);
      else if (action === "backward") sorted.splice(Math.max(0, idx - 1), 0, item);
      return sorted.map((s, i) => ({ ...s, zIndex: i + 1 }));
    });
  };

  const handleDuplicateSelectedShapes = useCallback(() => {
    if (selectedShapeIds.length === 0) return;
    const maxZ = activeShapes.reduce((m, s) => Math.max(m, s.zIndex), 0);
    const copies: CanvasShape[] = [];
    selectedShapeIds.forEach((id, idx) => {
      const src = activeShapes.find((s) => s.id === id);
      if (!src) return;
      copies.push({
        ...src,
        id: uid("shape"),
        x: src.x + 28,
        y: src.y + 28,
        zIndex: maxZ + idx + 1,
        seed: Math.floor(Math.random() * 100000),
        locked: false,
      });
    });
    if (copies.length === 0) return;
    mutateShapes((list) => [...list, ...copies]);
    setSelectedShapeIds(copies.map((c) => c.id));
    showToast(`Duplicated ${copies.length} shape${copies.length > 1 ? "s" : ""}`);
  }, [activeShapes, selectedShapeIds, mutateShapes, showToast]);

  const handleDeleteSelectedShapes = useCallback(() => {
    if (selectedShapeIds.length === 0) return;
    const delSet = new Set(selectedShapeIds);
    mutateShapes((list) => list.filter((s) => !delSet.has(s.id)));
    setSelectedShapeIds([]);
    setEditingShapeId(null);
  }, [selectedShapeIds, mutateShapes]);

  // Paste images or copied shapes
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      const items = e.clipboardData?.items;
      if (items) {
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
          return;
        }
      }

      if (clipboardShapesRef.current.length > 0) {
        e.preventDefault();
        const maxZ = activeShapes.reduce((m, s) => Math.max(m, s.zIndex), 0);
        const pasted = clipboardShapesRef.current.map((src, i) => ({
          ...src,
          id: uid("shape"),
          x: src.x + 32,
          y: src.y + 32,
          zIndex: maxZ + i + 1,
          seed: Math.floor(Math.random() * 100000),
        }));
        mutateShapes((list) => [...list, ...pasted]);
        setSelectedShapeIds(pasted.map((p) => p.id));
        showToast("Pasted shapes");
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleImageFiles, activeShapes, mutateShapes, showToast]);

  // Excalidraw-grade Keyboard Shortcuts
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

      // Command Palette (Cmd/Ctrl+K)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowCommandPalette((v) => !v);
        return;
      }

      // Zen Mode (Alt+Z)
      if (e.altKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        setZenMode((v) => !v);
        return;
      }

      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        setSpacePressed(true);
        return;
      }

      // Unified Undo / Redo
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          if (activeTool === "draw") drawingRef.current.redo();
          else if (!redoShapes()) drawingRef.current.redo();
        } else {
          if (activeTool === "draw") drawingRef.current.undo();
          else if (!undoShapes()) drawingRef.current.undo();
        }
        return;
      }

      // Copy & Duplicate shapes
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "c" && selectedShapeIds.length > 0) {
        clipboardShapesRef.current = activeShapes.filter((s) =>
          selectedShapeIds.includes(s.id)
        );
        showToast("Copied shapes");
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d" && selectedShapeIds.length > 0) {
        e.preventDefault();
        handleDuplicateSelectedShapes();
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === "?") {
        setShowCommandPalette((v) => !v);
        return;
      }
      if (key === "v") {
        setActiveTool("select");
        return;
      }
      if (key === "h") {
        setActiveTool("pan");
        return;
      }
      if (key === "d") {
        setActiveTool("draw");
        return;
      }
      if (key === "r") {
        setActiveTool("rectangle");
        return;
      }
      if (key === "m") {
        setActiveTool("diamond");
        return;
      }
      if (key === "o") {
        setActiveTool("ellipse");
        return;
      }
      if (key === "a") {
        setActiveTool("arrow");
        return;
      }
      if (key === "l") {
        setActiveTool("line");
        return;
      }
      if (key === "t") {
        setActiveTool("text");
        return;
      }
      if (key === "n") {
        setActiveTool("sticky");
        return;
      }
      if (key === "f") {
        setActiveTool("frame");
        return;
      }
      if (key === "k") {
        setActiveTool("laser");
        return;
      }
      if (key === "g") {
        setSnapToGrid((v) => {
          showToast(!v ? "Snap to Grid ON (16px)" : "Snap to Grid OFF");
          return !v;
        });
        return;
      }
      if (key === "escape") {
        setZenMode(false);
        setShowCommandPalette(false);
        setEditingShapeId(null);
        setEditingPageStyleId(null);
        setShowPageMenu(false);
        setShowExportMenu(false);
        setShowSyncPopover(false);
        setShowMobileSheet(false);
        setSelectedShapeIds([]);
        setSelectedItemId(null);
        return;
      }

      // Arrow keys nudge selected shapes
      if (
        selectedShapeIds.length > 0 &&
        ["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = key === "arrowleft" ? -step : key === "arrowright" ? step : 0;
        const dy = key === "arrowup" ? -step : key === "arrowdown" ? step : 0;
        const sel = new Set(selectedShapeIds);
        mutateShapes(
          (list) =>
            list.map((s) =>
              sel.has(s.id) && !s.locked ? { ...s, x: s.x + dx, y: s.y + dy } : s
            ),
          false,
          240
        );
        return;
      }

      // Delete selected shapes or items
      if (key === "backspace" || key === "delete") {
        if (selectedShapeIds.length > 0) {
          e.preventDefault();
          handleDeleteSelectedShapes();
          return;
        }
        if (selectedItemId && activeTool === "select") {
          e.preventDefault();
          updateActiveBoard(
            (b) => ({
              ...b,
              items: b.items.filter((it) => it.id !== selectedItemId),
            }),
            80
          );
          setSelectedItemId(null);
          return;
        }
      }

      // Drawesome shortcuts in draw mode
      if (activeTool === "draw") {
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
            size: Math.max(3, matchedPen.defaultSize),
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
      if (e.code === "Space") setSpacePressed(false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [
    activeTool,
    activeShapes,
    selectedShapeIds,
    selectedItemId,
    updateActiveBoard,
    mutateShapes,
    undoShapes,
    redoShapes,
    handleDuplicateSelectedShapes,
    handleDeleteSelectedShapes,
    highlighterInk,
    sharedInk,
    showToast,
  ]);

  // Native non-passive wheel zoom & pan
  useEffect(() => {
    const el = viewportContainerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;

      if (e.ctrlKey || e.metaKey) {
        setViewport((v) => {
          const factor = Math.exp(-e.deltaY * 0.008);
          const nextZoom = clampZoom(v.zoom * factor);
          const worldX = (cursorX - v.x) / v.zoom;
          const worldY = (cursorY - v.y) / v.zoom;
          return keepViewportOnCanvasAxis(
            v,
            {
              zoom: nextZoom,
              x: cursorX - worldX * nextZoom,
              y: cursorY - worldY * nextZoom,
            },
            activeCanvasStyle,
            el.clientWidth,
            el.clientHeight
          );
        });
      } else {
        setViewport((v) => {
          if (activeCanvasStyle === "horizontal") {
            return { ...v, x: v.x - (e.deltaX || e.deltaY) };
          }
          if (activeCanvasStyle === "vertical") {
            return { ...v, y: v.y - (e.deltaY || e.deltaX) };
          }
          return {
            ...v,
            x: v.x - (e.shiftKey ? e.deltaY : e.deltaX),
            y: v.y - (e.shiftKey ? 0 : e.deltaY),
          };
        });
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [activeCanvasStyle]);

  const zoomBy = useCallback((multiplier: number) => {
    const el = viewportContainerRef.current;
    const vw = el?.clientWidth || window.innerWidth;
    const vh = el?.clientHeight || window.innerHeight;
    setViewport((v) => {
      const nextZoom = clampZoom(v.zoom * multiplier);
      const worldX = (vw / 2 - v.x) / v.zoom;
      const worldY = (vh / 2 - v.y) / v.zoom;
      return keepViewportOnCanvasAxis(
        v,
        {
          zoom: nextZoom,
          x: vw / 2 - worldX * nextZoom,
          y: vh / 2 - worldY * nextZoom,
        },
        activeCanvasStyle,
        vw,
        vh
      );
    });
  }, [activeCanvasStyle]);

  // Ground-truth native multi-touch pinch-to-zoom & pan
  useEffect(() => {
    const el = viewportContainerRef.current;
    if (!el) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        pinchStateRef.current = {
          dist: Math.max(1, dist),
          midX: (t0.clientX + t1.clientX) / 2,
          midY: (t0.clientY + t1.clientY) / 2,
          origViewport: { ...viewportRef.current },
        };
        isPointerDrawingRef.current = false;
        setIsPinching(true);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2 && pinchStateRef.current) {
        e.preventDefault();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        const midX = (t0.clientX + t1.clientX) / 2;
        const midY = (t0.clientY + t1.clientY) / 2;
        const start = pinchStateRef.current;
        const rect = el.getBoundingClientRect();

        const nextZoom = clampZoom(start.origViewport.zoom * (dist / start.dist));
        const worldMidX =
          (start.midX - rect.left - start.origViewport.x) / start.origViewport.zoom;
        const worldMidY =
          (start.midY - rect.top - start.origViewport.y) / start.origViewport.zoom;

        setViewport({
          ...keepViewportOnCanvasAxis(
            start.origViewport,
            {
              zoom: nextZoom,
              x: midX - rect.left - worldMidX * nextZoom,
              y: midY - rect.top - worldMidY * nextZoom,
            },
            activeCanvasStyle,
            el.clientWidth,
            el.clientHeight
          ),
        });
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2 && pinchStateRef.current) {
        pinchStateRef.current = null;
        setIsPinching(false);
        setSurfaceResetKey((k) => k + 1);
      }
    };

    el.addEventListener("touchstart", onTouchStart, { passive: false });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [activeCanvasStyle]);

  useEffect(() => {
    if (activeTool === "draw") {
      setSurfaceResetKey((k) => k + 1);
    }
  }, [activeTool]);

  // Viewport pointer handlers: Pan, Laser Pointer, Shape Creation, Item/Shape Drag & Resize
  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (showPageMenu) setShowPageMenu(false);
    if (showExportMenu) setShowExportMenu(false);
    if (showSyncPopover) setShowSyncPopover(false);
    if (editingPageStyleId) setEditingPageStyleId(null);

    const shouldPan = e.button === 1 || spacePressed || activeTool === "pan";
    if (shouldPan) {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      panDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: viewport.x,
        origY: viewport.y,
      };
      return;
    }

    // Laser Pointer mode
    if (activeTool === "laser") {
      e.preventDefault();
      laserActiveRef.current = true;
      const w = clientToWorld(e.clientX, e.clientY);
      setLaserTrail([{ x: w.x, y: w.y, t: Date.now() }]);
      return;
    }

    // Excalidraw Shape / Text / Sticky / Frame Creation
    if (isShapeTool(activeTool)) {
      e.preventDefault();
      const w = clientToWorld(e.clientX, e.clientY);
      const sx = snapVal(w.x);
      const sy = snapVal(w.y);
      const maxZ = activeShapes.reduce((m, s) => Math.max(m, s.zIndex), 0);

      // Single-click tools: Text & Sticky Note drop immediately & focus inline editor!
      if (activeTool === "text" || activeTool === "sticky") {
        const isSticky = activeTool === "sticky";
        const newShape: CanvasShape = {
          id: uid("shape"),
          type: activeTool,
          x: sx,
          y: sy,
          width: isSticky ? 220 : 260,
          height: isSticky ? 200 : 80,
          zIndex: maxZ + 1,
          seed: Math.floor(Math.random() * 100000),
          strokeColor: shapeStyle.strokeColor,
          fillColor: isSticky
            ? STICKY_NOTE_COLORS[activeShapes.length % STICKY_NOTE_COLORS.length]
            : "transparent",
          fillStyle: "solid",
          strokeWidth: shapeStyle.strokeWidth,
          strokeStyle: "solid",
          roughness: shapeStyle.roughness,
          roundness: "round",
          opacity: shapeStyle.opacity,
          text: "",
          fontFamily: shapeStyle.fontFamily,
          fontSize: isSticky ? 22 : shapeStyle.fontSize,
          textAlign: shapeStyle.textAlign,
        };
        mutateShapes((list) => [...list, newShape]);
        setSelectedShapeIds([newShape.id]);
        setEditingShapeId(newShape.id);
        setActiveTool("select");
        return;
      }

      // Drag-to-draw shapes: Rectangle, Diamond, Ellipse, Arrow, Line, Frame
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      const frameCount = activeShapes.filter((s) => s.type === "frame").length;
      const initial: CanvasShape = {
        id: uid("shape"),
        type: activeTool,
        x: sx,
        y: sy,
        width: 4,
        height: 4,
        x2: 4,
        y2: 4,
        arrowEnd: activeTool === "arrow",
        zIndex: maxZ + 1,
        seed: Math.floor(Math.random() * 100000),
        strokeColor: shapeStyle.strokeColor,
        fillColor: activeTool === "frame" ? "transparent" : shapeStyle.fillColor,
        fillStyle: shapeStyle.fillStyle,
        strokeWidth: shapeStyle.strokeWidth,
        strokeStyle: shapeStyle.strokeStyle,
        roughness: shapeStyle.roughness,
        roundness: shapeStyle.roundness,
        opacity: shapeStyle.opacity,
        text: activeTool === "frame" ? `Frame ${frameCount + 1}` : "",
        fontFamily: shapeStyle.fontFamily,
        fontSize: shapeStyle.fontSize,
        textAlign: "center",
      };
      shapeCreateRef.current = {
        pointerId: e.pointerId,
        type: activeTool,
        startWX: sx,
        startWY: sy,
        shape: initial,
      };
      setDraftShape(initial);
      return;
    }

    if (activeTool === "select" && e.target === e.currentTarget) {
      setSelectedItemId(null);
      setSelectedShapeIds([]);
      setEditingShapeId(null);
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (panDragRef.current && panDragRef.current.pointerId === e.pointerId) {
      const dx = e.clientX - panDragRef.current.startX;
      const dy = e.clientY - panDragRef.current.startY;
      setViewport((v) => ({
        ...v,
        x:
          activeCanvasStyle === "vertical"
            ? v.x
            : panDragRef.current!.origX + dx,
        y:
          activeCanvasStyle === "horizontal"
            ? v.y
            : panDragRef.current!.origY + dy,
      }));
      return;
    }

    if (laserActiveRef.current && activeTool === "laser") {
      const w = clientToWorld(e.clientX, e.clientY);
      setLaserTrail((prev) => [...prev.slice(-36), { x: w.x, y: w.y, t: Date.now() }]);
      return;
    }

    if (shapeCreateRef.current && shapeCreateRef.current.pointerId === e.pointerId) {
      const cur = clientToWorld(e.clientX, e.clientY);
      const cx = snapVal(cur.x);
      const cy = snapVal(cur.y);
      const create = shapeCreateRef.current;
      let dx = cx - create.startWX;
      let dy = cy - create.startWY;

      if (create.type === "line" || create.type === "arrow") {
        if (e.shiftKey) {
          const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
          const dist = Math.hypot(dx, dy);
          dx = Math.round(Math.cos(angle) * dist);
          dy = Math.round(Math.sin(angle) * dist);
        }
        const updated: CanvasShape = {
          ...create.shape,
          x2: dx,
          y2: dy,
          width: Math.abs(dx),
          height: Math.abs(dy),
        };
        create.shape = updated;
        setDraftShape(updated);
      } else {
        if (e.shiftKey) {
          const side = Math.max(Math.abs(dx), Math.abs(dy));
          dx = Math.sign(dx || 1) * side;
          dy = Math.sign(dy || 1) * side;
        }
        const x = dx < 0 ? create.startWX + dx : create.startWX;
        const y = dy < 0 ? create.startWY + dy : create.startWY;
        const updated: CanvasShape = {
          ...create.shape,
          x,
          y,
          width: Math.max(6, Math.abs(dx)),
          height: Math.max(6, Math.abs(dy)),
        };
        create.shape = updated;
        setDraftShape(updated);
      }
      return;
    }

    if (shapeDragRef.current && shapeDragRef.current.pointerId === e.pointerId) {
      const drag = shapeDragRef.current;
      const dx = (e.clientX - drag.startClientX) / viewport.zoom;
      const dy = (e.clientY - drag.startClientY) / viewport.zoom;

      if (drag.mode === "move") {
        const origMap = new Map(drag.origShapes.map((s) => [s.id, s]));
        mutateShapes(
          (list) =>
            list.map((s) => {
              const orig = origMap.get(s.id);
              if (!orig || orig.locked) return s;
              return { ...s, x: snapVal(orig.x + dx), y: snapVal(orig.y + dy) };
            }),
          false,
          260
        );
      } else if (drag.mode === "rotate") {
        const w = clientToWorld(e.clientX, e.clientY);
        const angleDeg =
          (Math.atan2(w.y - drag.centerWY, w.x - drag.centerWX) * 180) / Math.PI + 90;
        const snappedDeg = e.shiftKey ? Math.round(angleDeg / 15) * 15 : Math.round(angleDeg);
        mutateShapes(
          (list) =>
            list.map((s) => (s.id === drag.targetId ? { ...s, rotation: snappedDeg } : s)),
          false,
          260
        );
      } else {
        const orig = drag.origShapes[0];
        if (!orig) return;
        let nx = orig.x;
        let ny = orig.y;
        let nw = orig.width;
        let nh = orig.height;

        if (drag.mode === "se") {
          nw = Math.max(24, orig.width + dx);
          nh = Math.max(24, orig.height + dy);
        } else if (drag.mode === "sw") {
          nw = Math.max(24, orig.width - dx);
          nx = orig.x + (orig.width - nw);
          nh = Math.max(24, orig.height + dy);
        } else if (drag.mode === "ne") {
          nw = Math.max(24, orig.width + dx);
          nh = Math.max(24, orig.height - dy);
          ny = orig.y + (orig.height - nh);
        } else if (drag.mode === "nw") {
          nw = Math.max(24, orig.width - dx);
          nh = Math.max(24, orig.height - dy);
          nx = orig.x + (orig.width - nw);
          ny = orig.y + (orig.height - nh);
        }

        mutateShapes(
          (list) =>
            list.map((s) =>
              s.id === orig.id
                ? {
                    ...s,
                    x: snapVal(nx),
                    y: snapVal(ny),
                    width: snapVal(nw),
                    height: snapVal(nh),
                  }
                : s
            ),
          false,
          260
        );
      }
      return;
    }

    if (itemDragRef.current && itemDragRef.current.pointerId === e.pointerId) {
      const drag = itemDragRef.current;
      const dx = (e.clientX - drag.startClientX) / viewport.zoom;
      const dy = (e.clientY - drag.startClientY) / viewport.zoom;

      updateActiveBoard(
        (board) => ({
          ...board,
          items: board.items.map((it) => {
            if (it.id !== drag.itemId) return it;
            if (drag.mode === "move") {
              return { ...it, x: snapVal(drag.origX + dx), y: snapVal(drag.origY + dy) };
            }
            const nextW = Math.max(160, Math.round(drag.origW + dx));
            const nextH = drag.preserveRatio
              ? Math.max(120, Math.round((nextW * drag.origH) / Math.max(1, drag.origW)))
              : Math.max(120, Math.round(drag.origH + dy));
            return { ...it, width: nextW, height: nextH };
          }),
        }),
        300
      );
    }
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (laserActiveRef.current) laserActiveRef.current = false;

    if (panDragRef.current?.pointerId === e.pointerId) {
      panDragRef.current = null;
    }

    if (shapeCreateRef.current?.pointerId === e.pointerId) {
      const created = shapeCreateRef.current.shape;
      shapeCreateRef.current = null;
      setDraftShape(null);

      const isTiny =
        created.type === "line" || created.type === "arrow"
          ? Math.hypot(created.x2 || 0, created.y2 || 0) < 10
          : created.width < 12 && created.height < 12;

      const finalShape: CanvasShape = isTiny
        ? created.type === "line" || created.type === "arrow"
          ? { ...created, x2: 180, y2: 0, width: 180, height: 10 }
          : {
              ...created,
              width: created.type === "frame" ? 420 : 180,
              height: created.type === "frame" ? 280 : 120,
            }
        : created;

      mutateShapes((list) => [...list, finalShape], true, 60);
      setSelectedShapeIds([finalShape.id]);
      setActiveTool("select");
      flushPendingRemote();
    }

    if (shapeDragRef.current?.pointerId === e.pointerId) {
      shapeDragRef.current = null;
      scheduleCloudPush(80);
      flushPendingRemote();
    }

    if (itemDragRef.current?.pointerId === e.pointerId) {
      itemDragRef.current = null;
      scheduleCloudPush(80);
      flushPendingRemote();
    }
  };

  const startItemDrag = (
    e: React.PointerEvent,
    item: CanvasItem,
    mode: "move" | "resize"
  ) => {
    if (activeTool !== "select" || spacePressed || item.locked) return;
    e.stopPropagation();
    setSelectedItemId(item.id);
    setSelectedShapeIds([]);
    try {
      viewportContainerRef.current?.setPointerCapture(e.pointerId);
    } catch {}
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

  const handlePointerDownShape = (e: React.PointerEvent, shape: CanvasShape) => {
    if (activeTool !== "select" || spacePressed) return;
    e.stopPropagation();
    setSelectedItemId(null);

    let nextSelection: string[];
    if (e.shiftKey) {
      nextSelection = selectedShapeIds.includes(shape.id)
        ? selectedShapeIds.filter((id) => id !== shape.id)
        : [...selectedShapeIds, shape.id];
    } else if (selectedShapeIds.includes(shape.id)) {
      nextSelection = selectedShapeIds;
    } else {
      nextSelection = [shape.id];
    }
    setSelectedShapeIds(nextSelection);

    if (shape.locked) return;
    // Snapshot for undo before move begins
    shapeUndoRef.current = [...shapeUndoRef.current.slice(-49), activeShapes];
    shapeRedoRef.current = [];
    try {
      viewportContainerRef.current?.setPointerCapture(e.pointerId);
    } catch {}
    shapeDragRef.current = {
      pointerId: e.pointerId,
      mode: "move",
      startClientX: e.clientX,
      startClientY: e.clientY,
      origShapes: activeShapes.filter((s) => nextSelection.includes(s.id)),
      targetId: shape.id,
      centerWX: shape.x + shape.width / 2,
      centerWY: shape.y + shape.height / 2,
    };
  };

  const handleStartResizeShape = (
    e: React.PointerEvent,
    shape: CanvasShape,
    handle: "nw" | "ne" | "sw" | "se" | "rotate"
  ) => {
    if (shape.locked) return;
    e.stopPropagation();
    shapeUndoRef.current = [...shapeUndoRef.current.slice(-49), activeShapes];
    shapeRedoRef.current = [];
    try {
      viewportContainerRef.current?.setPointerCapture(e.pointerId);
    } catch {}
    shapeDragRef.current = {
      pointerId: e.pointerId,
      mode: handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origShapes: [shape],
      targetId: shape.id,
      centerWX: shape.x + shape.width / 2,
      centerWY: shape.y + shape.height / 2,
    };
  };

  // Drag & drop images, PDFs, or .json scenes
  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFiles(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    const jsons = files.filter((f) => f.name.toLowerCase().endsWith(".json"));
    const pdfs = files.filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    const images = files.filter((f) => f.type.startsWith("image/"));

    if (jsons[0]) await handleImportSceneJson(jsons[0]);
    if (images.length > 0) await handleImageFiles(images);
    for (const pdf of pdfs) await handlePdfFile(pdf);
  };

  // Drawesome toolbar handlers
  const inkFor = useCallback(
    (id: PenId) => (id === "highlighter" ? highlighterInk : sharedInk),
    [highlighterInk, sharedInk]
  );

  const handleSelectDrawesomeTool = useCallback(
    (id: ToolId) => {
      setActiveTool("draw");
      setToolState((prev) => {
        if (id === "eraser") return { ...prev, active: "eraser" };
        const pen = PEN_BY_ID[id];
        return {
          ...prev,
          active: id,
          color: id === "highlighter" ? highlighterInk : sharedInk,
          size: Math.max(3, pen.defaultSize),
          opacity: pen.defaultOpacity,
        };
      });
    },
    [highlighterInk, sharedInk]
  );

  const handleToolChange = useCallback((patch: Partial<ToolState>) => {
    setToolState((prev) => {
      const next = { ...prev, ...patch };
      if (patch.color !== undefined) {
        if (next.active === "highlighter") setHighlighterInk(patch.color);
        else setSharedInk(patch.color);
      }
      return next;
    });
  }, []);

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

  // Export SVG & Full Board PNG (including all Excalidraw shapes, pages, images, PDFs & Drawesome strokes!)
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
    setShowMobileSheet(false);
    showToast("Exported Drawesome SVG");
  };

  const handleExportFullPng = async () => {
    setShowExportMenu(false);
    setShowMobileSheet(false);
    showToast("Rendering board PNG...");
    try {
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
      for (const sh of activeShapes) {
        const b = getShapeWorldBounds(sh);
        minX = Math.min(minX, b.minX);
        minY = Math.min(minY, b.minY);
        maxX = Math.max(maxX, b.maxX);
        maxY = Math.max(maxY, b.maxY);
      }
      for (const s of drawing.strokes) {
        if (Array.isArray(s.points)) {
          for (const p of s.points) {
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

      ctx.fillStyle = isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.14)";
      const dotGap = 24;
      for (let gx = (dotGap - (minX % dotGap)) % dotGap; gx < cropW; gx += dotGap) {
        for (let gy = (dotGap - (minY % dotGap)) % dotGap; gy < cropH; gy += dotGap) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 1. Items (Pages, Images, PDFs)
      const sortedItems = [...activeBoard.items].sort((a, b) => a.zIndex - b.zIndex);
      for (const item of sortedItems) {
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
            img.crossOrigin = "anonymous";
            img.onload = () => {
              ctx.drawImage(img, ix, iy, item.width, item.height);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = item.src!;
          });
        }
      }

      // 2. Excalidraw Shapes, Arrows, Sticky Notes, Frames & Text
      const sortedShapes = [...activeShapes].sort((a, b) => a.zIndex - b.zIndex);
      for (const sh of sortedShapes) {
        drawShapeToCanvas2D(ctx, sh, minX, minY);
      }

      // 3. Drawesome Freehand Strokes
      if (drawing.strokes.length > 0) {
        const rawSvg = toSvg(drawing.strokes, WORLD_WIDTH, WORLD_HEIGHT, null);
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
        showToast("Full Board PNG downloaded");
      }, "image/png");
    } catch (err) {
      console.error("Export error:", err);
      showToast("Failed to export PNG");
    }
  };

  // Folder & Board CRUD
  const handleCreateFolder = (name: string, color: string) => {
    const newFolder = { id: uid("folder"), name, color, createdAt: Date.now() };
    setWorkspace((prev) => ({
      ...prev,
      folders: [...prev.folders, newFolder],
      activeFolderId: newFolder.id,
    }));
    scheduleCloudPush(80);
    showToast(`Created folder "${name}"`);
  };

  const handleRenameFolder = (folderId: string, name: string) => {
    setWorkspace((prev) => ({
      ...prev,
      folders: prev.folders.map((f) => (f.id === folderId ? { ...f, name } : f)),
    }));
    scheduleCloudPush(120);
  };

  const handleDeleteFolder = (folderId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      folders: prev.folders.filter((f) => f.id !== folderId),
      boards: prev.boards.map((b) =>
        b.folderId === folderId ? { ...b, folderId: null } : b
      ),
      activeFolderId: prev.activeFolderId === folderId ? null : prev.activeFolderId,
    }));
    scheduleCloudPush(80, { clearFolderId: folderId });
    showToast("Folder deleted");
  };

  const handleCreateBoard = (folderId: string | null) => {
    const count = workspace.boards.length + 1;
    const newBoard = createStarterBoard(`Canvas ${count}`, folderId);
    setWorkspace((prev) => ({
      ...prev,
      boards: [newBoard, ...prev.boards],
      activeBoardId: newBoard.id,
    }));
    scheduleCloudPush(100);
    showToast(`Created "${newBoard.title}"`);
  };

  const handleRenameBoard = (boardId: string, title: string) => {
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) =>
        b.id === boardId ? { ...b, title, updatedAt: Date.now() } : b
      ),
    }));
    scheduleCloudPush(300);
  };

  const handleMoveBoard = (boardId: string, folderId: string | null) => {
    setWorkspace((prev) => ({
      ...prev,
      boards: prev.boards.map((b) =>
        b.id === boardId ? { ...b, folderId, updatedAt: Date.now() } : b
      ),
    }));
    scheduleCloudPush(100);
    showToast("Moved canvas");
  };

  const handleDuplicateBoard = (boardId: string) => {
    const src = workspace.boards.find((b) => b.id === boardId);
    if (!src) return;
    const now = Date.now();
    const items = removeAutomaticCanvasPages(src).items.map((item) => {
      const id = uid(item.type);
      return { ...item, id };
    });
    const copy: MinecraftBoard = {
      ...src,
      id: uid("board"),
      title: `${src.title} (Copy)`,
      items,
      canvasStyleItemId: undefined,
      shapes: (src.shapes || []).map((sh) => ({ ...sh, id: uid("shape") })),
      strokes: [...src.strokes],
      createdAt: now,
      updatedAt: now,
    };
    setWorkspace((prev) => ({
      ...prev,
      boards: [copy, ...prev.boards],
      activeBoardId: copy.id,
    }));
    scheduleCloudPush(100);
    showToast(`Duplicated "${src.title}"`);
  };

  const handleDeleteBoard = (boardId: string) => {
    if (workspace.boards.length <= 1) return;
    setWorkspace((prev) => {
      const remaining = prev.boards.filter((b) => b.id !== boardId);
      const nextActive =
        prev.activeBoardId === boardId ? remaining[0].id : prev.activeBoardId;
      return { ...prev, boards: remaining, activeBoardId: nextActive };
    });
    scheduleCloudPush(80, { deleteBoardId: boardId });
    showToast("Canvas deleted");
  };

  // Item actions
  const handleDeleteItem = (itemId: string) => {
    updateActiveBoard((board) => {
      const nextBoard = {
        ...board,
        items: board.items.filter((item) => item.id !== itemId),
      };
      if (board.canvasStyleItemId === itemId) {
        nextBoard.canvasStyleItemId = undefined;
      }
      return nextBoard;
    }, 80);
    if (selectedItemId === itemId) setSelectedItemId(null);
    if (editingPageStyleId === itemId) setEditingPageStyleId(null);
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
    updateActiveBoard((b) => ({ ...b, items: [...b.items, copy] }), 80);
    setSelectedItemId(copy.id);
  };

  const handleToggleLockItem = (itemId: string) => {
    updateActiveBoard(
      (b) => ({
        ...b,
        items: b.items.map((it) =>
          it.id === itemId ? { ...it, locked: !it.locked } : it
        ),
      }),
      80
    );
  };

  const handleBringToFrontItem = (itemId: string) => {
    const maxZ = activeBoard.items.reduce((m, it) => Math.max(m, it.zIndex), 0);
    updateActiveBoard(
      (b) => ({
        ...b,
        items: b.items.map((it) => (it.id === itemId ? { ...it, zIndex: maxZ + 1 } : it)),
      }),
      80
    );
  };

  // Command Palette actions list
  const commandItems: CommandItem[] = useMemo(
    () => [
      { id: "tool-select", label: "Select & Arrange Tool", shortcut: "V", category: "Tools", onRun: () => setActiveTool("select") },
      { id: "tool-draw", label: "Drawesome Pen Tool", shortcut: "D", category: "Tools", onRun: () => setActiveTool("draw") },
      { id: "tool-rect", label: "Rectangle Shape", shortcut: "R", category: "Shapes", onRun: () => setActiveTool("rectangle") },
      { id: "tool-diamond", label: "Diamond Shape", shortcut: "M", category: "Shapes", onRun: () => setActiveTool("diamond") },
      { id: "tool-ellipse", label: "Ellipse / Circle", shortcut: "O", category: "Shapes", onRun: () => setActiveTool("ellipse") },
      { id: "tool-arrow", label: "Arrow Connector", shortcut: "A", category: "Shapes", onRun: () => setActiveTool("arrow") },
      { id: "tool-line", label: "Straight Line", shortcut: "L", category: "Shapes", onRun: () => setActiveTool("line") },
      { id: "tool-text", label: "Text Box (Hand / Sans / Code)", shortcut: "T", category: "Shapes", onRun: () => setActiveTool("text") },
      { id: "tool-sticky", label: "Add Sticky Note", shortcut: "N", category: "Shapes", onRun: () => setActiveTool("sticky") },
      { id: "tool-frame", label: "Add Named Frame", shortcut: "F", category: "Shapes", onRun: () => setActiveTool("frame") },
      { id: "tool-laser", label: "Laser Pointer (Presentation)", shortcut: "K", category: "Tools", onRun: () => setActiveTool("laser") },
      { id: "toggle-wheel", label: toolUiMode === "wheel" ? "Switch to Drawesome Bar" : "Switch to Concepts Radial & COPIC Wheel", category: "View", onRun: () => setToolUiMode((m) => (m === "bar" ? "wheel" : "bar")) },
      { id: "toggle-grid", label: snapToGrid ? "Disable Snap to Grid" : "Enable Snap to Grid (16px)", shortcut: "G", category: "Canvas", onRun: () => setSnapToGrid((v) => !v) },
      { id: "toggle-minimap", label: showMinimap ? "Hide Minimap" : "Show Canvas Minimap", category: "View", onRun: () => setShowMinimap((v) => !v) },
      { id: "toggle-zen", label: zenMode ? "Exit Zen Mode" : "Enter Zen Mode (Distraction-Free)", shortcut: "Alt+Z", category: "View", onRun: () => setZenMode((v) => !v) },
      { id: "fit-view", label: "Zoom to Fit All Content", category: "View", onRun: () => centerViewportOnContent(activeBoard.items, activeShapes) },
      { id: "add-page", label: "Insert Blank A4 Page", category: "Insert", onRun: () => handleAddPage("a4-portrait") },
      { id: "import-img", label: "Import Image from Device", category: "Insert", onRun: () => imageInputRef.current?.click() },
      { id: "import-pdf", label: "Import Multi-Page PDF", category: "Insert", onRun: () => pdfInputRef.current?.click() },
      { id: "export-png", label: "Export Full Board as PNG", category: "Export", onRun: handleExportFullPng },
      { id: "export-svg", label: "Export Strokes as SVG", category: "Export", onRun: handleExportSvg },
      { id: "export-json", label: "Save Scene (.minecraft.json)", category: "File", onRun: handleExportSceneJson },
      { id: "import-json", label: "Load Scene (.minecraft.json)", category: "File", onRun: () => jsonImportRef.current?.click() },
    ],
    [
      toolUiMode,
      snapToGrid,
      showMinimap,
      zenMode,
      activeBoard.items,
      activeShapes,
      centerViewportOnContent,
      handleAddPage,
    ]
  );

  // Canvas background style
  const dotSpacing = Math.max(10, (snapToGrid ? GRID_STEP : 24) * viewport.zoom);
  const dotRadius = Math.max(0.85, Math.min(2.2, 1.25 * viewport.zoom));
  const dotColor = isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.16)";
  const canvasBgColor = isDark ? "#0e0e11" : "#f6f6f8";

  const drawActive = activeTool === "draw" && !spacePressed && !isPinching;
  const showInspector =
    !zenMode &&
    !sidebarOpen &&
    !isShortLandscape &&
    (isShapeTool(activeTool) || selectedPrimaryShape !== null);

  const cursorClass =
    spacePressed || activeTool === "pan"
      ? "cursor-grab active:cursor-grabbing"
      : activeTool === "select"
      ? "cursor-default"
      : "cursor-crosshair";

  const topBarClass = isDark
    ? "bg-[#151518]/92 border-white/10 text-white"
    : "bg-white/92 border-black/[0.08] text-[#1a1a1a]";
  const pillBtnClass = isDark
    ? "hover:bg-white/10 text-white/85"
    : "hover:bg-black/[0.05] text-[#333]";

  return (
    <div
      className={`fixed inset-0 w-screen h-[100dvh] overflow-hidden select-none ${
        isDark ? "text-white" : "text-[#1a1a1a]"
      }`}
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
      {/* Hidden native inputs */}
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
      <input
        ref={jsonImportRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImportSceneJson(f);
          e.target.value = "";
        }}
      />

      {/* ZEN MODE EXIT PILL */}
      {zenMode && (
        <button
          type="button"
          onClick={() => setZenMode(false)}
          className={`fixed top-3 right-3 z-[80] px-3 py-1.5 rounded-full border text-[12px] font-semibold backdrop-blur-xl shadow-lg cursor-pointer ${topBarClass}`}
        >
          Exit Zen (Esc)
        </button>
      )}

      {/* TOP FLOATING HEADER BAR */}
      {!zenMode && (
        <header className="fixed top-2.5 left-2.5 right-2.5 z-[50] flex items-center justify-between gap-2 pointer-events-none">
          {/* Left Cluster: Back + Folders + Live Sync */}
          <div
            className={`pointer-events-auto flex items-center gap-1 px-1.5 py-1 rounded-full border backdrop-blur-xl shadow-lg shrink-0 ${topBarClass}`}
          >
            <button
              type="button"
              onClick={onBack}
              title="Back to Portfolio"
              className={`h-8 px-2 rounded-full flex items-center gap-1 text-[12.5px] font-semibold transition-colors cursor-pointer shrink-0 ${pillBtnClass}`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path
                  d="M15 18l-6-6 6-6"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span
                style={{ fontFamily: "'Inclusive Sans', sans-serif" }}
                className="text-[14.5px] font-bold tracking-tight"
              >
                2x<span className="text-[#ff5100]">.</span>
              </span>
            </button>

            <div className={`w-px h-4 ${isDark ? "bg-white/15" : "bg-black/10"}`} />

            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              title="Folders & Canvases"
              className={`h-8 px-2 rounded-full flex items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer shrink-0 ${
                sidebarOpen ? "bg-[#ff5100] text-white" : pillBtnClass
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path
                  d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                />
              </svg>
              <span className="hidden xl:inline">Folders</span>
            </button>

            {/* Live Cloud Sync Badge */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSyncPopover((v) => !v)}
                title="Real-time Web Sync Status"
                className={`h-7 px-2 rounded-full flex items-center gap-1.5 text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
                  syncStatus === "live"
                    ? isDark
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-emerald-50 text-emerald-700"
                    : syncStatus === "syncing" || syncStatus === "connecting"
                    ? isDark
                      ? "bg-amber-500/15 text-amber-300"
                      : "bg-amber-50 text-amber-700"
                    : isDark
                    ? "bg-white/10 text-white/60"
                    : "bg-black/5 text-black/50"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    syncStatus === "live"
                      ? "bg-emerald-500 animate-pulse"
                      : syncStatus === "syncing" || syncStatus === "connecting"
                      ? "bg-amber-500 animate-ping"
                      : "bg-gray-400"
                  }`}
                />
                <span className="hidden sm:inline">
                  {syncStatus === "live"
                    ? "Live"
                    : syncStatus === "syncing"
                    ? "Sync"
                    : syncStatus === "connecting"
                    ? "..."
                    : "Offline"}
                </span>
              </button>

              <AnimatePresence>
                {showSyncPopover && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.14 }}
                    className={`absolute left-0 top-[calc(100%+10px)] w-[250px] rounded-2xl border p-3 shadow-2xl backdrop-blur-xl z-50 ${
                      isDark
                        ? "bg-[#1a1a1e]/95 border-white/10 text-white"
                        : "bg-white/95 border-black/10 text-[#1a1a1a]"
                    }`}
                  >
                    <p className="text-[12.5px] font-semibold">Real-Time Cloud Sync</p>
                    <p className="text-[11.5px] opacity-65 mt-1 leading-relaxed">
                      Drawings, Excalidraw shapes, pages, phone captures, and PDFs sync live between
                      phone & computer.
                    </p>
                    {lastSyncedAt && (
                      <p className="text-[10.5px] opacity-50 mt-1.5">
                        Synced: {new Date(lastSyncedAt).toLocaleTimeString()}
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 mt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(window.location.href);
                          showToast("Copied link!");
                          setShowSyncPopover(false);
                        }}
                        className="flex-1 py-1.5 px-2.5 rounded-xl bg-[#ff5100] hover:bg-[#e54800] text-white text-[11.5px] font-semibold cursor-pointer"
                      >
                        Copy Link
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          syncActiveBoardToCloud();
                          setShowSyncPopover(false);
                        }}
                        className={`py-1.5 px-2.5 rounded-xl text-[11.5px] font-medium cursor-pointer ${
                          isDark ? "bg-white/10" : "bg-black/5"
                        }`}
                      >
                        Sync
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Center Cluster (Desktop): Full Excalidraw Tool Dock */}
          <div className="hidden md:flex justify-center min-w-0">
            <ExcalidrawToolBar
              activeTool={activeTool}
              isDark={isDark}
              snapToGrid={snapToGrid}
              showMinimap={showMinimap}
              onSelectTool={(t) => {
                setActiveTool(t);
                setEditingShapeId(null);
              }}
              onToggleGrid={() => {
                setSnapToGrid((v) => {
                  showToast(!v ? "Snap to Grid ON (16px)" : "Snap to Grid OFF");
                  return !v;
                });
              }}
              onToggleMinimap={() => setShowMinimap((v) => !v)}
              onToggleZen={() => setZenMode(true)}
              onOpenCommandPalette={() => setShowCommandPalette(true)}
            />
          </div>

          {/* Right Cluster (Mobile): Quick Camera + Add Sheet */}
          <div
            className={`pointer-events-auto flex md:hidden items-center gap-1 px-1.5 py-1 rounded-full border backdrop-blur-xl shadow-lg shrink-0 ${topBarClass}`}
          >
            <button
              type="button"
              onClick={() => phoneCameraInputRef.current?.click()}
              title="Phone Camera Capture"
              className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${pillBtnClass}`}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                <path
                  d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                />
                <circle cx="12" cy="13" r="4" stroke="currentColor" strokeWidth="1.9" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setShowMobileSheet(true)}
              className="h-8 px-3 rounded-full bg-[#ff5100] text-white text-[12px] font-semibold cursor-pointer active:scale-95 transition-transform"
            >
              + Add
            </button>
          </div>

          {/* Right Cluster (Desktop): Canvas, Camera, Image, PDF, Theme, Export */}
          <div
            className={`pointer-events-auto hidden md:flex items-center gap-0.5 px-1.5 py-1 rounded-full border backdrop-blur-xl shadow-lg shrink-0 ${topBarClass}`}
          >
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowPageMenu((v) => !v);
                  setShowExportMenu(false);
                }}
                className={`h-8 px-2 rounded-full flex items-center gap-1 text-[12px] font-medium cursor-pointer ${
                  showPageMenu ? "bg-[#ff5100] text-white" : pillBtnClass
                }`}
                title="Canvas Style and Pages"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                    stroke="currentColor"
                    strokeWidth="1.9"
                  />
                  <path
                    d="M14 2v6h6M12 18v-6M9 15h6"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="hidden xl:inline">Canvas</span>
              </button>

              <AnimatePresence>
                {showPageMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    className={`absolute right-0 top-[calc(100%+10px)] w-[252px] rounded-2xl border p-1.5 shadow-2xl backdrop-blur-xl z-50 ${
                      isDark
                        ? "bg-[#1a1a1e]/95 border-white/10 text-white"
                        : "bg-white/95 border-black/10 text-[#1a1a1a]"
                    }`}
                  >
                    <p className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider opacity-50">
                      Canvas Style
                    </p>
                    {CANVAS_STYLE_OPTIONS.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        aria-pressed={activeCanvasStyle === style.id}
                        onClick={() => handleCanvasStyleChange(style.id)}
                        className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between text-left cursor-pointer ${
                          activeCanvasStyle === style.id
                            ? "bg-[#ff5100]/10 text-[#ff5100]"
                            : isDark
                            ? "hover:bg-white/10"
                            : "hover:bg-black/[0.04]"
                        }`}
                      >
                        <span className="text-[12.5px] font-medium">{style.label}</span>
                        <span className="text-[11px] opacity-55">{style.description}</span>
                      </button>
                    ))}
                    <div className="my-1 border-t border-current/10" />
                    <p className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider opacity-50">
                      Insert Page
                    </p>
                    {PAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleAddPage(preset.id)}
                        className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between text-left cursor-pointer ${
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

            <button
              type="button"
              onClick={() => setShowCameraModal(true)}
              title="Camera Capture"
              className={`h-8 w-8 rounded-full flex items-center justify-center cursor-pointer ${pillBtnClass}`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path
                  d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                />
                <circle cx="12" cy="13" r="4" stroke="currentColor" strokeWidth="1.9" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              title="Import Image"
              className={`h-8 w-8 rounded-full flex items-center justify-center cursor-pointer ${pillBtnClass}`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.9" />
                <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
                <path d="M21 15l-5-5L5 21" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => pdfInputRef.current?.click()}
              title="Import PDF"
              className={`h-8 px-2 rounded-full flex items-center gap-1 text-[12px] font-medium cursor-pointer ${pillBtnClass}`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="1.9" />
                <path d="M14 2v6h6M8 15h8M8 11h3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
              <span className="hidden xl:inline">PDF</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setWorkspace((prev) => ({
                  ...prev,
                  theme: prev.theme === "dark" ? "light" : "dark",
                }))
              }
              title="Toggle Light / Dark Canvas"
              className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${pillBtnClass}`}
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

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowExportMenu((v) => !v);
                  setShowPageMenu(false);
                }}
                className="h-8 px-2.5 rounded-full bg-[#1a1a1a] hover:bg-[#333] text-white text-[12px] font-medium flex items-center gap-1 cursor-pointer"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="hidden lg:inline">Export</span>
              </button>

              <AnimatePresence>
                {showExportMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    className={`absolute right-0 top-[calc(100%+10px)] w-[224px] rounded-2xl border p-1.5 shadow-2xl backdrop-blur-xl z-50 ${
                      isDark
                        ? "bg-[#1a1a1e]/95 border-white/10 text-white"
                        : "bg-white/95 border-black/10 text-[#1a1a1a]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={handleExportFullPng}
                      className={`w-full px-3 py-2 rounded-xl text-left text-[12.5px] font-medium cursor-pointer ${
                        isDark ? "hover:bg-white/10" : "hover:bg-black/[0.04]"
                      }`}
                    >
                      Export Full Board (PNG)
                      <span className="block text-[10.5px] opacity-55">
                        Pages, shapes, PDFs & strokes
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportSvg}
                      className={`w-full px-3 py-2 rounded-xl text-left text-[12.5px] font-medium cursor-pointer ${
                        isDark ? "hover:bg-white/10" : "hover:bg-black/[0.04]"
                      }`}
                    >
                      Export Strokes (SVG)
                      <span className="block text-[10.5px] opacity-55">Vector strokes</span>
                    </button>
                    <div className="my-1 border-t border-current/10" />
                    <button
                      type="button"
                      onClick={handleExportSceneJson}
                      className={`w-full px-3 py-2 rounded-xl text-left text-[12.5px] font-medium cursor-pointer ${
                        isDark ? "hover:bg-white/10" : "hover:bg-black/[0.04]"
                      }`}
                    >
                      Save Scene (.json)
                      <span className="block text-[10.5px] opacity-55">Portable backup file</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowExportMenu(false);
                        jsonImportRef.current?.click();
                      }}
                      className={`w-full px-3 py-2 rounded-xl text-left text-[12.5px] font-medium cursor-pointer ${
                        isDark ? "hover:bg-white/10" : "hover:bg-black/[0.04]"
                      }`}
                    >
                      Load Scene (.json)
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>
      )}

      {/* Mobile Scrollable Excalidraw Tool Bar (directly below header on < md screens) */}
      {!zenMode && (
        <div className="md:hidden fixed top-[56px] left-1/2 -translate-x-1/2 z-[50] max-w-[96vw]">
          <ExcalidrawToolBar
            activeTool={activeTool}
            isDark={isDark}
            snapToGrid={snapToGrid}
            showMinimap={showMinimap}
            onSelectTool={(t) => {
              setActiveTool(t);
              setEditingShapeId(null);
            }}
            onToggleGrid={() => setSnapToGrid((v) => !v)}
            onToggleMinimap={() => setShowMinimap((v) => !v)}
            onToggleZen={() => setZenMode(true)}
            onOpenCommandPalette={() => setShowCommandPalette(true)}
          />
        </div>
      )}

      {/* EXCALIDRAW STYLE INSPECTOR PANEL (Left Floating Card) */}
      <ExcalidrawStylePanel
        visible={showInspector}
        isDark={isDark}
        selectedShape={selectedPrimaryShape}
        styleConfig={shapeStyle}
        onChangeStyle={(patch) => setShapeStyle((prev) => ({ ...prev, ...patch }))}
        onUpdateShape={(patch) => {
          if (selectedShapeIds.length === 0) return;
          const sel = new Set(selectedShapeIds);
          mutateShapes((list) =>
            list.map((s) => (sel.has(s.id) ? { ...s, ...patch } : s))
          );
        }}
        onLayerAction={handleShapeLayerAction}
        onDuplicate={handleDuplicateSelectedShapes}
        onToggleLock={() => {
          if (selectedShapeIds.length === 0) return;
          const sel = new Set(selectedShapeIds);
          mutateShapes((list) =>
            list.map((s) => (sel.has(s.id) ? { ...s, locked: !s.locked } : s))
          );
        }}
        onDelete={handleDeleteSelectedShapes}
      />

      {/* MOBILE BOTTOM ACTION SHEET (+ Add) */}
      <AnimatePresence>
        {showMobileSheet && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMobileSheet(false)}
              className="fixed inset-0 z-[95] bg-black/40 backdrop-blur-xs md:hidden"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 420, damping: 36 }}
              className={`fixed bottom-0 left-0 right-0 z-[100] max-h-[85vh] overflow-y-auto rounded-t-[28px] border-t p-5 pb-8 shadow-2xl md:hidden ${
                isDark
                  ? "bg-[#16161a] border-white/10 text-white"
                  : "bg-white border-black/10 text-[#1a1a1a]"
              }`}
            >
              <div className="w-10 h-1 rounded-full bg-current/20 mx-auto mb-4" />
              <p className="text-[14px] font-bold mb-3">Insert & File</p>
              <p className="text-[10.5px] font-semibold uppercase tracking-wider opacity-50 mb-2">
                Canvas Style
              </p>
              <div className="grid grid-cols-3 gap-1.5 mb-4">
                {CANVAS_STYLE_OPTIONS.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    aria-pressed={activeCanvasStyle === style.id}
                    onClick={() => handleCanvasStyleChange(style.id)}
                    className={`min-w-0 px-2 py-2 rounded-xl text-left cursor-pointer ${
                      activeCanvasStyle === style.id
                        ? "bg-[#ff5100]/10 text-[#ff5100]"
                        : isDark
                        ? "bg-white/8"
                        : "bg-[#f4f4f6]"
                    }`}
                  >
                    <span className="block truncate text-[11px] font-semibold">
                      {style.label}
                    </span>
                    <span className="block truncate text-[9px] opacity-60">
                      {style.description}
                    </span>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2.5 mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileSheet(false);
                    phoneCameraInputRef.current?.click();
                  }}
                  className="p-3 rounded-2xl bg-[#ff5100]/10 text-[#ff5100] font-semibold text-[13px] text-left cursor-pointer"
                >
                  Phone Camera
                  <span className="block text-[11px] font-normal opacity-75">Snap & sync live</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileSheet(false);
                    imageInputRef.current?.click();
                  }}
                  className={`p-3 rounded-2xl font-semibold text-[13px] text-left cursor-pointer ${
                    isDark ? "bg-white/8" : "bg-[#f4f4f6]"
                  }`}
                >
                  Import Image
                  <span className="block text-[11px] font-normal opacity-60">From device</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileSheet(false);
                    pdfInputRef.current?.click();
                  }}
                  className={`p-3 rounded-2xl font-semibold text-[13px] text-left cursor-pointer ${
                    isDark ? "bg-white/8" : "bg-[#f4f4f6]"
                  }`}
                >
                  Import PDF
                  <span className="block text-[11px] font-normal opacity-60">Unpack pages</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPage("a4-portrait")}
                  className={`p-3 rounded-2xl font-semibold text-[13px] text-left cursor-pointer ${
                    isDark ? "bg-white/8" : "bg-[#f4f4f6]"
                  }`}
                >
                  Add Page
                  <span className="block text-[11px] font-normal opacity-60">A4 Portrait</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {PAGE_PRESETS.slice(1).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleAddPage(preset.id)}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer ${
                      isDark ? "bg-white/10" : "bg-[#f4f4f6]"
                    }`}
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-current/10">
                <button
                  type="button"
                  onClick={() => {
                    setWorkspace((prev) => ({
                      ...prev,
                      theme: prev.theme === "dark" ? "light" : "dark",
                    }));
                    setShowMobileSheet(false);
                  }}
                  className={`py-2.5 rounded-xl text-[12px] font-medium cursor-pointer ${
                    isDark ? "bg-white/10" : "bg-[#f4f4f6]"
                  }`}
                >
                  {isDark ? "Light" : "Dark"}
                </button>
                <button
                  type="button"
                  onClick={handleExportFullPng}
                  className="py-2.5 rounded-xl bg-[#1a1a1a] text-white text-[12px] font-medium cursor-pointer"
                >
                  Export PNG
                </button>
                <button
                  type="button"
                  onClick={handleExportSceneJson}
                  className={`py-2.5 rounded-xl text-[12px] font-medium cursor-pointer ${
                    isDark ? "bg-white/10" : "bg-[#f4f4f6]"
                  }`}
                >
                  Save JSON
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* FOLDERS & CANVASES SIDEBAR */}
      {!zenMode && (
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
      )}

      {/* INFINITE DOTTED CANVAS VIEWPORT — ISOLATED STACKING CONTEXT */}
      <div
        ref={viewportContainerRef}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerUp}
        onPointerCancel={handleViewportPointerUp}
        className={`relative w-full h-full overflow-hidden touch-none ${cursorClass}`}
        style={{
          zIndex: 1,
          isolation: "isolate",
          backgroundColor: canvasBgColor,
          backgroundImage: `radial-gradient(${dotColor} ${dotRadius}px, transparent ${dotRadius}px)`,
          backgroundSize: `${dotSpacing}px ${dotSpacing}px`,
          backgroundPosition: `${viewport.x}px ${viewport.y}px`,
        }}
      >
        {/* 1. CANVAS ITEMS LAYER (Pages, Images, Camera Captures, PDFs) */}
        {activeCanvasItems.map((item) => {
          const isSelected = selectedItemId === item.id && activeTool === "select";
          const screenX = item.x * viewport.zoom + viewport.x;
          const screenY = item.y * viewport.zoom + viewport.y;
          const screenW = item.width * viewport.zoom;
          const screenH = item.height * viewport.zoom;

          return (
            <div
              key={item.id}
              onPointerDown={(e) => startItemDrag(e, item, "move")}
              style={{
                position: "absolute",
                left: screenX,
                top: screenY,
                width: screenW,
                height: screenH,
                zIndex: Math.min(170, Math.max(1, item.zIndex)),
                pointerEvents:
                  activeTool === "select" && !spacePressed ? "auto" : "none",
              }}
              className={`group rounded-[10px] transition-shadow ${
                item.type === "page"
                  ? "shadow-[0_10px_36px_rgba(0,0,0,0.09)] border border-black/[0.08]"
                  : "shadow-[0_8px_28px_rgba(0,0,0,0.12)] border border-black/[0.08] bg-white"
              } ${
                isSelected
                  ? "ring-2 ring-[#ff5100] ring-offset-2 ring-offset-transparent"
                  : activeTool === "select"
                  ? "hover:ring-2 hover:ring-[#ff5100]/45 cursor-move"
                  : ""
              }`}
            >
              {item.type === "page" ? (
                <div
                  className="w-full h-full rounded-[9px] overflow-hidden"
                  style={getPageBackgroundStyle(
                    item.pagePattern,
                    item.pageColor || "#ffffff",
                    viewport.zoom
                  )}
                />
              ) : (
                <img
                  src={item.src}
                  alt={item.title}
                  draggable={false}
                  className="w-full h-full object-contain rounded-[9px] bg-white select-none pointer-events-none"
                />
              )}

              {isSelected && !item.locked && (
                <div
                  onPointerDown={(e) => startItemDrag(e, item, "resize")}
                  title="Drag to resize"
                  className="absolute -right-3 -bottom-3 w-6 h-6 rounded-full bg-[#ff5100] border-2 border-white shadow-md cursor-nwse-resize"
                />
              )}
            </div>
          );
        })}

        {/* 1B. EXCALIDRAW VECTOR SHAPES, STICKY NOTES, FRAMES, TEXT & LASER POINTER */}
        <CanvasShapesLayer
          shapes={activeShapes}
          draftShape={draftShape}
          viewport={viewport}
          isDark={isDark}
          interactive={activeTool === "select" && !spacePressed}
          selectedShapeIds={selectedShapeIds}
          editingShapeId={editingShapeId}
          laserTrail={laserTrail}
          onPointerDownShape={handlePointerDownShape}
          onStartResizeShape={handleStartResizeShape}
          onDoubleClickShape={(shape) => {
            if (shape.type === "line" || shape.type === "arrow") return;
            setActiveTool("select");
            setSelectedShapeIds([shape.id]);
            setEditingShapeId(shape.id);
          }}
          onChangeShapeText={(shapeId, text) => {
            mutateShapes(
              (list) => list.map((s) => (s.id === shapeId ? { ...s, text } : s)),
              false,
              280
            );
          }}
          onFinishEditingText={() => {
            setEditingShapeId(null);
            scheduleCloudPush(80);
          }}
        />

        {/* 2. DRAWESOME FREEHAND VECTOR SVG SURFACE + LIVE STROKE STREAMING */}
        <div
          className="sd"
          onPointerDownCapture={(e) => {
            if (!drawActive) return;
            isPointerDrawingRef.current = true;
            const w = clientToWorld(e.clientX, e.clientY);
            const pt: Point = [w.x, w.y, e.pressure || 0.5];
            const isEraser = toolState.active === "eraser";
            const penId: PenId = toolState.active === "eraser" ? "pen" : toolState.active;
            activeLiveStrokeRef.current = {
              pen: penId,
              color: isEraser ? "#ffffff" : toolState.color,
              size: isEraser ? toolState.eraserSize : toolState.size,
              opacity: isEraser ? 0.65 : toolState.opacity,
              erase: isEraser,
              points: [pt],
            };
            lastLivePushAtRef.current = Date.now();
            pushLiveStroke(activeBoard.id, activeLiveStrokeRef.current);
          }}
          onPointerMoveCapture={(e) => {
            if (!isPointerDrawingRef.current || !activeLiveStrokeRef.current) return;
            const w = clientToWorld(e.clientX, e.clientY);
            const pts = activeLiveStrokeRef.current.points;
            const last = pts[pts.length - 1];
            if (last && Math.hypot(w.x - last[0], w.y - last[1]) < 1.5) return;
            pts.push([w.x, w.y, e.pressure || 0.5]);

            const now = Date.now();
            if (now - lastLivePushAtRef.current >= LIVE_STREAM_THROTTLE_MS) {
              lastLivePushAtRef.current = now;
              pushLiveStroke(activeBoard.id, activeLiveStrokeRef.current);
            }
          }}
          onPointerUpCapture={() => {
            isPointerDrawingRef.current = false;
            if (activeLiveStrokeRef.current) {
              activeLiveStrokeRef.current = null;
              pushLiveStroke(activeBoard.id, null);
            }
            flushPendingRemote();
          }}
          onPointerCancelCapture={() => {
            isPointerDrawingRef.current = false;
            if (activeLiveStrokeRef.current) {
              activeLiveStrokeRef.current = null;
              pushLiveStroke(activeBoard.id, null);
            }
            flushPendingRemote();
          }}
          style={{
            position: "absolute",
            left: viewport.x,
            top: viewport.y,
            width: WORLD_WIDTH * viewport.zoom,
            height: WORLD_HEIGHT * viewport.zoom,
            zIndex: 300,
            pointerEvents: drawActive ? "auto" : "none",
            touchAction: "none",
          }}
        >
          <DrawSurface
            key={surfaceResetKey}
            drawing={drawing}
            board={{ w: WORLD_WIDTH, h: WORLD_HEIGHT }}
            background="rgba(0, 0, 0, 0.001)"
            tool={surfaceTool}
            disabled={!drawActive}
            showBrushCursor={drawActive && !isNarrow}
            style={{
              width: "100%",
              height: "100%",
              position: "absolute",
              inset: 0,
              pointerEvents: drawActive ? "all" : "none",
              touchAction: "none",
              shapeRendering: "geometricPrecision",
            }}
          />
        </div>

        {/* 2B. RUNTIME LIVE REMOTE STROKES OVERLAY */}
        {liveRemoteStrokes.length > 0 && (
          <svg
            viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
            style={{
              position: "absolute",
              left: viewport.x,
              top: viewport.y,
              width: WORLD_WIDTH * viewport.zoom,
              height: WORLD_HEIGHT * viewport.zoom,
              zIndex: 310,
              pointerEvents: "none",
              shapeRendering: "geometricPrecision",
            }}
          >
            {liveRemoteStrokes.map((item) => {
              const st = item.stroke;
              if (!st || !Array.isArray(st.points) || st.points.length === 0) return null;
              const penId: PenId = PEN_BY_ID[st.pen] ? st.pen : "pen";
              const d = strokePath(penId, st.size || 4, st.points, false);
              const tip = st.points[st.points.length - 1];
              const isMultiply = !st.erase && PEN_BY_ID[penId]?.blend === "multiply";
              return (
                <g key={item.clientId}>
                  {d ? (
                    <path
                      d={d}
                      fill={st.erase ? (isDark ? "#0e0e11" : "#ffffff") : st.color}
                      fillOpacity={st.erase ? 0.7 : st.opacity}
                      style={isMultiply ? { mixBlendMode: "multiply" } : undefined}
                    />
                  ) : (
                    <circle
                      cx={st.points[0][0]}
                      cy={st.points[0][1]}
                      r={strokeDotRadius(st.size || 4)}
                      fill={st.color}
                      fillOpacity={st.opacity}
                    />
                  )}
                  {tip && (
                    <g>
                      <circle cx={tip[0]} cy={tip[1]} r={Math.max(6, (st.size || 4) * 1.4)} fill="#ff5100" fillOpacity={0.22} />
                      <circle cx={tip[0]} cy={tip[1]} r={Math.max(3, (st.size || 4) * 0.65)} fill="#ff5100" />
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        )}

        {/* 3. FLOATING PAGE HEADERS, BACKGROUND CUSTOMIZER & ARRANGE CONTROLS */}
        {activeBoard.items.map((item) => {
          const screenX = item.x * viewport.zoom + viewport.x;
          const screenY = item.y * viewport.zoom + viewport.y;
          const screenW = item.width * viewport.zoom;
          const isSelected = selectedItemId === item.id && activeTool === "select";
          const isEditingBg = editingPageStyleId === item.id;

          if (screenX + screenW < -100 || screenY < -100) return null;

          return (
            <div
              key={`hdr_${item.id}`}
              style={{
                position: "absolute",
                left: screenX,
                top: screenY - 32,
                width: Math.max(screenW, 180),
                zIndex: isEditingBg ? 450 : 400,
                pointerEvents: "none",
              }}
              className="flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-1.5 pointer-events-auto">
                <span
                  className={`text-[11.5px] font-medium truncate max-w-[160px] ${
                    isDark ? "text-white/60" : "text-black/50"
                  }`}
                >
                  {item.title}
                </span>

                {item.type === "page" && (
                  <div className="relative">
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingPageStyleId((prev) =>
                          prev === item.id ? null : item.id
                        );
                      }}
                      title="Change Page Background"
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold border transition-colors cursor-pointer flex items-center gap-1 shadow-xs ${
                        isEditingBg
                          ? "bg-[#ff5100] text-white border-[#ff5100]"
                          : isDark
                          ? "bg-[#1a1a1f]/90 text-white/80 border-white/15 hover:bg-[#25252b]"
                          : "bg-white/90 text-[#444] border-black/10 hover:bg-white"
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: item.pageColor || "#ffffff" }}
                      />
                      <span>Page Style</span>
                    </button>

                    <AnimatePresence>
                      {isEditingBg && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.96 }}
                          transition={{ duration: 0.14 }}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          className={`absolute left-0 top-[calc(100%+8px)] w-[248px] rounded-2xl border p-3 shadow-2xl backdrop-blur-xl ${
                            isDark
                              ? "bg-[#1a1a1e]/95 border-white/15 text-white"
                              : "bg-white/95 border-black/10 text-[#1a1a1a]"
                          }`}
                        >
                          <p className="text-[10px] font-semibold uppercase tracking-wider opacity-50 mb-1.5">
                            Page Pattern
                          </p>
                          <div className="grid grid-cols-4 gap-1 mb-3">
                            {PAGE_PATTERNS.map((pat) => {
                              const active = (item.pagePattern || "blank") === pat.id;
                              return (
                                <button
                                  key={pat.id}
                                  type="button"
                                  onClick={() =>
                                    handleUpdatePageStyle(item.id, { pagePattern: pat.id })
                                  }
                                  className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                                    active
                                      ? "bg-[#ff5100] text-white"
                                      : isDark
                                      ? "bg-white/8 hover:bg-white/14"
                                      : "bg-black/[0.04] hover:bg-black/[0.08]"
                                  }`}
                                >
                                  {pat.label}
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex items-center justify-between mb-1.5">
                            <p className="text-[10px] font-semibold uppercase tracking-wider opacity-50">
                              Page Background
                            </p>
                            <label className="text-[10.5px] font-medium text-[#ff5100] cursor-pointer hover:underline">
                              Custom
                              <input
                                type="color"
                                value={item.pageColor || "#ffffff"}
                                onChange={(e) =>
                                  handleUpdatePageStyle(item.id, {
                                    pageColor: e.target.value,
                                  })
                                }
                                className="sr-only"
                              />
                            </label>
                          </div>
                          <div className="flex flex-wrap gap-1.5 mb-3">
                            {PAGE_BG_COLORS.map((swatch) => {
                              const selected =
                                (item.pageColor || "#ffffff").toLowerCase() ===
                                swatch.value.toLowerCase();
                              return (
                                <button
                                  key={swatch.value}
                                  type="button"
                                  title={swatch.label}
                                  onClick={() =>
                                    handleUpdatePageStyle(item.id, {
                                      pageColor: swatch.value,
                                    })
                                  }
                                  className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                                    selected
                                      ? "scale-115 ring-2 ring-[#ff5100] ring-offset-1"
                                      : "border-black/15 hover:scale-105"
                                  }`}
                                  style={{ backgroundColor: swatch.value }}
                                />
                              );
                            })}
                          </div>

                          <p className="text-[10px] font-semibold uppercase tracking-wider opacity-50 mb-1.5">
                            Page Format
                          </p>
                          <div className="grid grid-cols-2 gap-1">
                            {[
                              { label: "A4 Portrait", w: 794, h: 1123 },
                              { label: "A4 Landscape", w: 1123, h: 794 },
                              { label: "16:9 Slide", w: 1200, h: 675 },
                              { label: "Square", w: 960, h: 960 },
                            ].map((sz) => (
                              <button
                                key={sz.label}
                                type="button"
                                onClick={() =>
                                  handleUpdatePageStyle(item.id, {
                                    width: sz.w,
                                    height: sz.h,
                                  })
                                }
                                className={`py-1 px-2 rounded-lg text-[11px] font-medium cursor-pointer ${
                                  item.width === sz.w && item.height === sz.h
                                    ? "bg-[#1a1a1a] text-white"
                                    : isDark
                                    ? "bg-white/8 hover:bg-white/14"
                                    : "bg-black/[0.04] hover:bg-black/[0.08]"
                                }`}
                              >
                                {sz.label}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>

              {isSelected && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto flex items-center gap-1 px-1.5 py-1 rounded-full bg-[#141416] text-white shadow-xl border border-white/10"
                >
                  <button
                    type="button"
                    onClick={() => handleBringToFrontItem(item.id)}
                    className="px-2 py-0.5 rounded-full text-[11px] hover:bg-white/15 cursor-pointer"
                  >
                    Front
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateItem(item)}
                    className="px-2 py-0.5 rounded-full text-[11px] hover:bg-white/15 cursor-pointer"
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleLockItem(item.id)}
                    className="px-2 py-0.5 rounded-full text-[11px] hover:bg-white/15 cursor-pointer"
                  >
                    {item.locked ? "Unlock" : "Lock"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    className="px-2 py-0.5 rounded-full text-[11px] text-red-400 hover:bg-red-500/20 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* DRAWESOME BAR OR CONCEPTS RADIAL + COPIC WHEEL (Visible in Draw mode or whenever not in Zen) */}
      {!zenMode &&
        (toolUiMode === "wheel" ? (
          <ConceptsWheel
            toolState={toolState}
            inkFor={inkFor}
            isDark={isDark}
            isCompact={isCompact}
            canUndo={drawing.canUndo}
            canRedo={drawing.canRedo}
            onSelect={handleSelectDrawesomeTool}
            onChange={handleToolChange}
            onUndo={drawing.undo}
            onRedo={drawing.redo}
            onSwitchToBar={() => setToolUiMode("bar")}
          />
        ) : (
          <DraggableDrawesomeDock
            toolState={toolState}
            inkFor={inkFor}
            pens={activePens}
            isCompact={isCompact}
            isShortLandscape={isShortLandscape}
            theme={workspace.theme}
            shortcuts={activeTool === "draw"}
            collapsed={toolbarCollapsed}
            onCollapse={() => setToolbarCollapsed(true)}
            onExpand={() => setToolbarCollapsed(false)}
            onSelect={handleSelectDrawesomeTool}
            onChange={handleToolChange}
            canUndo={drawing.canUndo}
            canRedo={drawing.canRedo}
            onUndo={drawing.undo}
            onRedo={drawing.redo}
            onClear={drawing.clear}
            hasStrokes={drawing.strokes.length > 0}
          />
        ))}

      {/* INTERACTIVE CANVAS MINIMAP */}
      {!zenMode && showMinimap && (
        <CanvasMinimap
          items={activeCanvasItems}
          shapes={activeShapes}
          viewport={viewport}
          isDark={isDark}
          onJumpToWorld={(wx, wy) => {
            const el = viewportContainerRef.current;
            const vw = el?.clientWidth || window.innerWidth;
            const vh = el?.clientHeight || window.innerHeight;
            setViewport((v) =>
              keepViewportOnCanvasAxis(
                v,
                {
                  ...v,
                  x: vw / 2 - wx * v.zoom,
                  y: vh / 2 - wy * v.zoom,
                },
                activeCanvasStyle,
                vw,
                vh
              )
            );
          }}
        />
      )}

      {/* BOTTOM-RIGHT COMPACT HUD: WHEEL TOGGLE + ZOOM */}
      {!zenMode && (
        <div
          className={`fixed bottom-3 right-2.5 sm:bottom-4 sm:right-4 z-[65] flex items-center gap-0.5 px-1.5 py-1 rounded-full border backdrop-blur-xl shadow-lg ${topBarClass}`}
        >
          <button
            type="button"
            onClick={() => setToolUiMode((m) => (m === "bar" ? "wheel" : "bar"))}
            title={
              toolUiMode === "bar"
                ? "Switch to Concepts Radial & COPIC Wheel"
                : "Switch to Drawesome Bar"
            }
            className={`h-7 px-2 rounded-full flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              toolUiMode === "wheel" ? "bg-[#ff5100] text-white" : pillBtnClass
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
              <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
              <path d="M12 3v6M12 15v6M3 12h6M15 12h6" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            <span className="hidden xs:inline">Wheel</span>
          </button>

          <div className={`w-px h-3.5 mx-0.5 ${isDark ? "bg-white/15" : "bg-black/10"}`} />

          <button
            type="button"
            onClick={() => zoomBy(0.84)}
            title="Zoom Out"
            className={`w-6 h-7 sm:w-7 rounded-full flex items-center justify-center text-[14px] font-medium cursor-pointer ${pillBtnClass}`}
          >
            −
          </button>
          <button
            type="button"
            onClick={() => centerViewportOnContent(activeBoard.items, activeShapes)}
            title="Fit Content to Screen"
            className={`px-1.5 sm:px-2 h-7 rounded-full text-[11px] font-semibold tabular-nums cursor-pointer ${pillBtnClass}`}
          >
            {Math.round(viewport.zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => zoomBy(1.18)}
            title="Zoom In"
            className={`w-6 h-7 sm:w-7 rounded-full flex items-center justify-center text-[14px] font-medium cursor-pointer ${pillBtnClass}`}
          >
            +
          </button>
        </div>
      )}

      {/* EXCALIDRAW COMMAND PALETTE & SHORTCUTS MODAL (Cmd/Ctrl+K) */}
      <CommandPaletteModal
        isOpen={showCommandPalette}
        isDark={isDark}
        commands={commandItems}
        onClose={() => setShowCommandPalette(false)}
      />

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
              <p className="text-[15px] font-semibold">Drop Images, PDFs or .json Scenes</p>
              <p className="text-[12px] text-white/65 mt-0.5">
                Auto-syncs live across your phone & computer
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
            className="fixed top-[72px] left-1/2 -translate-x-1/2 z-[115] px-4 py-2 rounded-full bg-[#1a1a1a] text-white text-[12.5px] font-medium shadow-xl border border-white/10 pointer-events-none whitespace-nowrap"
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
