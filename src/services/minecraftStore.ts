import {
  type MinecraftBoard,
  type MinecraftFolder,
  type MinecraftWorkspace,
  WORLD_CENTER_X,
  WORLD_CENTER_Y,
} from "@/types/minecraft";

const DB_NAME = "2x-minecraft-studio-db";
const DB_VERSION = 1;
const STORE_NAME = "workspace";
const WORKSPACE_KEY = "main";
const FALLBACK_LS_KEY = "2x-minecraft-workspace-v1";

export function uid(prefix = "id"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createStarterBoard(
  title = "Untitled Canvas",
  folderId: string | null = null,
  withStarterPage = true
): MinecraftBoard {
  const now = Date.now();
  const pageW = 820;
  const pageH = 1040;
  return {
    id: uid("board"),
    folderId,
    title,
    canvasStyle: "infinite",
    strokes: [],
    items: withStarterPage
      ? [
          {
            id: uid("page"),
            type: "page",
            title: "Page 1",
            x: WORLD_CENTER_X - pageW / 2,
            y: WORLD_CENTER_Y - pageH / 2,
            width: pageW,
            height: pageH,
            zIndex: 1,
            pagePattern: "blank",
            pageColor: "#ffffff",
          },
        ]
      : [],
    shapes: [],
    viewport: {
      x: 0,
      y: 0,
      zoom: 0.72,
    },
    createdAt: now,
    updatedAt: now,
  };
}

export function createDefaultWorkspace(): MinecraftWorkspace {
  const now = Date.now();
  const folders: MinecraftFolder[] = [
    { id: "folder_sketches", name: "Sketches", color: "#ff5100", createdAt: now },
    { id: "folder_pdfs", name: "PDF Notes", color: "#2563eb", createdAt: now + 1 },
    { id: "folder_captures", name: "Phone Captures", color: "#16a34a", createdAt: now + 2 },
  ];
  const starterBoard = createStarterBoard("Welcome Canvas", "folder_sketches", true);

  return {
    folders,
    boards: [starterBoard],
    activeBoardId: starterBoard.id,
    activeFolderId: null,
    theme: "light",
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB not available"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadWorkspace(): Promise<MinecraftWorkspace> {
  try {
    const db = await openDB();
    const data = await new Promise<MinecraftWorkspace | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(WORKSPACE_KEY);
      getReq.onsuccess = () => resolve(getReq.result as MinecraftWorkspace | undefined);
      getReq.onerror = () => reject(getReq.error);
    });
    db.close();
    if (data && Array.isArray(data.boards) && data.boards.length > 0) {
      return {
        folders: Array.isArray(data.folders) ? data.folders : [],
        boards: data.boards,
        activeBoardId: data.boards.some((b) => b.id === data.activeBoardId)
          ? data.activeBoardId
          : data.boards[0].id,
        activeFolderId: data.activeFolderId ?? null,
        theme: data.theme === "dark" ? "dark" : "light",
      };
    }
  } catch (err) {
    console.warn("IndexedDB load fallback:", err);
    try {
      const raw = localStorage.getItem(FALLBACK_LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MinecraftWorkspace;
        if (parsed && Array.isArray(parsed.boards) && parsed.boards.length > 0) {
          return parsed;
        }
      }
    } catch {}
  }
  return createDefaultWorkspace();
}

export async function saveWorkspace(workspace: MinecraftWorkspace): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(workspace, WORKSPACE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (err) {
    console.warn("IndexedDB save fallback:", err);
    try {
      localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(workspace));
    } catch {}
  }
}
