import type { Stroke } from "drawesome";

export type CanvasItemType = "page" | "image" | "pdf-page";
export type PagePattern = "blank" | "dotted" | "lined" | "grid";

export interface CanvasItem {
  id: string;
  type: CanvasItemType;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  locked?: boolean;
  pagePattern?: PagePattern;
  pageColor?: string;
  src?: string;
  pdfName?: string;
  pageNumber?: number;
  totalPages?: number;
}

export interface CanvasViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface MinecraftFolder {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

export interface MinecraftBoard {
  id: string;
  folderId: string | null;
  title: string;
  strokes: Stroke[];
  items: CanvasItem[];
  viewport: CanvasViewport;
  createdAt: number;
  updatedAt: number;
}

export interface MinecraftWorkspace {
  folders: MinecraftFolder[];
  boards: MinecraftBoard[];
  activeBoardId: string;
  activeFolderId: string | null; // null = All Boards
  theme: "light" | "dark";
}

export const WORLD_WIDTH = 8000;
export const WORLD_HEIGHT = 8000;
export const WORLD_CENTER_X = WORLD_WIDTH / 2;
export const WORLD_CENTER_Y = WORLD_HEIGHT / 2;

export const FOLDER_COLORS = [
  "#ff5100",
  "#2563eb",
  "#16a34a",
  "#9333ea",
  "#eab308",
  "#ec4899",
  "#0891b2",
  "#1a1a1a",
];

export const PAGE_PRESETS: Array<{
  id: string;
  label: string;
  sublabel: string;
  width: number;
  height: number;
  pattern: PagePattern;
  color: string;
}> = [
  {
    id: "a4-portrait",
    label: "A4 Portrait",
    sublabel: "794 × 1123",
    width: 794,
    height: 1123,
    pattern: "blank",
    color: "#ffffff",
  },
  {
    id: "a4-landscape",
    label: "A4 Landscape",
    sublabel: "1123 × 794",
    width: 1123,
    height: 794,
    pattern: "blank",
    color: "#ffffff",
  },
  {
    id: "slide-16-9",
    label: "16:9 Slide",
    sublabel: "1200 × 675",
    width: 1200,
    height: 675,
    pattern: "blank",
    color: "#ffffff",
  },
  {
    id: "dotted-note",
    label: "Dotted Sheet",
    sublabel: "820 × 1060",
    width: 820,
    height: 1060,
    pattern: "dotted",
    color: "#fdfcf9",
  },
  {
    id: "lined-note",
    label: "Lined Notebook",
    sublabel: "820 × 1060",
    width: 820,
    height: 1060,
    pattern: "lined",
    color: "#fffef8",
  },
  {
    id: "grid-sheet",
    label: "Blueprint Grid",
    sublabel: "960 × 960",
    width: 960,
    height: 960,
    pattern: "grid",
    color: "#ffffff",
  },
];
