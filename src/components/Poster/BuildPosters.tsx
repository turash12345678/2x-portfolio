import type { ReactNode } from "react";

/**
 * Build posters — "Three Planes" editorial system on the original
 * warm/green gradient covers. The title is the diagram: solid white type
 * behind a dark subject slab, outline type crossing in front, verbatim
 * caption on a single baseline with a playhead. Meta text kept minimal
 * so DEPTH PLUS reads in one glance.
 */

const depthGradient =
  "radial-gradient(ellipse 60% 80% at 12% 0%, rgba(183,166,232,0.95) 0%, rgba(183,166,232,0) 60%), radial-gradient(ellipse 55% 75% at 88% 8%, rgba(242,167,195,0.95) 0%, rgba(242,167,195,0) 62%), radial-gradient(ellipse 55% 80% at 92% 100%, rgba(255,209,134,0.95) 0%, rgba(255,209,134,0) 60%), radial-gradient(ellipse 70% 90% at 38% 108%, rgba(237,125,49,0.95) 0%, rgba(237,125,49,0) 65%), linear-gradient(135deg, #f59a4e 0%, #f28c4b 55%, #ed7d31 100%)";

const minecraftGradient =
  "radial-gradient(ellipse 60% 80% at 10% 0%, rgba(167,232,183,0.95) 0%, rgba(167,232,183,0) 60%), radial-gradient(ellipse 55% 75% at 90% 10%, rgba(134,239,172,0.9) 0%, rgba(134,239,172,0) 62%), radial-gradient(ellipse 55% 80% at 92% 100%, rgba(253,224,171,0.95) 0%, rgba(253,224,171,0) 60%), radial-gradient(ellipse 70% 90% at 38% 108%, rgba(22,163,74,0.95) 0%, rgba(22,163,74,0) 65%), linear-gradient(135deg, #4ade80 0%, #22c55e 55%, #15803d 100%)";

const outlineText = {
  color: "transparent",
  WebkitTextStroke: "2.5px #ffffff",
} as const;

function MetaRow({ left }: { left: string }) {
  return (
    <>
      <div className="absolute left-[4.5%] right-[4.5%] top-[6.5%]">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white sm:text-[13px]">
          {left}
        </span>
      </div>
      <div className="absolute left-[4.5%] right-[4.5%] top-[13.5%] h-px bg-white/50" />
    </>
  );
}

function CaptionBaseline({
  accent,
  children,
}: {
  accent: string;
  children: ReactNode;
}) {
  return (
    <div className="absolute bottom-[8%] left-[4.5%] right-[4.5%]">
      <p className="text-[17px] font-semibold lowercase leading-none tracking-[-0.01em] text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.25)] sm:text-[24px] lg:text-[28px]">
        {children}
      </p>
      <div className="relative mt-3 h-[10px] border-t-2 border-white">
        <div
          className="absolute inset-x-0 top-0 h-[10px] opacity-80"
          style={{
            background:
              "repeating-linear-gradient(to right, rgba(255,255,255,0.7) 0, rgba(255,255,255,0.7) 1px, transparent 1px, transparent 40px)",
          }}
        />
        <span
          className="absolute -top-[28px] left-[57%] block h-[38px] w-[3px]"
          style={{ background: accent }}
        />
        <span
          className="absolute -top-[34px] left-[57%] block h-[8px] w-[8px] -translate-x-[2.5px] rounded-full"
          style={{ background: accent }}
        />
      </div>
    </div>
  );
}

export function DepthPlusPoster() {
  return (
    <span
      className="relative block aspect-[2/1] min-h-[260px] w-full overflow-hidden text-left sm:min-h-[320px]"
      style={{ background: depthGradient }}
    >
      <MetaRow left="2x. — 01" />

      {/* Plane 1 — hero type behind the subject */}
      <span className="absolute left-[4%] top-[19%] block text-[clamp(62px,16.5vw,210px)] font-bold uppercase leading-[0.82] tracking-[-0.04em] text-white transition-transform duration-700 ease-out group-hover:-translate-x-1.5 motion-reduce:transition-none">
        Depth
      </span>

      {/* Plane 2 — the subject slab occludes the type */}
      <span className="absolute left-[62%] top-[17%] block h-[63%] w-[15%] bg-[#262729]" />

      {/* Plane 3 — outline type crosses in front */}
      <span
        className="absolute left-[26%] top-[50%] z-10 block text-[clamp(62px,16.5vw,210px)] font-bold uppercase leading-[0.82] tracking-[-0.04em] transition-transform duration-700 ease-out group-hover:translate-x-2.5 motion-reduce:transition-none"
        style={outlineText}
      >
        Plus
        <span
          className="align-top text-[0.34em] font-bold text-[#111111]"
          style={{ WebkitTextStroke: "0px transparent" }}
        >
          +
        </span>
      </span>

      <CaptionBaseline accent="#111111">
        <span className="underline decoration-white decoration-[3px] underline-offset-4">
          message
        </span>{" "}
        first. then the type moves.
      </CaptionBaseline>
    </span>
  );
}

const blocks: Array<{ left: string; bottom: string; fill: string }> = [
  { left: "58%", bottom: "34%", fill: "transparent" },
  { left: "63.5%", bottom: "34%", fill: "transparent" },
  { left: "69%", bottom: "34%", fill: "#111111" },
  { left: "63.5%", bottom: "46%", fill: "transparent" },
  { left: "69%", bottom: "46%", fill: "#ffffff" },
  { left: "74.5%", bottom: "46%", fill: "transparent" },
  { left: "69%", bottom: "58%", fill: "transparent" },
  { left: "74.5%", bottom: "58%", fill: "#ffffff" },
  { left: "80%", bottom: "58%", fill: "transparent" },
  { left: "80%", bottom: "70%", fill: "#111111" },
];

export function MinecraftPoster() {
  return (
    <span
      className="relative block aspect-[2/1] min-h-[260px] w-full overflow-hidden text-left sm:min-h-[320px]"
      style={{ background: minecraftGradient }}
    >
      <MetaRow left="2x. — 02" />

      <span className="absolute left-[4%] top-[19%] block text-[clamp(48px,13vw,164px)] font-bold uppercase leading-[0.82] tracking-[-0.04em] text-white transition-transform duration-700 ease-out group-hover:-translate-x-1.5 motion-reduce:transition-none">
        Infinite
      </span>

      {/* Stepped block field — geometry, not a game screenshot */}
      {blocks.map((b, i) => (
        <span
          key={i}
          className="absolute block aspect-square w-[5%] border border-white/70 transition-transform duration-500 ease-out group-hover:-translate-y-1 motion-reduce:transition-none"
          style={{
            left: b.left,
            bottom: b.bottom,
            background: b.fill,
            transitionDelay: `${i * 30}ms`,
          }}
        />
      ))}

      <span
        className="absolute left-[26%] top-[50%] z-10 block text-[clamp(48px,13vw,164px)] font-bold uppercase leading-[0.82] tracking-[-0.04em] transition-transform duration-700 ease-out group-hover:translate-x-2.5 motion-reduce:transition-none"
        style={outlineText}
      >
        Canvas
      </span>

      <CaptionBaseline accent="#052e16">
        one{" "}
        <span className="underline decoration-white decoration-[3px] underline-offset-4">
          canvas
        </span>
        . no edge.
      </CaptionBaseline>
    </span>
  );
}
