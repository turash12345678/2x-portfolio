type MinecraftDetailProps = {
  onBack: () => void;
  onOpenCanvas: () => void;
};

const features = [
  ["Infinite canvas", "Pan in every direction with horizontal, vertical or fully infinite canvas modes. Zoom into a detail, zoom out to see the whole board."],
  ["Boards & folders", "Organise work into boards inside folders, rename them, and pick up exactly where you left off."],
  ["Hand-drawn shapes", "Rectangles, diamonds, ellipses, arrows and lines with an Excalidraw-style rough, hand-drawn feel — plus freehand drawing pens and an eraser."],
  ["Text, sticky notes & frames", "Drop text or a sticky note with one click and type inline. Frames group a section of the canvas into a named area."],
  ["Laser pointer & concepts wheel", "Present from the canvas with a laser pointer, and switch tools from a concepts wheel or the classic toolbar — bar or wheel, your choice."],
  ["Import anything", "Bring in images, PDFs and camera captures and place them on the canvas as items you can move and arrange."],
  ["Cloud sync", "Boards save locally in the browser and sync to the cloud in near real time, with a live sync status so you always know your work is safe."],
  ["Export & share files", "Export a board as PNG, strokes as SVG, or the whole board as a .minecraft.json file you can re-import later."],
];

const shortcuts: [string, string][] = [
  ["V / H / D", "Select / Pan / Draw"],
  ["R / M / O", "Rectangle / Diamond / Ellipse"],
  ["A / L", "Arrow / Line"],
  ["T / N / F", "Text / Sticky note / Frame"],
  ["K", "Laser pointer"],
  ["G", "Snap to grid (16px)"],
  ["Space + drag", "Pan the canvas"],
  ["Ctrl/⌘ + Z", "Undo (Shift for redo)"],
  ["Ctrl/⌘ + C / D", "Copy / Duplicate shapes"],
  ["Ctrl/⌘ + K or ?", "Command palette"],
  ["Alt + Z", "Zen mode"],
  ["Esc", "Close palette / exit zen mode"],
];

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="text-[13px] sm:text-[14px] font-medium tracking-[0.08em] text-[#999999]">{eyebrow}</p>
      <h2 className="mt-2 text-[26px] sm:text-[40px] font-semibold tracking-[-0.02em] leading-[1.12]">{title}</h2>
    </div>
  );
}

export default function MinecraftDetail({ onBack, onOpenCanvas }: MinecraftDetailProps) {
  return (
    <div className="min-h-screen bg-[#fefefe] text-[#111111]" style={{ fontFamily: "Inter, sans-serif" }}>
      <header className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-16 pt-5 sm:pt-8 flex items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-2.5 min-[400px]:gap-3.5 sm:gap-8 min-w-0">
          <button type="button" onClick={onBack} aria-label="Back to Build" className="font-bold text-[22px] sm:text-[29px] tracking-[-1.1755px] leading-none cursor-pointer hover:opacity-80 transition-opacity" style={{ fontFamily: "'Inclusive Sans', sans-serif" }}>
            2x<span className="text-[#ff5100]">.</span>
          </button>
          <a href="/#playground" className="text-[13px] min-[400px]:text-[14px] sm:text-[17px] font-medium text-[#999999] hover:text-black whitespace-nowrap transition-colors">Playground</a>
          <span className="text-[13px] min-[400px]:text-[14px] sm:text-[17px] font-medium text-[#999999] whitespace-nowrap">Case Story</span>
          <button type="button" onClick={onBack} className="text-[13px] min-[400px]:text-[14px] sm:text-[17px] font-medium text-black cursor-pointer whitespace-nowrap">Build</button>
        </div>
        <a href="mailto:turashahsan8@gmail.com" className="shrink-0 rounded-full bg-[#111111] text-white text-[13px] sm:text-[15px] font-medium px-4 py-2 sm:px-5 sm:py-2.5 hover:bg-black transition-colors">Contact</a>
      </header>

      <main className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-16 pb-16 sm:pb-24">
        <section className="pt-10 sm:pt-20 lg:pt-24 max-w-[1200px]">
          <p className="text-[13px] sm:text-[14px] font-medium tracking-[0.08em] text-[#999999]">BUILD ✦ INFINITE CANVAS</p>
          <h1 className="mt-4 text-[44px] sm:text-[76px] lg:text-[88px] font-semibold tracking-[-0.03em] leading-[1.02]">Minecraft.</h1>
          <p className="mt-2 text-[24px] sm:text-[40px] font-medium tracking-[-0.02em] leading-[1.15] text-[#999999]">Draw, build and play on an endless canvas.</p>
          <p className="mt-6 max-w-[760px] text-[16px] sm:text-[17px] leading-[1.65] text-[#777777]">
            An Excalidraw-inspired creative suite that runs entirely in the browser — hand-drawn shapes, sticky notes, frames, freehand pens and a laser pointer, organised into boards and folders and synced to the cloud.
          </p>
          <button type="button" onClick={onOpenCanvas} className="mt-8 rounded-full bg-[#111111] text-white text-[15px] font-medium px-7 py-3.5 hover:bg-black transition-colors cursor-pointer">Open the canvas →</button>
        </section>

        <section aria-label="Minecraft cover" className="mt-10 sm:mt-14 relative overflow-hidden max-w-[1200px] aspect-[2/1] min-h-[240px] sm:min-h-[320px] flex flex-col items-center justify-center text-center px-4 sm:px-6" style={{ background: "radial-gradient(ellipse 60% 80% at 10% 0%, rgba(167,232,183,0.95) 0%, rgba(167,232,183,0) 60%), radial-gradient(ellipse 55% 75% at 90% 10%, rgba(134,239,172,0.9) 0%, rgba(134,239,172,0) 62%), radial-gradient(ellipse 55% 80% at 92% 100%, rgba(253,224,171,0.95) 0%, rgba(253,224,171,0) 60%), radial-gradient(ellipse 70% 90% at 38% 108%, rgba(22,163,74,0.95) 0%, rgba(22,163,74,0) 65%), linear-gradient(135deg, #4ade80 0%, #22c55e 55%, #15803d 100%)" }}>
          <h2 className="text-white text-[34px] sm:text-[64px] font-semibold tracking-[-0.02em] leading-none">Minecraft ✦</h2>
          <p className="mt-3 sm:mt-4 text-white/95 text-[10px] sm:text-[15px] font-medium tracking-[0.08em] sm:tracking-[0.12em] leading-[1.7]">INFINITE CANVAS&nbsp;&nbsp;·&nbsp;&nbsp;DRAW&nbsp;&nbsp;·&nbsp;&nbsp;BUILD&nbsp;&nbsp;·&nbsp;&nbsp;PLAY</p>
        </section>

        <section className="mt-8 max-w-[1200px]">
          <p className="text-[14px] text-[#aaaaaa]">Product Designer · Builder</p>
          <p className="mt-2 max-w-[820px] text-[18px] sm:text-[22px] font-medium leading-[1.4] tracking-[-0.01em]">I wanted a thinking canvas that feels like paper but behaves like software — so I built one.</p>
        </section>

        <section className="mt-12 sm:mt-24 max-w-[1200px]">
          <SectionTitle eyebrow="OVERVIEW" title="What Minecraft is" />
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 text-[16px] sm:text-[17px] leading-[1.65] text-[#555555]">
            <p>Minecraft is an infinite-canvas workspace for sketching ideas, planning lessons and presenting live. You draw freehand, drop shapes and sticky notes, frame sections, and arrange imported images and PDFs — all on a board that never runs out of room.</p>
            <p>It combines two tool systems in one surface: an Excalidraw-style shape toolbar with a style panel, and a Drawesome drawing dock with pens and an eraser. A command palette, keyboard shortcuts and a zen mode keep it fast for people who think with their hands.</p>
          </div>
        </section>

        <section className="mt-12 sm:mt-24 max-w-[1200px]">
          <SectionTitle eyebrow="FEATURES" title="Inside the canvas" />
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map(([t, b]) => (
              <article key={t} className="border border-[#e6e6e6] p-5 sm:p-8">
                <h3 className="text-[21px] font-semibold tracking-[-0.01em]">{t}</h3>
                <p className="mt-2.5 text-[16px] leading-[1.6] text-[#666666]">{b}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-12 sm:mt-24 max-w-[1200px] grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12">
          <div>
            <SectionTitle eyebrow="HOW IT WORKS" title="Boards that stay in sync" />
            <p className="mt-5 text-[16px] sm:text-[17px] leading-[1.65] text-[#555555]">Every board is stored locally in the browser first, so the canvas opens instantly and keeps working offline. Changes then sync to the cloud in near real time — the sync indicator shows connecting, live, syncing or offline — and imported assets are uploaded so the board looks the same when you return.</p>
            <p className="mt-4 text-[16px] sm:text-[17px] leading-[1.65] text-[#555555]">Canvas styles control the workspace itself: choose horizontal, vertical or infinite panning to match how you present, collapse the toolbar when you need room, or switch to zen mode and let the board fill the screen.</p>
          </div>
          <div>
            <SectionTitle eyebrow="CONTROLS" title="Keyboard first" />
            <div className="mt-5 border-t border-[#e6e6e6]">
              {shortcuts.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-6 py-3 border-b border-[#e6e6e6]">
                  <span className="text-[15px] text-[#555555]">{v}</span>
                  <kbd className="shrink-0 rounded-md bg-[#f4f4f4] px-2.5 py-1 text-[13px] font-medium text-[#111111]">{k}</kbd>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-12 sm:mt-24 max-w-[1200px]">
          <SectionTitle eyebrow="TRY IT" title="Open a board and start drawing" />
          <p className="mt-5 max-w-[820px] text-[16px] sm:text-[17px] leading-[1.65] text-[#555555]">No install, no sign-up wall — the canvas opens right in your browser. Sketch a lesson, map a product idea, or present with the laser pointer.</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button type="button" onClick={onOpenCanvas} className="rounded-full bg-[#111111] text-white text-[15px] font-medium px-7 py-3.5 hover:bg-black transition-colors cursor-pointer">Open the canvas →</button>
            <button type="button" onClick={onBack} className="text-[15px] font-medium hover:text-[#ff5100] transition-colors cursor-pointer">← Back to Build</button>
          </div>
        </section>

        <footer className="mt-12 sm:mt-24 max-w-[1200px] border-t border-[#e6e6e6] pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[15px]">
          <span className="font-medium">Turash Ahsan ✦ 2x</span>
          <span className="text-[#999999]">turashahsan.vercel.app</span>
          <a href="mailto:turashahsan8@gmail.com" className="font-medium hover:text-[#ff5100] transition-colors">Book a meeting ↗</a>
        </footer>
      </main>
    </div>
  );
}
