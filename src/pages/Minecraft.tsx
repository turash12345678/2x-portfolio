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
  PAGE_BG_COLORS,
  PAGE_PATTERNS,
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
import FolderSidebar from "@/components/Minecraft/FolderSidebar";
import CameraCaptureModal from "@/components/Minecraft/CameraCaptureModal";
import DraggableDrawesomeDock from "@/components/Minecraft/DraggableDrawesomeDock";
import ConceptsWheel from "@/components/Minecraft/ConceptsWheel";

interface MinecraftProps {
  onBack: () => void;
}

type InteractionMode = "draw" | "select" | "pan";
type SyncStatus = "connecting" | "live" | "syncing" | "offline";

const MOBILE_PEN_IDS: PenId[] = ["pencil", "pen", "marker", "highlighter", "brush"];
const HIGHLIGHTER_DEFAULT = "#ffe047";
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 4.5;
const LIVE_POLL_INTERVAL_MS = 380;
const LIVE_STREAM_THROTTLE_MS = 95;

function clampZoom(z: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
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

  // Responsive breakpoint check (covers both portrait phones AND short landscape phones!)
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

  // Switch between Drawesome Bar and Concepts-inspired Radial Tool & COPIC Wheel
  const [toolUiMode, setToolUiMode] = useState<"bar" | "wheel">("bar");

  // Canvas camera viewport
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

  // UI panels & menus
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1100 && window.innerHeight >= 560 : false
  );
  const [interactionMode, setInteractionMode] = useState<InteractionMode>("draw");
  const [spacePressed, setSpacePressed] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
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

  // Drawesome tool state (comfortable crisp default size)
  const [sharedInk, setSharedInk] = useState("#1a1a1a");
  const [highlighterInk, setHighlighterInk] = useState(HIGHLIGHTER_DEFAULT);
  const [toolState, setToolState] = useState<ToolState>({
    active: "pen",
    color: "#1a1a1a",
    size: Math.max(4, PEN_BY_ID.pen.defaultSize),
    opacity: PEN_BY_ID.pen.defaultOpacity,
    eraserSize: 24,
  });

  // Drawesome drawing controller + stable refs so effects NEVER loop on strokes!
  const drawing = useDrawing([]);
  const drawingRef = useRef(drawing);
  drawingRef.current = drawing;
  const resetDrawing = drawing.reset; // Stable useCallback(..., [])

  // Refs
  const viewportContainerRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const phoneCameraInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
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

  const pinchStateRef = useRef<{
    dist: number;
    midX: number;
    midY: number;
    origViewport: CanvasViewport;
  } | null>(null);
  const [isPinching, setIsPinching] = useState(false);

  // Real-time in-flow remote strokes & local live stroke broadcaster refs
  const [liveRemoteStrokes, setLiveRemoteStrokes] = useState<LiveRemoteStroke[]>([]);
  const activeLiveStrokeRef = useRef<LiveStrokeData | null>(null);
  const lastLivePushAtRef = useRef<number>(0);
  const livePollInFlightRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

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

  // Apply remote workspace cleanly — stable identity (NEVER depends on `drawing` object!)
  const applyRemoteWorkspace = useCallback(
    (remoteWs: MinecraftWorkspace) => {
      if (isPointerDrawingRef.current || itemDragRef.current) {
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

  // Flush any deferred remote update once user lifts finger/pen
  const flushPendingRemote = useCallback(() => {
    if (
      pendingRemoteWorkspaceRef.current &&
      !isPointerDrawingRef.current &&
      !itemDragRef.current
    ) {
      const queued = pendingRemoteWorkspaceRef.current;
      pendingRemoteWorkspaceRef.current = null;
      applyRemoteWorkspace(queued);
    }
  }, [applyRemoteWorkspace]);

  // Push active board & folders to Turso cloud (uploading any new inline assets first)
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

        // Always attach the freshest strokes from drawingRef so no stroke is ever missed
        const boardWithLatestStrokes: MinecraftBoard = {
          ...active,
          strokes:
            lastLoadedBoardIdRef.current === active.id
              ? drawingRef.current.strokes
              : active.strokes,
        };

        const { board: cloudBoard, changed } = await ensureBoardAssetsUploaded(
          boardWithLatestStrokes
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
    (delayMs = 260, extra?: { deleteBoardId?: string; clearFolderId?: string }) => {
      if (cloudPushTimerRef.current) {
        window.clearTimeout(cloudPushTimerRef.current);
      }
      cloudPushTimerRef.current = window.setTimeout(() => {
        cloudPushTimerRef.current = null;
        syncActiveBoardToCloud(extra);
      }, delayMs);
    },
    [syncActiveBoardToCloud]
  );

  // STRICTLY ONCE ON MOUNT: Load IndexedDB cache -> immediately connect & sync Turso cloud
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

      // Immediately pull live cloud state
      const remote = await pullRemoteWorkspace(0);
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

  // Real-time runtime sync loop (~380ms): streams live in-flow strokes AND committed updates!
  useEffect(() => {
    if (!hydrated) return;

    let cancelled = false;
    let timer: number | null = null;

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

        // Always update live in-flow remote strokes immediately (zero interruption to local drawing!)
        const incomingLive = Array.isArray(remote.liveStrokes) ? remote.liveStrokes : [];
        setLiveRemoteStrokes((prev) => {
          if (prev.length === 0 && incomingLive.length === 0) return prev;
          return incomingLive;
        });

        if (remote.unchanged) return;
        if (remote.empty || !remote.boards || remote.boards.length === 0) return;

        // Defer committed board merge if user is mid-stroke or local push is in-flight
        if (
          isPointerDrawingRef.current ||
          itemDragRef.current ||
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

    timer = window.setInterval(pollOnce, LIVE_POLL_INTERVAL_MS);

    const onWake = () => {
      if (!document.hidden) pollOnce();
    };

    window.addEventListener("focus", onWake);
    window.addEventListener("online", onWake);
    document.addEventListener("visibilitychange", onWake);

    return () => {
      cancelled = true;
      if (timer) window.clearInterval(timer);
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
  }, []);

  // Load strokes & viewport ONLY when switching to a DIFFERENT board id
  useEffect(() => {
    if (!hydrated || !activeBoard) return;
    if (lastLoadedBoardIdRef.current === activeBoard.id) return;

    isSyncingBoardRef.current = true;
    lastLoadedBoardIdRef.current = activeBoard.id;
    const boardStrokes = activeBoard.strokes || [];
    lastCommittedStrokesRef.current = boardStrokes;
    resetDrawing(boardStrokes);
    setSelectedItemId(null);
    setEditingPageStyleId(null);

    if (
      activeBoard.viewport &&
      (activeBoard.viewport.x !== 0 || activeBoard.viewport.y !== 0)
    ) {
      setViewport(activeBoard.viewport);
    } else {
      centerViewportOnItems(activeBoard.items);
    }

    window.setTimeout(() => {
      isSyncingBoardRef.current = false;
    }, 40);
  }, [hydrated, activeBoard, resetDrawing, centerViewportOnItems]);

  // Persist finished Drawesome strokes synchronously & push live to cloud!
  useEffect(() => {
    if (!hydrated || isSyncingBoardRef.current) return;
    const strokes = drawing.strokes;
    if (strokes === lastCommittedStrokesRef.current) return;

    lastCommittedStrokesRef.current = strokes;

    setWorkspace((prev) => {
      const idx = prev.boards.findIndex((b) => b.id === prev.activeBoardId);
      if (idx === -1) return prev;
      const nextBoards = [...prev.boards];
      nextBoards[idx] = {
        ...nextBoards[idx],
        strokes,
        updatedAt: Date.now(),
      };
      return { ...prev, boards: nextBoards };
    });

    scheduleCloudPush(240);
  }, [drawing.strokes, hydrated, scheduleCloudPush]);

  // Debounced auto-save to IndexedDB for instant offline cache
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

  // Keep default ink color readable when toggling dark/light canvas theme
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

  // Mutate active board helper + trigger live cloud sync
  const updateActiveBoard = useCallback(
    (updater: (board: MinecraftBoard) => MinecraftBoard, syncDelay = 200) => {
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
      scheduleCloudPush(syncDelay);
    },
    [scheduleCloudPush]
  );

  // Save local camera viewport lazily (per-device only)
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

  // Change an existing page's background pattern, color, or dimensions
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

  // Add image(s) from device, drop, paste, or phone camera -> immediately synced to cloud!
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
          updateActiveBoard((b) => ({ ...b, items: [...b.items, ...pdfItems] }), 80);
          centerViewportOnItems(pdfItems);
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
      centerViewportOnItems,
      showToast,
    ]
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

  // Keyboard shortcuts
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

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) drawingRef.current.redo();
        else drawingRef.current.undo();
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
      if (key === "escape") {
        setEditingPageStyleId(null);
        setShowPageMenu(false);
        setShowExportMenu(false);
        setShowSyncPopover(false);
        setShowMobileSheet(false);
        return;
      }
      if (
        (key === "backspace" || key === "delete") &&
        selectedItemId &&
        interactionMode === "select"
      ) {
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
  }, [interactionMode, selectedItemId, updateActiveBoard, highlighterInk, sharedInk]);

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

  // Ground-truth native multi-touch pinch-to-zoom & pan (never interferes with 1-finger drawing!)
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
          zoom: nextZoom,
          x: midX - rect.left - worldMidX * nextZoom,
          y: midY - rect.top - worldMidY * nextZoom,
        });
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2 && pinchStateRef.current) {
        pinchStateRef.current = null;
        setIsPinching(false);
        // Reset DrawSurface activePointer cleanly so next single-finger stroke always starts fresh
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
  }, []);

  // Reset DrawSurface pointer lock cleanly whenever returning to Draw mode
  useEffect(() => {
    if (interactionMode === "draw") {
      setSurfaceResetKey((k) => k + 1);
    }
  }, [interactionMode]);

  // Canvas viewport pointer handlers — NEVER interferes with single-finger DrawSurface strokes!
  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (showPageMenu) setShowPageMenu(false);
    if (showExportMenu) setShowExportMenu(false);
    if (showSyncPopover) setShowSyncPopover(false);
    if (editingPageStyleId) setEditingPageStyleId(null);

    const shouldPan = e.button === 1 || spacePressed || interactionMode === "pan";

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

    if (interactionMode === "select" && e.target === e.currentTarget) {
      setSelectedItemId(null);
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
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

      updateActiveBoard(
        (board) => ({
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
            const nextW = Math.max(160, Math.round(drag.origW + dx));
            const nextH = drag.preserveRatio
              ? Math.max(120, Math.round((nextW * drag.origH) / Math.max(1, drag.origW)))
              : Math.max(120, Math.round(drag.origH + dy));
            return { ...it, width: nextW, height: nextH };
          }),
        }),
        320
      );
    }
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (panDragRef.current?.pointerId === e.pointerId) {
      panDragRef.current = null;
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
    if (interactionMode !== "select" || spacePressed || item.locked) return;
    e.stopPropagation();
    setSelectedItemId(item.id);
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

    if (images.length > 0) await handleImageFiles(images);
    for (const pdf of pdfs) await handlePdfFile(pdf);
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
    setShowMobileSheet(false);
    showToast("Exported Drawesome SVG");
  };

  // Export Full Composite Board PNG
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
        showToast("Board PNG downloaded");
      }, "image/png");
    } catch (err) {
      console.error("Export error:", err);
      showToast("Failed to export PNG");
    }
  };

  // Folder & Board CRUD handlers (all immediately cloud-synced!)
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
    const newBoard = createStarterBoard(`Canvas ${count}`, folderId, true);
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
    scheduleCloudPush(100);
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
    scheduleCloudPush(80, { deleteBoardId: boardId });
    showToast("Canvas deleted");
  };

  // Item actions
  const handleDeleteItem = (itemId: string) => {
    updateActiveBoard(
      (b) => ({
        ...b,
        items: b.items.filter((it) => it.id !== itemId),
      }),
      80
    );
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

  const handleBringToFront = (itemId: string) => {
    const maxZ = activeBoard.items.reduce((m, it) => Math.max(m, it.zIndex), 0);
    updateActiveBoard(
      (b) => ({
        ...b,
        items: b.items.map((it) => (it.id === itemId ? { ...it, zIndex: maxZ + 1 } : it)),
      }),
      80
    );
  };

  // Infinite dotted canvas background style synced with pan & zoom
  const dotSpacing = Math.max(10, 24 * viewport.zoom);
  const dotRadius = Math.max(0.85, Math.min(2.2, 1.25 * viewport.zoom));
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
        {/* Left Cluster: Back + Folders + Board Name + Live Cloud Sync Status */}
        <div
          className={`pointer-events-auto flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 rounded-full border backdrop-blur-xl shadow-lg ${topBarClass}`}
        >
          <button
            type="button"
            onClick={onBack}
            title="Back to Portfolio"
            className={`h-8 px-2.5 rounded-full flex items-center gap-1 text-[12.5px] font-semibold transition-colors cursor-pointer shrink-0 ${pillBtnClass}`}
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
              className="text-[15px] font-bold tracking-tight"
            >
              2x<span className="text-[#ff5100]">.</span>
            </span>
          </button>

          <div className={`w-px h-4 ${isDark ? "bg-white/15" : "bg-black/10"}`} />

          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title="Folders & Canvases"
            className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[12.5px] font-medium transition-colors cursor-pointer shrink-0 ${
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
            <span className="hidden sm:inline">Folders</span>
          </button>

          <div className="hidden lg:flex items-center gap-1.5 px-1.5 min-w-0">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-[#ff5100]">
              Minecraft
            </span>
            <span className="opacity-30">/</span>
            <input
              type="text"
              value={activeBoard.title}
              onChange={(e) => handleRenameBoard(activeBoard.id, e.target.value)}
              aria-label="Canvas title"
              className="bg-transparent text-[13px] font-semibold outline-none w-[120px] xl:w-[155px] truncate focus:underline"
            />
          </div>

          {/* Live Web Sync Indicator */}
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
              <span>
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
                  <p className="text-[12.5px] font-semibold flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        syncStatus === "live"
                          ? "bg-emerald-500"
                          : syncStatus === "syncing"
                          ? "bg-amber-500"
                          : "bg-gray-400"
                      }`}
                    />
                    Real-Time Cloud Sync
                  </p>
                  <p className="text-[11.5px] opacity-65 mt-1 leading-relaxed">
                    Drawings, pages, phone captures, and PDFs sync automatically between your
                    phone and computer.
                  </p>
                  {lastSyncedAt && (
                    <p className="text-[10.5px] opacity-50 mt-1.5">
                      Last synced:{" "}
                      {new Date(lastSyncedAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </p>
                  )}
                  <div className="flex items-center gap-1.5 mt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.href);
                        showToast("Copied link — open on your phone or computer!");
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
                        isDark ? "bg-white/10 hover:bg-white/15" : "bg-black/5 hover:bg-black/10"
                      }`}
                    >
                      Sync Now
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Center Cluster (Desktop): Mode Switcher with Spring Active Pill */}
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
                    <path
                      d="M12 19l7-7 3 3-7 7-3-3z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ),
              },
              {
                id: "select" as const,
                label: "Arrange",
                hint: "V",
                icon: (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 4l7.07 17 2.51-7.39L21 11.07z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                  </svg>
                ),
              },
              {
                id: "pan" as const,
                label: "Pan",
                hint: "H",
                icon: (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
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
            ]
          ).map((m) => {
            const active = interactionMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setInteractionMode(m.id)}
                title={`${m.label} (${m.hint})`}
                className={`relative h-8 px-3 rounded-full flex items-center gap-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
                  active
                    ? isDark
                      ? "text-[#141416]"
                      : "text-white"
                    : pillBtnClass
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="desktop-mode-pill"
                    transition={{ type: "spring", stiffness: 520, damping: 36 }}
                    className={`absolute inset-0 rounded-full z-0 ${
                      isDark ? "bg-white" : "bg-[#1a1a1a]"
                    }`}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {m.icon}
                  <span>{m.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Cluster (Mobile): Clean + Add & Camera Pill */}
        <div
          className={`pointer-events-auto flex sm:hidden items-center gap-1 px-1.5 py-1.5 rounded-full border backdrop-blur-xl shadow-lg ${topBarClass}`}
        >
          <button
            type="button"
            onClick={() => phoneCameraInputRef.current?.click()}
            title="Phone Camera Capture"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${pillBtnClass}`}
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
            className="h-8 px-3 rounded-full bg-[#ff5100] text-white text-[12.5px] font-semibold flex items-center gap-1 cursor-pointer active:scale-95 transition-transform"
          >
            <span>+ Add</span>
          </button>
        </div>

        {/* Right Cluster (Desktop): +Page, Camera, Image, PDF, Theme, Export */}
        <div
          className={`pointer-events-auto hidden sm:flex items-center gap-1 px-1.5 py-1.5 rounded-full border backdrop-blur-xl shadow-lg ${topBarClass}`}
        >
          {/* + Page Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowPageMenu((v) => !v);
                setShowExportMenu(false);
                setShowSyncPopover(false);
              }}
              className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
                showPageMenu ? "bg-[#ff5100] text-white" : pillBtnClass
              }`}
              title="Add Page to Canvas"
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

          <button
            type="button"
            onClick={() => setShowCameraModal(true)}
            title="Capture photo with Phone / Camera"
            className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${pillBtnClass}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path
                d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
                stroke="currentColor"
                strokeWidth="1.9"
              />
              <circle cx="12" cy="13" r="4" stroke="currentColor" strokeWidth="1.9" />
            </svg>
            <span className="hidden lg:inline">Camera</span>
          </button>

          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            title="Import Image from Device"
            className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${pillBtnClass}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <rect
                x="3"
                y="3"
                width="18"
                height="18"
                rx="3"
                stroke="currentColor"
                strokeWidth="1.9"
              />
              <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
              <path
                d="M21 15l-5-5L5 21"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="hidden lg:inline">Image</span>
          </button>

          <button
            type="button"
            onClick={() => pdfInputRef.current?.click()}
            title="Import PDF Pages"
            className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${pillBtnClass}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path
                d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                stroke="currentColor"
                strokeWidth="1.9"
              />
              <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.9" />
              <path
                d="M8 15h8M8 11h3"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
            <span className="hidden md:inline">PDF</span>
          </button>

          <div className={`w-px h-4 ${isDark ? "bg-white/15" : "bg-black/10"}`} />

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
                <path
                  d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path
                  d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowExportMenu((v) => !v);
                setShowPageMenu(false);
                setShowSyncPopover(false);
              }}
              title="Export Canvas"
              className="h-8 px-3 rounded-full bg-[#1a1a1a] hover:bg-[#333] text-white text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                <path
                  d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Export</span>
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

      {/* Mobile Ergonomic Mode Switcher Pill */}
      <div className="sm:hidden fixed top-[62px] left-1/2 -translate-x-1/2 z-[50]">
        <div
          className={`flex items-center gap-0.5 p-1 rounded-full border backdrop-blur-xl shadow-md ${topBarClass}`}
        >
          {(
            [
              { id: "draw" as const, label: "Draw" },
              { id: "select" as const, label: "Arrange" },
              { id: "pan" as const, label: "Pan" },
            ]
          ).map((m) => {
            const active = interactionMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setInteractionMode(m.id)}
                className={`relative px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? isDark
                      ? "text-[#141416]"
                      : "text-white"
                    : pillBtnClass
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-mode-pill"
                    transition={{ type: "spring", stiffness: 520, damping: 36 }}
                    className={`absolute inset-0 rounded-full z-0 ${
                      isDark ? "bg-white" : "bg-[#1a1a1a]"
                    }`}
                  />
                )}
                <span className="relative z-10">{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* MOBILE BOTTOM ACTION SHEET (+ Add) */}
      <AnimatePresence>
        {showMobileSheet && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMobileSheet(false)}
              className="fixed inset-0 z-[8000] bg-black/40 backdrop-blur-xs sm:hidden"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 420, damping: 36 }}
              className={`fixed bottom-0 left-0 right-0 z-[8100] rounded-t-[28px] border-t p-5 pb-8 shadow-2xl sm:hidden ${
                isDark
                  ? "bg-[#16161a] border-white/10 text-white"
                  : "bg-white border-black/10 text-[#1a1a1a]"
              }`}
            >
              <div className="w-10 h-1 rounded-full bg-current/20 mx-auto mb-4" />
              <p className="text-[14px] font-bold mb-3">Add to Canvas</p>

              <div className="grid grid-cols-2 gap-2.5 mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileSheet(false);
                    phoneCameraInputRef.current?.click();
                  }}
                  className="p-3.5 rounded-2xl bg-[#ff5100]/10 text-[#ff5100] font-semibold text-[13px] flex flex-col items-start gap-1 active:scale-97 transition-transform cursor-pointer"
                >
                  <span>Phone Camera</span>
                  <span className="text-[11px] font-normal opacity-75">Snap & sync live</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileSheet(false);
                    imageInputRef.current?.click();
                  }}
                  className={`p-3.5 rounded-2xl font-semibold text-[13px] flex flex-col items-start gap-1 active:scale-97 transition-transform cursor-pointer ${
                    isDark ? "bg-white/8" : "bg-[#f4f4f6]"
                  }`}
                >
                  <span>Import Image</span>
                  <span className="text-[11px] font-normal opacity-60">From gallery/files</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileSheet(false);
                    pdfInputRef.current?.click();
                  }}
                  className={`p-3.5 rounded-2xl font-semibold text-[13px] flex flex-col items-start gap-1 active:scale-97 transition-transform cursor-pointer ${
                    isDark ? "bg-white/8" : "bg-[#f4f4f6]"
                  }`}
                >
                  <span>Import PDF</span>
                  <span className="text-[11px] font-normal opacity-60">Unpack all pages</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPage("a4-portrait")}
                  className={`p-3.5 rounded-2xl font-semibold text-[13px] flex flex-col items-start gap-1 active:scale-97 transition-transform cursor-pointer ${
                    isDark ? "bg-white/8" : "bg-[#f4f4f6]"
                  }`}
                >
                  <span>Add Blank Page</span>
                  <span className="text-[11px] font-normal opacity-60">A4 Portrait sheet</span>
                </button>
              </div>

              <p className="text-[11px] font-semibold uppercase tracking-wider opacity-50 mb-2">
                More Page Templates
              </p>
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

              <div className="flex items-center gap-2 pt-3 border-t border-current/10">
                <button
                  type="button"
                  onClick={() => {
                    setWorkspace((prev) => ({
                      ...prev,
                      theme: prev.theme === "dark" ? "light" : "dark",
                    }));
                    setShowMobileSheet(false);
                  }}
                  className={`flex-1 py-2.5 rounded-xl text-[12.5px] font-medium cursor-pointer ${
                    isDark ? "bg-white/10" : "bg-[#f4f4f6]"
                  }`}
                >
                  {isDark ? "Light Mode" : "Dark Mode"}
                </button>
                <button
                  type="button"
                  onClick={handleExportFullPng}
                  className="flex-1 py-2.5 rounded-xl bg-[#1a1a1a] text-white text-[12.5px] font-medium cursor-pointer"
                >
                  Export PNG
                </button>
                <button
                  type="button"
                  onClick={handleExportSvg}
                  className={`py-2.5 px-3.5 rounded-xl text-[12.5px] font-medium cursor-pointer ${
                    isDark ? "bg-white/10" : "bg-[#f4f4f6]"
                  }`}
                >
                  SVG
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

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

      {/* INFINITE DOTTED CANVAS VIEWPORT — ISOLATED STACKING CONTEXT (NEVER COVERS HEADER/SIDEBAR!) */}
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
        {/* 1. CANVAS ITEMS LAYER (Pages, Images, Camera Captures, PDF Pages) */}
        {activeBoard.items.map((item) => {
          const isSelected = selectedItemId === item.id && interactionMode === "select";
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
                zIndex: Math.min(250, Math.max(1, item.zIndex)),
                pointerEvents:
                  interactionMode === "select" && !spacePressed ? "auto" : "none",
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

        {/* 2. DRAWESOME VECTOR SVG DRAWING SURFACE + RUNTIME LIVE STROKE BROADCASTER */}
        <div
          onPointerDownCapture={(e) => {
            if (!drawActive) return;
            isPointerDrawingRef.current = true;
            const rect = viewportContainerRef.current?.getBoundingClientRect();
            if (!rect) return;
            const wx = (e.clientX - rect.left - viewport.x) / viewport.zoom;
            const wy = (e.clientY - rect.top - viewport.y) / viewport.zoom;
            const pt: Point = [wx, wy, e.pressure || 0.5];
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
            const rect = viewportContainerRef.current?.getBoundingClientRect();
            if (!rect) return;
            const wx = (e.clientX - rect.left - viewport.x) / viewport.zoom;
            const wy = (e.clientY - rect.top - viewport.y) / viewport.zoom;
            const pts = activeLiveStrokeRef.current.points;
            const last = pts[pts.length - 1];
            if (last && Math.hypot(wx - last[0], wy - last[1]) < 1.5) return;
            pts.push([wx, wy, e.pressure || 0.5]);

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

        {/* 2B. RUNTIME LIVE REMOTE STROKES OVERLAY (Shows partner device ink flowing live!) */}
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
                      <circle
                        cx={tip[0]}
                        cy={tip[1]}
                        r={Math.max(6, (st.size || 4) * 1.4)}
                        fill="#ff5100"
                        fillOpacity={0.22}
                      />
                      <circle
                        cx={tip[0]}
                        cy={tip[1]}
                        r={Math.max(3, (st.size || 4) * 0.65)}
                        fill="#ff5100"
                      />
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
          const isSelected = selectedItemId === item.id && interactionMode === "select";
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
                            <label className="text-[10.5px] font-medium text-[#ff5100] cursor-pointer hover:underline flex items-center gap-1">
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
                                className={`py-1 px-2 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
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

                {item.locked && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/10">
                    Locked
                  </span>
                )}
              </div>

              {isSelected && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto flex items-center gap-1 px-1.5 py-1 rounded-full bg-[#141416] text-white shadow-xl border border-white/10"
                >
                  <button
                    type="button"
                    onClick={() => handleBringToFront(item.id)}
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

      {/* TOOL DOCK: AUTO-FITTED DRAWESOME BAR OR CONCEPTS-STYLE RADIAL + COPIC WHEEL */}
      {toolUiMode === "wheel" ? (
        <ConceptsWheel
          toolState={toolState}
          inkFor={inkFor}
          isDark={isDark}
          isCompact={isCompact}
          canUndo={drawing.canUndo}
          canRedo={drawing.canRedo}
          onSelect={handleSelectTool}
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
          shortcuts={interactionMode === "draw"}
          collapsed={toolbarCollapsed}
          onCollapse={() => setToolbarCollapsed(true)}
          onExpand={() => setToolbarCollapsed(false)}
          onSelect={handleSelectTool}
          onChange={handleToolChange}
          canUndo={drawing.canUndo}
          canRedo={drawing.canRedo}
          onUndo={drawing.undo}
          onRedo={drawing.redo}
          onClear={drawing.clear}
          hasStrokes={drawing.strokes.length > 0}
        />
      )}

      {/* BOTTOM-RIGHT COMPACT HUD: RADIAL WHEEL TOGGLE + ZOOM CONTROLS */}
      <div
        className={`fixed bottom-3 right-2.5 sm:bottom-4 sm:right-4 z-[65] flex items-center gap-0.5 px-1.5 py-1 rounded-full border backdrop-blur-xl shadow-lg ${topBarClass}`}
      >
        <button
          type="button"
          onClick={() =>
            setToolUiMode((m) => (m === "bar" ? "wheel" : "bar"))
          }
          title={
            toolUiMode === "bar"
              ? "Switch to Concepts Radial & COPIC Wheel"
              : "Switch to Drawesome Bar"
          }
          className={`h-7 px-2 rounded-full flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            toolUiMode === "wheel"
              ? "bg-[#ff5100] text-white"
              : pillBtnClass
          }`}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
            <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
            <path
              d="M12 3v6M12 15v6M3 12h6M15 12h6"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </svg>
          <span className="hidden xs:inline">
            {toolUiMode === "wheel" ? "Wheel" : "Wheel"}
          </span>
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
          onClick={() => centerViewportOnItems(activeBoard.items)}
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

      {/* DRAG & DROP OVERLAY */}
      <AnimatePresence>
        {isDraggingFiles && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9000] bg-[#ff5100]/12 backdrop-blur-xs border-2 border-dashed border-[#ff5100] m-3 rounded-[28px] flex items-center justify-center pointer-events-none"
          >
            <div className="px-6 py-4 rounded-2xl bg-[#141416] text-white shadow-2xl text-center">
              <p className="text-[15px] font-semibold">Drop Images or PDFs onto Canvas</p>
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
            className="fixed top-[72px] left-1/2 -translate-x-1/2 z-[9500] px-4 py-2.5 rounded-full bg-[#141416] text-white shadow-2xl border border-white/10 flex items-center gap-3 text-[12.5px] font-medium"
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
            className="fixed top-[72px] left-1/2 -translate-x-1/2 z-[9500] px-4 py-2 rounded-full bg-[#1a1a1a] text-white text-[12.5px] font-medium shadow-xl border border-white/10 pointer-events-none whitespace-nowrap"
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
