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

export default function DepthPlus({ onBack }: DepthPlusProps) {
  return (
    <div
      className="min-h-screen bg-[#fefefe] text-[#111111]"
      style={{ fontFamily: "Inter, sans-serif" }}
    >
      <header className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-16 pt-6 sm:pt-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-5 sm:gap-8">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Playground"
            className="font-bold text-[26px] sm:text-[29px] tracking-[-1.1755px] leading-none cursor-pointer hover:opacity-80 transition-opacity"
            style={{ fontFamily: "'Inclusive Sans', sans-serif" }}
          >
            2x<span className="text-[#ff5100]">.</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="text-[15px] sm:text-[17px] font-medium text-[#999999] hover:text-black transition-colors cursor-pointer"
          >
            Playground
          </button>
          <span className="hidden sm:inline text-[15px] sm:text-[17px] font-medium text-black">
            Case Story
          </span>
        </div>
        <a
          href="mailto:turashahsan8@gmail.com"
          className="shrink-0 rounded-full bg-[#111111] text-white text-[14px] sm:text-[15px] font-medium px-5 py-2.5 hover:bg-black transition-colors"
        >
          Contact
        </a>
      </header>

      <main className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-16 pb-16 sm:pb-24">
        <section className="pt-14 sm:pt-20 lg:pt-24 max-w-[1200px]">
          <p className="text-[13px] sm:text-[14px] font-medium tracking-[0.08em] text-[#999999]">
            CASE STORY ✦ SHORT-FORM EDITING SYSTEM
          </p>
          <h1 className="mt-4 text-[52px] sm:text-[76px] lg:text-[88px] font-semibold tracking-[-0.03em] leading-[1.02]">
            Depth Plus.
          </h1>
          <p className="mt-2 text-[28px] sm:text-[40px] font-medium tracking-[-0.02em] leading-[1.15] text-[#999999]">
            Editing that keeps the message in front.
          </p>
          <p className="mt-6 max-w-[760px] text-[16px] sm:text-[17px] leading-[1.65] text-[#777777]">
            A repeatable system for turning long classes and podcasts into
            shorts — hero type inside the scene, verbatim captions locked to
            the voice, and no footage covering the words being spoken.
          </p>
        </section>

        <section
          aria-label="Depth Plus cover"
          className="mt-10 sm:mt-14 relative overflow-hidden max-w-[1200px] aspect-[2/1] min-h-[320px] flex flex-col items-center justify-center text-center px-6"
          style={{
            background:
              "radial-gradient(ellipse 60% 80% at 12% 0%, rgba(183,166,232,0.95) 0%, rgba(183,166,232,0) 60%), radial-gradient(ellipse 55% 75% at 88% 8%, rgba(242,167,195,0.95) 0%, rgba(242,167,195,0) 62%), radial-gradient(ellipse 55% 80% at 92% 100%, rgba(255,209,134,0.95) 0%, rgba(255,209,134,0) 60%), radial-gradient(ellipse 70% 90% at 38% 108%, rgba(237,125,49,0.95) 0%, rgba(237,125,49,0) 65%), linear-gradient(135deg, #f59a4e 0%, #f28c4b 55%, #ed7d31 100%)",
          }}
        >
          <h2 className="text-white text-[40px] sm:text-[64px] font-semibold tracking-[-0.02em] leading-none">
            Depth Plus ✦
          </h2>
          <p className="mt-4 text-white/95 text-[12px] sm:text-[15px] font-medium tracking-[0.12em]">
            MODE A — DEPTH&nbsp;&nbsp;·&nbsp;&nbsp;MODE B — FLASH-BLOCK
          </p>
        </section>

        <section className="mt-8 max-w-[1200px]">
          <p className="text-[14px] text-[#aaaaaa]">
            Product Designer · Video Editor
          </p>
          <p className="mt-2 max-w-[820px] text-[20px] sm:text-[22px] font-medium leading-[1.4] tracking-[-0.01em]">
            I built a repeatable editing system so a creator's best ideas
            travel further — message first, effects second.
          </p>
        </section>

        <section className="mt-14 sm:mt-20 max-w-[1200px] border-t border-[#e6e6e6] pt-8 grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
          {perspectives.map((item) => (
            <article key={item.number}>
              <p className="text-[14px] font-medium text-[#f2762e]">
                {item.number}
              </p>
              <h3 className="mt-3 text-[24px] font-semibold tracking-[-0.01em]">
                {item.title}
              </h3>
              <p className="mt-3 text-[16px] leading-[1.55] text-[#777777]">
                {item.body}
              </p>
            </article>
          ))}
        </section>

        <footer className="mt-16 sm:mt-24 max-w-[1200px] border-t border-[#e6e6e6] pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[15px]">
          <span className="font-medium">Turash Ahsan ✦ 2x</span>
          <span className="text-[#999999]">turashahsan.vercel.app</span>
          <a
            href="mailto:turashahsan8@gmail.com"
            className="font-medium hover:text-[#ff5100] transition-colors"
          >
            Book a meeting ↗
          </a>
        </footer>
      </main>
    </div>
  );
}
