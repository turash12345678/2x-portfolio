import type { PenId, Point } from "drawesome";
import type {
  MinecraftBoard,
  MinecraftFolder,
  MinecraftWorkspace,
} from "@/types/minecraft";

const API_URL = "/api/minecraft";

export const SYNC_CLIENT_ID = `cli_${Date.now().toString(36)}_${Math.random()
  .toString(36)
  .slice(2, 8)}`;

export interface LiveStrokeData {
  pen: PenId;
  color: string;
  size: number;
  opacity: number;
  erase?: boolean;
  points: Point[];
}

export interface LiveRemoteStroke {
  clientId: string;
  boardId: string;
  stroke: LiveStrokeData;
  updatedAt: number;
}

export interface RemoteWorkspacePayload {
  empty?: boolean;
  unchanged?: boolean;
  revision: number;
  updatedBy?: string | null;
  updatedAt?: number;
  folders?: MinecraftFolder[];
  boards?: MinecraftBoard[];
  activeBoardId?: string | null;
  theme?: "light" | "dark";
  liveStrokes?: LiveRemoteStroke[];
}

export async function uploadCanvasAsset(
  dataUrl: string,
  assetId?: string
): Promise<string> {
  if (!dataUrl.startsWith("data:")) return dataUrl;

  try {
    const res = await fetch(`${API_URL}?action=uploadAsset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: assetId,
        dataUrl,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json && typeof json.url === "string") {
        return json.url;
      }
    }
  } catch (err) {
    console.warn("Asset cloud upload offline, keeping local dataUrl:", err);
  }
  return dataUrl;
}

/**
 * Streams the active in-progress stroke to other devices in real time while drawing.
 */
export async function pushLiveStroke(
  boardId: string,
  stroke: LiveStrokeData | null
): Promise<void> {
  try {
    await fetch(`${API_URL}?action=liveStroke`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: SYNC_CLIENT_ID,
        boardId,
        active: stroke !== null,
        stroke,
      }),
    });
  } catch {}
}

/**
 * Polls the server for any new revision AND any live in-progress strokes from other devices.
 */
export async function pullRemoteWorkspace(
  sinceRevision = 0,
  boardId = ""
): Promise<RemoteWorkspacePayload | null> {
  try {
    const params = new URLSearchParams({
      since: String(sinceRevision),
      boardId,
      clientId: SYNC_CLIENT_ID,
      t: String(Date.now()),
    });
    const res = await fetch(`${API_URL}?${params.toString()}`, {
      method: "GET",
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as RemoteWorkspacePayload;
  } catch {
    return null;
  }
}

export async function pushRemoteUpdate(payload: {
  board?: MinecraftBoard;
  boards?: MinecraftBoard[];
  folders?: MinecraftFolder[];
  activeBoardId?: string;
  theme?: "light" | "dark";
  deleteBoardId?: string;
  clearFolderId?: string;
}): Promise<number | null> {
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        clientId: SYNC_CLIENT_ID,
      }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (json && typeof json.revision === "number") {
      return json.revision;
    }
  } catch (err) {
    console.warn("Remote sync push failed:", err);
  }
  return null;
}

export async function ensureBoardAssetsUploaded(
  board: MinecraftBoard
): Promise<{ board: MinecraftBoard; changed: boolean }> {
  let changed = false;
  const nextItems = await Promise.all(
    board.items.map(async (item) => {
      if (item.src && item.src.startsWith("data:")) {
        const cloudUrl = await uploadCanvasAsset(item.src, item.id);
        if (cloudUrl !== item.src) {
          changed = true;
          return { ...item, src: cloudUrl };
        }
      }
      return item;
    })
  );
  return {
    board: changed ? { ...board, items: nextItems } : board,
    changed,
  };
}

export async function seedRemoteWorkspace(
  workspace: MinecraftWorkspace
): Promise<number | null> {
  const uploadedBoards: MinecraftBoard[] = [];
  for (const b of workspace.boards) {
    const { board } = await ensureBoardAssetsUploaded(b);
    uploadedBoards.push(board);
  }
  return pushRemoteUpdate({
    boards: uploadedBoards,
    folders: workspace.folders,
    activeBoardId: workspace.activeBoardId,
    theme: workspace.theme,
  });
}
