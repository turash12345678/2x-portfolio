import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@libsql/client";
import { put } from "@vercel/blob";

const DEFAULT_TURSO_URL = "libsql://2x-2xturash.aws-ap-south-1.turso.io";
const DEFAULT_TURSO_TOKEN =
  "eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3ODc5ODA0NDAsImlkIjoiMDFhMDRiZWQtZjgwMS03ZGYxLWJlMmMtZDA4MTc0ZDZhNWI4Iiwia2lkIjoiMkRPRGxsR243ejZvUGdfNGlFZ0xzU3pQWWFaXy04SG52WHRqaFZHS2plNCIsInJpZCI6IjAzZmZjNzgzLWY1YTUtNGE0Yi05Y2YzLTMzN2Y3ZDIyYzZiOSJ9.UIPsJcNuDFiPTJ4qjOz6QWdLsUKG5_0nhTBP8Bw_31e-YrWxy2NsVDoAwB6qeJzvX0kV4Yz3rpAkEgpuCRloDQ";

let schemaInitialized = false;

function getTursoClient() {
  const url = process.env.TURSO_DATABASE_URL || DEFAULT_TURSO_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN || DEFAULT_TURSO_TOKEN;
  return createClient({ url, authToken });
}

async function ensureSchema(client: ReturnType<typeof createClient>) {
  if (schemaInitialized) return;
  await client.batch([
    `CREATE TABLE IF NOT EXISTS minecraft_meta (
      id TEXT PRIMARY KEY,
      folders TEXT NOT NULL,
      active_board_id TEXT,
      theme TEXT NOT NULL DEFAULT 'light',
      revision INTEGER NOT NULL DEFAULT 1,
      updated_by TEXT,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS minecraft_boards (
      id TEXT PRIMARY KEY,
      folder_id TEXT,
      title TEXT NOT NULL,
      strokes TEXT NOT NULL,
      items TEXT NOT NULL,
      viewport TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS minecraft_assets (
      id TEXT PRIMARY KEY,
      mime TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS minecraft_live_strokes (
      client_id TEXT PRIMARY KEY,
      board_id TEXT NOT NULL,
      stroke TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
  ]);
  // Safely add shapes column for existing Turso databases
  try {
    await client.execute(
      "ALTER TABLE minecraft_boards ADD COLUMN shapes TEXT NOT NULL DEFAULT '[]'"
    );
  } catch {
    // Column already exists
  }
  schemaInitialized = true;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const client = getTursoClient();

  try {
    await ensureSchema(client);

    // 1. SERVE IMMUTABLE ASSET BY ID (GET /api/minecraft?asset=asset_xxx)
    if (req.method === "GET" && typeof req.query.asset === "string") {
      const assetId = req.query.asset.replace(/[^a-zA-Z0-9_-]/g, "");
      if (!assetId) return res.status(400).json({ error: "Invalid asset id" });

      const result = await client.execute({
        sql: "SELECT mime, data FROM minecraft_assets WHERE id = ?",
        args: [assetId],
      });

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Asset not found" });
      }

      const mime = String(result.rows[0].mime || "image/jpeg");
      const rawData = String(result.rows[0].data || "");
      const base64 = rawData.includes(",") ? rawData.split(",")[1] : rawData;
      const buffer = Buffer.from(base64, "base64");

      res.setHeader("Content-Type", mime);
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      return res.status(200).send(buffer);
    }

    // 2. POLL / FETCH WORKSPACE STATE + LIVE IN-PROGRESS STROKES
    if (req.method === "GET") {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
      const since = Number(req.query.since || 0);
      const boardId = typeof req.query.boardId === "string" ? req.query.boardId : "";
      const clientId = typeof req.query.clientId === "string" ? req.query.clientId : "";
      const freshCutoff = Date.now() - 4500;

      // Fetch meta + active live strokes in parallel
      const [metaRes, liveRes] = await Promise.all([
        client.execute({
          sql: "SELECT folders, active_board_id, theme, revision, updated_by, updated_at FROM minecraft_meta WHERE id = 'main'",
          args: [],
        }),
        boardId
          ? client.execute({
              sql: "SELECT client_id, board_id, stroke, updated_at FROM minecraft_live_strokes WHERE board_id = ? AND client_id != ? AND updated_at > ?",
              args: [boardId, clientId, freshCutoff],
            })
          : Promise.resolve({ rows: [] as any[] }),
      ]);

      const liveStrokes = liveRes.rows
        .map((r) => ({
          clientId: String(r.client_id),
          boardId: String(r.board_id),
          stroke: safeJsonParse(String(r.stroke || "null"), null),
          updatedAt: Number(r.updated_at || 0),
        }))
        .filter((item) => item.stroke !== null);

      if (metaRes.rows.length === 0) {
        return res.status(200).json({
          empty: true,
          revision: 0,
          liveStrokes,
        });
      }

      const metaRow = metaRes.rows[0];
      const revision = Number(metaRow.revision || 1);

      if (since > 0 && since >= revision) {
        return res.status(200).json({
          unchanged: true,
          revision,
          updatedBy: metaRow.updated_by ? String(metaRow.updated_by) : null,
          liveStrokes,
        });
      }

      const boardsRes = await client.execute({
        sql: "SELECT id, folder_id, title, strokes, items, shapes, viewport, created_at, updated_at FROM minecraft_boards WHERE deleted = 0 ORDER BY updated_at DESC",
        args: [],
      });

      const boards = boardsRes.rows.map((row) => ({
        id: String(row.id),
        folderId: row.folder_id ? String(row.folder_id) : null,
        title: String(row.title || "Untitled Canvas"),
        strokes: safeJsonParse(String(row.strokes || "[]"), []),
        items: safeJsonParse(String(row.items || "[]"), []),
        shapes: safeJsonParse(String(row.shapes || "[]"), []),
        viewport: safeJsonParse(String(row.viewport || '{"x":0,"y":0,"zoom":0.72}'), {
          x: 0,
          y: 0,
          zoom: 0.72,
        }),
        createdAt: Number(row.created_at || Date.now()),
        updatedAt: Number(row.updated_at || Date.now()),
      }));

      return res.status(200).json({
        empty: boards.length === 0,
        revision,
        updatedBy: metaRow.updated_by ? String(metaRow.updated_by) : null,
        updatedAt: Number(metaRow.updated_at || Date.now()),
        folders: safeJsonParse(String(metaRow.folders || "[]"), []),
        activeBoardId: metaRow.active_board_id
          ? String(metaRow.active_board_id)
          : boards[0]?.id || null,
        theme: String(metaRow.theme) === "dark" ? "dark" : "light",
        boards,
        liveStrokes,
      });
    }

    // 3. LIVE IN-FLOW STROKE STREAMING (POST /api/minecraft?action=liveStroke)
    if (req.method === "POST" && req.query.action === "liveStroke") {
      res.setHeader("Cache-Control", "no-store");
      const body = req.body;
      if (!body || typeof body.clientId !== "string") {
        return res.status(400).json({ error: "Missing clientId" });
      }

      const clientId = body.clientId;
      if (!body.stroke || body.active === false) {
        await client.execute({
          sql: "DELETE FROM minecraft_live_strokes WHERE client_id = ?",
          args: [clientId],
        });
        return res.status(200).json({ ok: true, cleared: true });
      }

      const boardId = String(body.boardId || "");
      const now = Date.now();
      await client.execute({
        sql: `INSERT INTO minecraft_live_strokes (client_id, board_id, stroke, updated_at)
              VALUES (?, ?, ?, ?)
              ON CONFLICT(client_id) DO UPDATE SET
                board_id = excluded.board_id,
                stroke = excluded.stroke,
                updated_at = excluded.updated_at`,
        args: [clientId, boardId, JSON.stringify(body.stroke), now],
      });

      return res.status(200).json({ ok: true, timestamp: now });
    }

    // 4. UPLOAD IMAGE / PDF-PAGE ASSET (POST /api/minecraft?action=uploadAsset)
    if (req.method === "POST" && req.query.action === "uploadAsset") {
      res.setHeader("Cache-Control", "no-store");
      const body = req.body;
      if (!body || typeof body.dataUrl !== "string") {
        return res.status(400).json({ error: "Missing dataUrl" });
      }

      const dataUrl: string = body.dataUrl;
      const mimeMatch = dataUrl.match(/^data:([^;]+);base64,/);
      const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
      const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
      const assetId =
        typeof body.id === "string" && body.id.trim()
          ? body.id.replace(/[^a-zA-Z0-9_-]/g, "")
          : `asset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

      const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
      if (blobToken) {
        try {
          const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
          const buffer = Buffer.from(base64, "base64");
          const uploaded = await put(`minecraft/${assetId}.${ext}`, buffer, {
            access: "public",
            contentType: mime,
            token: blobToken,
            addRandomSuffix: false,
          });
          return res.status(200).json({ url: uploaded.url, provider: "blob", id: assetId });
        } catch (blobErr) {
          console.warn("Vercel Blob upload fallback to Turso:", blobErr);
        }
      }

      await client.execute({
        sql: "INSERT INTO minecraft_assets (id, mime, data, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET mime = excluded.mime, data = excluded.data",
        args: [assetId, mime, dataUrl, Date.now()],
      });

      return res.status(200).json({
        url: `/api/minecraft?asset=${assetId}`,
        provider: "turso",
        id: assetId,
      });
    }

    // 5. SAVE COMMITTED WORKSPACE / BOARD / FOLDERS (POST /api/minecraft)
    if (req.method === "POST") {
      res.setHeader("Cache-Control", "no-store");
      const body = req.body;
      if (!body || typeof body !== "object") {
        return res.status(400).json({ error: "Invalid payload" });
      }

      const now = Date.now();
      const clientId = typeof body.clientId === "string" ? body.clientId : "unknown";

      const curMeta = await client.execute({
        sql: "SELECT folders, active_board_id, theme, revision FROM minecraft_meta WHERE id = 'main'",
        args: [],
      });

      const prevRev = curMeta.rows.length > 0 ? Number(curMeta.rows[0].revision || 0) : 0;
      const nextRev = Math.max(prevRev + 1, now);

      const foldersJson = Array.isArray(body.folders)
        ? JSON.stringify(body.folders)
        : curMeta.rows.length > 0
        ? String(curMeta.rows[0].folders)
        : "[]";

      const theme =
        body.theme === "dark" || body.theme === "light"
          ? body.theme
          : curMeta.rows.length > 0
          ? String(curMeta.rows[0].theme)
          : "light";

      const activeBoardId =
        typeof body.activeBoardId === "string"
          ? body.activeBoardId
          : curMeta.rows.length > 0 && curMeta.rows[0].active_board_id
          ? String(curMeta.rows[0].active_board_id)
          : null;

      const statements: Array<{ sql: string; args: any[] }> = [];

      const boardsToSave = Array.isArray(body.boards)
        ? body.boards
        : body.board
        ? [body.board]
        : [];

      for (const b of boardsToSave) {
        if (!b || !b.id) continue;
        statements.push({
          sql: `INSERT INTO minecraft_boards (id, folder_id, title, strokes, items, shapes, viewport, created_at, updated_at, deleted)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
                ON CONFLICT(id) DO UPDATE SET
                  folder_id = excluded.folder_id,
                  title = excluded.title,
                  strokes = excluded.strokes,
                  items = excluded.items,
                  shapes = excluded.shapes,
                  viewport = excluded.viewport,
                  updated_at = excluded.updated_at,
                  deleted = 0`,
          args: [
            String(b.id),
            b.folderId ? String(b.folderId) : null,
            String(b.title || "Untitled Canvas"),
            JSON.stringify(Array.isArray(b.strokes) ? b.strokes : []),
            JSON.stringify(Array.isArray(b.items) ? b.items : []),
            JSON.stringify(Array.isArray(b.shapes) ? b.shapes : []),
            JSON.stringify(b.viewport || { x: 0, y: 0, zoom: 0.72 }),
            Number(b.createdAt || now),
            Number(b.updatedAt || now),
          ],
        });
      }

      if (typeof body.deleteBoardId === "string" && body.deleteBoardId) {
        statements.push({
          sql: "UPDATE minecraft_boards SET deleted = 1, updated_at = ? WHERE id = ?",
          args: [now, body.deleteBoardId],
        });
      }

      if (typeof body.clearFolderId === "string" && body.clearFolderId) {
        statements.push({
          sql: "UPDATE minecraft_boards SET folder_id = NULL, updated_at = ? WHERE folder_id = ?",
          args: [now, body.clearFolderId],
        });
      }

      // Clear sender's ephemeral live stroke atomically upon board commit
      statements.push({
        sql: "DELETE FROM minecraft_live_strokes WHERE client_id = ?",
        args: [clientId],
      });

      statements.push({
        sql: `INSERT INTO minecraft_meta (id, folders, active_board_id, theme, revision, updated_by, updated_at)
              VALUES ('main', ?, ?, ?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET
                folders = excluded.folders,
                active_board_id = excluded.active_board_id,
                theme = excluded.theme,
                revision = excluded.revision,
                updated_by = excluded.updated_by,
                updated_at = excluded.updated_at`,
        args: [foldersJson, activeBoardId, theme, nextRev, clientId, now],
      });

      await client.batch(statements, "write");

      return res.status(200).json({
        success: true,
        revision: nextRev,
        timestamp: now,
      });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err: any) {
    console.error("Minecraft API error:", err);
    return res.status(500).json({ error: err?.message || "Minecraft sync error" });
  }
}

function safeJsonParse<T>(str: string, fallback: T): T {
  try {
    return JSON.parse(str) as T;
  } catch {
    return fallback;
  }
}
