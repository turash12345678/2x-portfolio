type DepthPlusProps = {
  onBack: () => void;
};

const perspectives = [
  {
    number: "01",
    title: "Psychology",
    body: "Hook in the first seconds. Depth and motion guide the eye to the one idea that matters.",
  },
  {
    number: "02",
    title: "Business",
    body: "Built for creators with rich content and low distribution — one class becomes many shorts.",
  },
  {
    number: "03",
    title: "Aesthetics",
    body: "One type system, one accent, invisible cuts. Typography sits inside the scene, never on top of it.",
  },
];

const modes = [
  {
    tag: "MODE A",
    title: "Depth",
    body: "Long hero text sits behind the person, inside the scene. Used for close and medium shots, dark sets, and the hook or payoff moment — the word becomes part of the room, not a sticker on top of it.",
  },
  {
    tag: "MODE B",
    title: "Flash-Block",
    body: "Short, punchy hero words sit in front, in the negative space. Used for fast beats and busy backgrounds, where the text has to land in a flash and get out of the way.",
  },
];

const workflow = [
  ["01", "Message first", "Before any effect, the clip has to carry one clear, valuable, connected message. If the idea is not clear, no edit can save it."],
  ["02", "Cut for the idea", "Retakes and dead air come out. Cuts stay invisible and motivated, so the speaker's rhythm feels natural."],
  ["03", "Type inside the scene", "Hero words are placed by depth — behind the person in Mode A, in front in Mode B — matched to the shot, not pasted over it."],
  ["04", "Captions locked to voice", "Verbatim captions on a single baseline, synced word by word to the speech. Mouth, voice and text never drift apart."],
  ["05", "Sound designed, not placed", "A loud, edited music bed with flash transitions and cut-outs on the beats that matter — designed around the words, not dropped under them."],
];

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="text-[13px] sm:text-[14px] font-medium tracking-[0.08em] text-[#999999]">{eyebrow}</p>
      <h2 className="mt-2 text-[26px] sm:text-[40px] font-semibold tracking-[-0.02em] leading-[1.12]">{title}</h2>
    </div>
  );
}

export default function DepthPlus({ onBack }: DepthPlusProps) {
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
          <p className="text-[13px] sm:text-[14px] font-medium tracking-[0.08em] text-[#999999]">BUILD ✦ SHORT-FORM EDITING SYSTEM</p>
          <h1 className="mt-4 text-[44px] sm:text-[76px] lg:text-[88px] font-semibold tracking-[-0.03em] leading-[1.02]">Depth Plus.</h1>
          <p className="mt-2 text-[24px] sm:text-[40px] font-medium tracking-[-0.02em] leading-[1.15] text-[#999999]">Editing that keeps the message in front.</p>
          <p className="mt-6 max-w-[760px] text-[16px] sm:text-[17px] leading-[1.65] text-[#777777]">
            A repeatable system for turning long classes and podcasts into shorts — hero type inside the scene, verbatim captions locked to the voice, and no footage covering the words being spoken.
          </p>
        </section>

        <section aria-label="Depth Plus cover" className="mt-10 sm:mt-14 relative overflow-hidden max-w-[1200px] aspect-[2/1] min-h-[240px] sm:min-h-[320px] flex flex-col items-center justify-center text-center px-4 sm:px-6" style={{ background: "radial-gradient(ellipse 60% 80% at 12% 0%, rgba(183,166,232,0.95) 0%, rgba(183,166,232,0) 60%), radial-gradient(ellipse 55% 75% at 88% 8%, rgba(242,167,195,0.95) 0%, rgba(242,167,195,0) 62%), radial-gradient(ellipse 55% 80% at 92% 100%, rgba(255,209,134,0.95) 0%, rgba(255,209,134,0) 60%), radial-gradient(ellipse 70% 90% at 38% 108%, rgba(237,125,49,0.95) 0%, rgba(237,125,49,0) 65%), linear-gradient(135deg, #f59a4e 0%, #f28c4b 55%, #ed7d31 100%)" }}>
          <h2 className="text-white text-[34px] sm:text-[64px] font-semibold tracking-[-0.02em] leading-none">Depth Plus ✦</h2>
          <p className="mt-3 sm:mt-4 text-white/95 text-[10px] sm:text-[15px] font-medium tracking-[0.08em] sm:tracking-[0.12em] leading-[1.7]">MODE A — DEPTH&nbsp;&nbsp;·&nbsp;&nbsp;MODE B — FLASH-BLOCK</p>
        </section>

        <section className="mt-8 max-w-[1200px]">
          <p className="text-[14px] text-[#aaaaaa]">Product Designer · Video Editor</p>
          <p className="mt-2 max-w-[820px] text-[18px] sm:text-[22px] font-medium leading-[1.4] tracking-[-0.01em]">I built a repeatable editing system so a creator's best ideas travel further — message first, effects second.</p>
        </section>

        <section className="mt-12 sm:mt-24 max-w-[1200px]">
          <SectionTitle eyebrow="OVERVIEW" title="What Depth Plus is" />
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 text-[16px] sm:text-[17px] leading-[1.65] text-[#555555]">
            <p>Depth Plus is my locked editing system for raw talking-head and class videos. Instead of decorating a clip with boxes, pills and stock B-roll, it treats typography as part of the scene: big hero words live at a depth — behind the speaker, or in the empty space in front — while the person, the voice and the captions stay perfectly in sync.</p>
            <p>The problem it solves is distribution. Many teachers and creators have rich, valuable content but weak reach. A 15-minute class holds ten strong ideas; Depth Plus turns each one into a short that hooks in seconds, reads clearly on mute, and still sounds like the person who said it.</p>
          </div>
        </section>

        <section className="mt-12 sm:mt-24 max-w-[1200px]">
          <SectionTitle eyebrow="TWO MODES" title="Depth, or Flash-Block" />
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {modes.map((m) => (
              <article key={m.tag} className="border border-[#e6e6e6] p-5 sm:p-9">
                <p className="text-[13px] font-medium tracking-[0.1em] text-[#f2762e]">{m.tag}</p>
                <h3 className="mt-3 text-[28px] font-semibold tracking-[-0.01em]">{m.title}</h3>
                <p className="mt-3 text-[16px] leading-[1.6] text-[#666666]">{m.body}</p>
              </article>
            ))}
          </div>
          <p className="mt-6 max-w-[820px] text-[16px] leading-[1.65] text-[#555555]">The modes switch at act changes, never mid-sentence. Whichever mode is on screen, the shared core does not change: natural layout, synced footage only, verbatim single-baseline captions, flash transitions, and no B-roll covering speech.</p>
        </section>

        <section className="mt-12 sm:mt-24 max-w-[1200px] grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12">
          <div>
            <SectionTitle eyebrow="CAPTION SYSTEM" title="Words you can trust" />
            <p className="mt-5 text-[16px] sm:text-[17px] leading-[1.65] text-[#555555]">Captions are verbatim — exactly what was said, locked to word timings, on one clean baseline. Names are spelled the way their owners spell them. A viewer watching on mute reads the same message a listener hears, and nothing on screen contradicts the voice.</p>
          </div>
          <div>
            <SectionTitle eyebrow="SOUND DESIGN" title="Designed, not placed" />
            <p className="mt-5 text-[16px] sm:text-[17px] leading-[1.65] text-[#555555]">Music is an edited bed, not a song dropped underneath: loud where the energy rises, cut out where a line needs air, with flash transitions marking the turns. Sound carries the speed of the edit, so the video feels fast without feeling rushed.</p>
          </div>
        </section>

        <section className="mt-12 sm:mt-24 max-w-[1200px]">
          <SectionTitle eyebrow="WORKFLOW" title="How a raw video becomes a short" />
          <div className="mt-8 border-t border-[#e6e6e6]">
            {workflow.map(([n, t, b]) => (
              <div key={n} className="grid grid-cols-[52px_1fr] sm:grid-cols-[72px_280px_1fr] gap-4 sm:gap-8 py-6 border-b border-[#e6e6e6]">
                <span className="text-[14px] font-medium text-[#f2762e] pt-1">{n}</span>
                <h3 className="text-[19px] sm:text-[21px] font-semibold tracking-[-0.01em]">{t}</h3>
                <p className="col-span-2 sm:col-span-1 text-[16px] leading-[1.6] text-[#666666]">{b}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12 sm:mt-24 max-w-[1200px]">
          <SectionTitle eyebrow="WHO IT IS FOR" title="Rich content, low distribution" />
          <p className="mt-5 max-w-[820px] text-[16px] sm:text-[17px] leading-[1.65] text-[#555555]">Depth Plus was built first for education creators — teachers whose classes deserve a bigger audience — and works for any talking-head creator: podcast hosts, coaches and founders. Because the system is repeatable and AI-assisted, delivery is much faster than a traditional edit, without losing the speaker's own words or face.</p>
        </section>

        <section className="mt-12 sm:mt-24 max-w-[1200px] border-t border-[#e6e6e6] pt-8 grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
          {perspectives.map((item) => (
            <article key={item.number}>
              <p className="text-[14px] font-medium text-[#f2762e]">{item.number}</p>
              <h3 className="mt-3 text-[24px] font-semibold tracking-[-0.01em]">{item.title}</h3>
              <p className="mt-3 text-[16px] leading-[1.55] text-[#777777]">{item.body}</p>
            </article>
          ))}
        </section>

        <div className="mt-16 sm:mt-20 max-w-[1200px] flex flex-wrap items-center gap-4">
          <button type="button" onClick={onBack} className="rounded-full bg-[#111111] text-white text-[15px] font-medium px-6 py-3 hover:bg-black transition-colors cursor-pointer">← Back to Build</button>
          <a href="mailto:turashahsan8@gmail.com" className="text-[15px] font-medium hover:text-[#ff5100] transition-colors">Want this for your content? Book a meeting ↗</a>
        </div>

        <footer className="mt-12 sm:mt-24 max-w-[1200px] border-t border-[#e6e6e6] pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[15px]">
          <span className="font-medium">Turash Ahsan ✦ 2x</span>
          <span className="text-[#999999]">turashahsan.vercel.app</span>
          <a href="mailto:turashahsan8@gmail.com" className="font-medium hover:text-[#ff5100] transition-colors">Book a meeting ↗</a>
        </footer>
      </main>
    </div>
  );
}
