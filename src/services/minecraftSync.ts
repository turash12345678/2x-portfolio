import type {
  MinecraftBoard,
  MinecraftFolder,
  MinecraftWorkspace,
} from "@/types/minecraft";

const API_URL = "/api/minecraft";

// Unique per-browser-tab identifier so we don't overwrite our own in-flight gestures
export const SYNC_CLIENT_ID = `cli_${Date.now().toString(36)}_${Math.random()
  .toString(36)
  .slice(2, 8)}`;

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
}

/**
 * Uploads an image or rendered PDF page to cloud storage (/api/minecraft?action=uploadAsset)
 * so boards only sync lightweight URLs across phone & computer in real time.
 */
export async function uploadCanvasAsset(
  dataUrl: string,
  assetId?: string
): Promise<string> {
  // Already a remote/cloud URL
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
 * Polls the server for any revision newer than `sinceRevision`.
 */
export async function pullRemoteWorkspace(
  sinceRevision = 0
): Promise<RemoteWorkspacePayload | null> {
  try {
    const res = await fetch(`${API_URL}?since=${sinceRevision}&t=${Date.now()}`, {
      method: "GET",
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as RemoteWorkspacePayload;
  } catch {
    return null;
  }
}

/**
 * Pushes a board and/or metadata update to the cloud database.
 * Returns the new monotonic server revision if succeeded.
 */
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

/**
 * Uploads any remaining inline `data:` image URLs inside a board's items so that
 * phone photos and PDFs immediately become lightweight cloud URLs synced to all devices.
 */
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

/**
 * Seeds the cloud database when it is completely empty on first connect.
 */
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
