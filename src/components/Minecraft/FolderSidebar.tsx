import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FOLDER_COLORS,
  type MinecraftBoard,
  type MinecraftFolder,
} from "@/types/minecraft";

interface FolderSidebarProps {
  isOpen: boolean;
  isDark: boolean;
  folders: MinecraftFolder[];
  boards: MinecraftBoard[];
  activeFolderId: string | null;
  activeBoardId: string;
  onClose: () => void;
  onSelectFolder: (folderId: string | null) => void;
  onCreateFolder: (name: string, color: string) => void;
  onRenameFolder: (folderId: string, name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onSelectBoard: (boardId: string) => void;
  onCreateBoard: (folderId: string | null) => void;
  onRenameBoard: (boardId: string, title: string) => void;
  onMoveBoard: (boardId: string, folderId: string | null) => void;
  onDuplicateBoard: (boardId: string) => void;
  onDeleteBoard: (boardId: string) => void;
}

export default function FolderSidebar({
  isOpen,
  isDark,
  folders,
  boards,
  activeFolderId,
  activeBoardId,
  onClose,
  onSelectFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onSelectBoard,
  onCreateBoard,
  onRenameBoard,
  onMoveBoard,
  onDuplicateBoard,
  onDeleteBoard,
}: FolderSidebarProps) {
  const [search, setSearch] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderColor, setNewFolderColor] = useState(FOLDER_COLORS[0]);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = useState("");
  const [editingBoardId, setEditingBoardId] = useState<string | null>(null);
  const [editingBoardTitle, setEditingBoardTitle] = useState("");
  const [movingBoardId, setMovingBoardId] = useState<string | null>(null);

  const visibleBoards = boards
    .filter((b) => (activeFolderId === null ? true : b.folderId === activeFolderId))
    .filter((b) =>
      search.trim()
        ? b.title.toLowerCase().includes(search.trim().toLowerCase())
        : true
    )
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const handleAddFolder = () => {
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    onCreateFolder(trimmed, newFolderColor);
    setNewFolderName("");
    setNewFolderColor(FOLDER_COLORS[(folders.length + 1) % FOLDER_COLORS.length]);
    setCreatingFolder(false);
  };

  const panelBg = isDark
    ? "bg-[#151518]/95 border-white/10 text-white"
    : "bg-white/95 border-black/[0.08] text-[#1a1a1a]";
  const subtleBg = isDark ? "bg-white/[0.06]" : "bg-[#f4f4f6]";
  const mutedText = isDark ? "text-white/50" : "text-[#888]";
  const hoverBg = isDark ? "hover:bg-white/[0.08]" : "hover:bg-black/[0.04]";
  const borderCol = isDark ? "border-white/10" : "border-black/[0.07]";

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Mobile backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[55] bg-black/25 backdrop-blur-[2px] md:hidden"
          />

          <motion.aside
            initial={{ x: -300, opacity: 0.5 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0.5 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className={`fixed top-[68px] bottom-4 left-3 z-[60] w-[276px] max-w-[85vw] rounded-[22px] border backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden ${panelBg}`}
          >
            {/* Header */}
            <div className={`px-4 py-3.5 border-b ${borderCol} flex items-center justify-between`}>
              <div>
                <p className="text-[13px] font-semibold tracking-[-0.02em]">Folders & Canvases</p>
                <p className={`text-[11px] ${mutedText}`}>
                  {folders.length} folders · {boards.length} boards
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className={`w-7 h-7 rounded-full flex items-center justify-center ${hoverBg} cursor-pointer`}
                aria-label="Close sidebar"
              >
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                  <path d="M2 2L12 12M12 2L2 12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {/* Search */}
            <div className="px-3 pt-3 pb-2">
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl ${subtleBg}`}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" className={mutedText}>
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                  <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search canvases..."
                  className="bg-transparent text-[12.5px] w-full outline-none placeholder:text-current/40"
                />
              </div>
            </div>

            {/* Folders section */}
            <div className={`px-3 py-2 border-b ${borderCol}`}>
              <div className="flex items-center justify-between px-1 mb-1.5">
                <span className={`text-[10.5px] font-semibold uppercase tracking-wider ${mutedText}`}>
                  Folders
                </span>
                <button
                  type="button"
                  onClick={() => setCreatingFolder((v) => !v)}
                  className="text-[11.5px] font-medium text-[#ff5100] hover:underline cursor-pointer"
                >
                  {creatingFolder ? "Cancel" : "+ New Folder"}
                </button>
              </div>

              {creatingFolder && (
                <div className={`p-2.5 rounded-xl mb-2 flex flex-col gap-2 ${subtleBg}`}>
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddFolder();
                      if (e.key === "Escape") setCreatingFolder(false);
                    }}
                    placeholder="Folder name..."
                    autoFocus
                    className={`w-full px-2.5 py-1.5 rounded-lg text-[12.5px] outline-none border ${
                      isDark
                        ? "bg-black/30 border-white/10 text-white"
                        : "bg-white border-black/10 text-[#1a1a1a]"
                    }`}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {FOLDER_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setNewFolderColor(c)}
                          className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                            newFolderColor === c ? "scale-125 ring-2 ring-offset-1 ring-[#ff5100]" : ""
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label={`Color ${c}`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleAddFolder}
                      className="px-2.5 py-1 rounded-lg bg-[#1a1a1a] text-white text-[11px] font-medium hover:bg-[#333] cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-0.5 max-h-[168px] overflow-y-auto pr-0.5">
                <button
                  type="button"
                  onClick={() => onSelectFolder(null)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-[12.5px] font-medium transition-colors cursor-pointer ${
                    activeFolderId === null
                      ? isDark
                        ? "bg-white text-[#141416]"
                        : "bg-[#1a1a1a] text-white"
                      : hoverBg
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                      <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                      <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                      <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                      <rect x="14" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                    </svg>
                    All Canvases
                  </span>
                  <span className="text-[11px] opacity-65">{boards.length}</span>
                </button>

                {folders.map((folder) => {
                  const count = boards.filter((b) => b.folderId === folder.id).length;
                  const isActive = activeFolderId === folder.id;
                  const isEditing = editingFolderId === folder.id;

                  return (
                    <div
                      key={folder.id}
                      className={`group flex items-center justify-between px-2.5 py-1.5 rounded-xl text-[12.5px] font-medium transition-colors ${
                        isActive
                          ? isDark
                            ? "bg-white text-[#141416]"
                            : "bg-[#1a1a1a] text-white"
                          : hoverBg
                      }`}
                    >
                      {isEditing ? (
                        <input
                          type="text"
                          value={editingFolderName}
                          onChange={(e) => setEditingFolderName(e.target.value)}
                          onBlur={() => {
                            if (editingFolderName.trim()) {
                              onRenameFolder(folder.id, editingFolderName.trim());
                            }
                            setEditingFolderId(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              if (editingFolderName.trim()) {
                                onRenameFolder(folder.id, editingFolderName.trim());
                              }
                              setEditingFolderId(null);
                            } else if (e.key === "Escape") {
                              setEditingFolderId(null);
                            }
                          }}
                          autoFocus
                          className="w-full bg-transparent outline-none text-[12.5px]"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectFolder(folder.id)}
                          className="flex-1 flex items-center gap-2 truncate text-left cursor-pointer"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: folder.color }}
                          />
                          <span className="truncate">{folder.name}</span>
                        </button>
                      )}

                      <div className="flex items-center gap-1 ml-1">
                        <span className="text-[11px] opacity-60 group-hover:hidden">{count}</span>
                        <div className="hidden group-hover:flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingFolderId(folder.id);
                              setEditingFolderName(folder.name);
                            }}
                            title="Rename folder"
                            className="p-1 rounded hover:bg-black/15 cursor-pointer"
                          >
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                              <path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteFolder(folder.id);
                            }}
                            title="Delete folder"
                            className="p-1 rounded hover:bg-red-500/20 hover:text-red-500 cursor-pointer"
                          >
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                              <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Boards list */}
            <div className="flex-1 flex flex-col min-h-0 px-3 py-2.5">
              <div className="flex items-center justify-between px-1 mb-2">
                <span className={`text-[10.5px] font-semibold uppercase tracking-wider ${mutedText}`}>
                  {activeFolderId
                    ? folders.find((f) => f.id === activeFolderId)?.name || "Canvases"
                    : "All Canvases"}
                </span>
                <button
                  type="button"
                  onClick={() => onCreateBoard(activeFolderId)}
                  className="px-2 py-0.5 rounded-full bg-[#ff5100] text-white text-[11px] font-semibold hover:bg-[#e54800] transition-colors cursor-pointer"
                >
                  + Canvas
                </button>
              </div>

              <div className="flex-1 overflow-y-auto flex flex-col gap-1 pr-0.5">
                {visibleBoards.length === 0 ? (
                  <div className={`py-8 px-4 text-center rounded-2xl ${subtleBg}`}>
                    <p className={`text-[12px] ${mutedText} mb-2`}>No canvases in this folder yet</p>
                    <button
                      type="button"
                      onClick={() => onCreateBoard(activeFolderId)}
                      className="text-[12px] font-semibold text-[#ff5100] hover:underline cursor-pointer"
                    >
                      Create first canvas
                    </button>
                  </div>
                ) : (
                  visibleBoards.map((board) => {
                    const isActive = board.id === activeBoardId;
                    const folder = folders.find((f) => f.id === board.folderId);
                    const isEditing = editingBoardId === board.id;

                    return (
                      <div
                        key={board.id}
                        className={`group rounded-xl p-2.5 transition-all border ${
                          isActive
                            ? isDark
                              ? "bg-white/[0.11] border-[#ff5100]/60"
                              : "bg-[#fff6f2] border-[#ff5100]/40"
                            : isDark
                            ? "border-transparent hover:bg-white/[0.05]"
                            : "border-transparent hover:bg-black/[0.03]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editingBoardTitle}
                              onChange={(e) => setEditingBoardTitle(e.target.value)}
                              onBlur={() => {
                                if (editingBoardTitle.trim()) {
                                  onRenameBoard(board.id, editingBoardTitle.trim());
                                }
                                setEditingBoardId(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  if (editingBoardTitle.trim()) {
                                    onRenameBoard(board.id, editingBoardTitle.trim());
                                  }
                                  setEditingBoardId(null);
                                } else if (e.key === "Escape") {
                                  setEditingBoardId(null);
                                }
                              }}
                              autoFocus
                              className="w-full bg-transparent outline-none text-[13px] font-medium"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectBoard(board.id);
                                if (window.innerWidth < 768) onClose();
                              }}
                              className="flex-1 text-left min-w-0 cursor-pointer"
                            >
                              <p className="text-[13px] font-medium truncate">{board.title}</p>
                              <div className={`flex items-center gap-1.5 mt-1 text-[10.5px] ${mutedText}`}>
                                {folder && (
                                  <span className="inline-flex items-center gap-1">
                                    <span
                                      className="w-1.5 h-1.5 rounded-full"
                                      style={{ backgroundColor: folder.color }}
                                    />
                                    <span className="truncate max-w-[78px]">{folder.name}</span>
                                    <span>·</span>
                                  </span>
                                )}
                                <span>{board.items.length} items</span>
                                <span>·</span>
                                <span>{board.strokes.length} strokes</span>
                              </div>
                            </button>
                          )}

                          <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBoardId(board.id);
                                setEditingBoardTitle(board.title);
                              }}
                              title="Rename"
                              className={`p-1 rounded-md ${hoverBg} cursor-pointer`}
                            >
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                                <path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setMovingBoardId((prev) => (prev === board.id ? null : board.id))
                              }
                              title="Move to folder"
                              className={`p-1 rounded-md ${hoverBg} cursor-pointer`}
                            >
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                                <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" stroke="currentColor" strokeWidth="2" />
                              </svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateBoard(board.id)}
                              title="Duplicate"
                              className={`p-1 rounded-md ${hoverBg} cursor-pointer`}
                            >
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                                <rect x="9" y="9" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="2" />
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" stroke="currentColor" strokeWidth="2" />
                              </svg>
                            </button>
                            {boards.length > 1 && (
                              <button
                                type="button"
                                onClick={() => onDeleteBoard(board.id)}
                                title="Delete"
                                className="p-1 rounded-md hover:bg-red-500/15 hover:text-red-500 cursor-pointer"
                              >
                                <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                                  <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </div>

                        {movingBoardId === board.id && (
                          <div className={`mt-2 pt-2 border-t ${borderCol} flex flex-wrap gap-1`}>
                            <button
                              type="button"
                              onClick={() => {
                                onMoveBoard(board.id, null);
                                setMovingBoardId(null);
                              }}
                              className={`px-2 py-0.5 rounded-full text-[10.5px] cursor-pointer ${
                                board.folderId === null
                                  ? "bg-[#ff5100] text-white"
                                  : subtleBg
                              }`}
                            >
                              No folder
                            </button>
                            {folders.map((f) => (
                              <button
                                key={f.id}
                                type="button"
                                onClick={() => {
                                  onMoveBoard(board.id, f.id);
                                  setMovingBoardId(null);
                                }}
                                className={`px-2 py-0.5 rounded-full text-[10.5px] flex items-center gap-1 cursor-pointer ${
                                  board.folderId === f.id
                                    ? "bg-[#ff5100] text-white"
                                    : subtleBg
                                }`}
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{ backgroundColor: board.folderId === f.id ? "#fff" : f.color }}
                                />
                                {f.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
