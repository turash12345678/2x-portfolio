import type { ReactNode } from "react";

/**
 * Build posters — "Three Planes" editorial system.
 * Reference direction: Swiss editorial posters (Müller-Brockmann scale,
 * Crouwel meta grid, fragmented/occluding letterforms). The title is the
 * diagram: solid type behind a subject slab, outline type in front,
 * verbatim caption on a single baseline with a playhead.
 * No gradient, no pill, no shadow — typography inside the scene.
 */

const outlineText = {
  color: "transparent",
  WebkitTextStroke: "2px #b9b9b4",
} as const;

function MetaRow({
  left,
  right,
}: {
  left: string;
  right: string;
}) {
  return (
    <>
      <div className="absolute left-[4.5%] right-[4.5%] top-[6.5%] flex items-baseline justify-between gap-4">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] sm:text-[13px]">
          {left}
        </span>
        <span className="hidden text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a8a86] min-[480px]:block sm:text-[13px]">
          {right}
        </span>
      </div>
      <div className="absolute left-[4.5%] right-[4.5%] top-[13.5%] h-px bg-[#d8d8d3]" />
    </>
  );
}

function CaptionBaseline({
  accent,
  children,
  timecode,
}: {
  accent: string;
  children: ReactNode;
  timecode: string;
}) {
  return (
    <div className="absolute bottom-[11%] left-[4.5%] right-[4.5%]">
      <p className="text-[15px] font-semibold lowercase leading-none tracking-[-0.01em] text-[#111111] sm:text-[22px] lg:text-[27px]">
        {children}
      </p>
      <div className="relative mt-2.5 h-[10px] border-t border-[#111111]">
        <div
          className="absolute inset-x-0 top-0 h-[10px] opacity-70"
          style={{
            background:
              "repeating-linear-gradient(to right, #d8d8d3 0, #d8d8d3 1px, transparent 1px, transparent 40px)",
          }}
        />
        <span
          className="absolute -top-[26px] left-[57%] block h-[36px] w-[2px]"
          style={{ background: accent }}
        />
        <span
          className="absolute -top-[31px] left-[57%] block h-[7px] w-[7px] -translate-x-[2.5px] rounded-full"
          style={{ background: accent }}
        />
        <span className="absolute left-[58.5%] top-[3px] text-[10px] font-medium tabular-nums text-[#8a8a86] sm:text-[12px]">
          {timecode}
        </span>
      </div>
    </div>
  );
}

function FooterMeta({ left, right }: { left: string; right: string }) {
  return (
    <div className="absolute bottom-[3.5%] left-[4.5%] right-[4.5%] flex items-baseline justify-between gap-4">
      <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8a8a86] sm:text-[12px]">
        {left}
      </span>
      <span className="hidden text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8a8a86] min-[480px]:block sm:text-[12px]">
        {right}
      </span>
    </div>
  );
}

export function DepthPlusPoster() {
  return (
    <span className="relative block aspect-[2/1] min-h-[260px] w-full overflow-hidden bg-[#f4f4f2] text-left sm:min-h-[320px]">
      <MetaRow left="2x. — Case Story / 01" right="Short-form editing system" />

      {/* Plane 1 — hero type behind the subject */}
      <span className="absolute left-[4%] top-[19%] block text-[clamp(58px,15.5vw,196px)] font-bold uppercase leading-[0.82] tracking-[-0.04em] text-[#111111] transition-transform duration-700 ease-out group-hover:-translate-x-1.5 motion-reduce:transition-none">
        Depth
      </span>

      {/* Plane 2 — the subject slab occludes the type */}
      <span className="absolute left-[62%] top-[17%] block h-[63%] w-[15%] bg-[#262729]">
        <span className="absolute bottom-3 left-2 text-[8px] font-semibold uppercase tracking-[0.14em] text-white/50 [writing-mode:vertical-rl] sm:text-[10px]">
          Subject plane
        </span>
      </span>

      {/* Plane 3 — outline type crosses in front */}
      <span
        className="absolute left-[26%] top-[50%] z-10 block text-[clamp(58px,15.5vw,196px)] font-bold uppercase leading-[0.82] tracking-[-0.04em] transition-transform duration-700 ease-out group-hover:translate-x-2.5 motion-reduce:transition-none"
        style={outlineText}
      >
        Plus
        <span
          className="align-top text-[0.34em] font-bold text-[#e02424]"
          style={{ WebkitTextStroke: "0px transparent" }}
        >
          +
        </span>
      </span>

      <CaptionBaseline accent="#e02424" timecode="00:00:03:12">
        <span className="underline decoration-[#e02424] decoration-[3px] underline-offset-4">
          message
        </span>{" "}
        first. then the type moves.
      </CaptionBaseline>
      <FooterMeta
        left="Mode A — Depth / Mode B — Flash-Block"
        right="Verbatim captions · EdTech creators"
      />
    </span>
  );
}

const blocks: Array<{ left: string; bottom: string; fill: string }> = [
  { left: "58%", bottom: "34%", fill: "transparent" },
  { left: "63.5%", bottom: "34%", fill: "transparent" },
  { left: "69%", bottom: "34%", fill: "#111111" },
  { left: "63.5%", bottom: "46%", fill: "transparent" },
  { left: "69%", bottom: "46%", fill: "#2f9e44" },
  { left: "74.5%", bottom: "46%", fill: "transparent" },
  { left: "69%", bottom: "58%", fill: "transparent" },
  { left: "74.5%", bottom: "58%", fill: "#2f9e44" },
  { left: "80%", bottom: "58%", fill: "transparent" },
  { left: "80%", bottom: "70%", fill: "#111111" },
];

export function MinecraftPoster() {
  return (
    <span className="relative block aspect-[2/1] min-h-[260px] w-full overflow-hidden bg-[#f4f4f2] text-left sm:min-h-[320px]">
      <MetaRow left="2x. — Build / 02" right="Infinite canvas" />

      <span className="absolute left-[4%] top-[19%] block text-[clamp(44px,12vw,150px)] font-bold uppercase leading-[0.82] tracking-[-0.04em] text-[#111111] transition-transform duration-700 ease-out group-hover:-translate-x-1.5 motion-reduce:transition-none">
        Infinite
      </span>

      {/* Stepped block field — geometry, not a game screenshot */}
      {blocks.map((b, i) => (
        <span
          key={i}
          className="absolute block aspect-square w-[5%] border border-[#c9c9c4] transition-transform duration-500 ease-out group-hover:-translate-y-1 motion-reduce:transition-none"
          style={{
            left: b.left,
            bottom: b.bottom,
            background: b.fill,
            transitionDelay: `${i * 30}ms`,
          }}
        />
      ))}

      <span
        className="absolute left-[26%] top-[50%] z-10 block text-[clamp(44px,12vw,150px)] font-bold uppercase leading-[0.82] tracking-[-0.04em] transition-transform duration-700 ease-out group-hover:translate-x-2.5 motion-reduce:transition-none"
        style={outlineText}
      >
        Canvas
      </span>

      <CaptionBaseline accent="#2f9e44" timecode="X 128 · Y 64">
        one{" "}
        <span className="underline decoration-[#2f9e44] decoration-[3px] underline-offset-4">
          canvas
        </span>
        . no edge.
      </CaptionBaseline>
      <FooterMeta left="Draw / Build / Play" right="Boards · Frames · Laser" />
    </span>
  );
}
