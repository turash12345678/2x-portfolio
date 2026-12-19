/**
 * TenMinuteSchoolCover — the main cover from SHORIF's Figma F2 frame,
 * recreated in CSS: a dark navy title card with soft aurora glows
 * (blue top-left, green right, faint red low) and the white
 * "10 MINUTE SCHOOL" wordmark, red play triangle inside the "0".
 * Used as the first project cover on Case Story and as the hero
 * cover inside the 10 Minute School case study.
 */
export default function TenMinuteSchoolCover({
  rounded = "rounded-[8px]",
}: {
  rounded?: string;
}) {
  return (
    <div
      className={`relative aspect-[16/9] w-full overflow-hidden bg-[#050914] ${rounded}`}
      role="img"
      aria-label="10 Minute School — Live Class UI Redesign cover"
    >
      {/* Aurora glows */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 62% 58% at 18% 0%, rgba(37,99,235,0.55) 0%, rgba(14,116,233,0.22) 42%, rgba(5,9,20,0) 72%)," +
            "radial-gradient(ellipse 58% 66% at 88% 62%, rgba(22,197,94,0.42) 0%, rgba(21,163,74,0.16) 45%, rgba(5,9,20,0) 74%)," +
            "radial-gradient(ellipse 52% 46% at 46% 112%, rgba(224,36,36,0.34) 0%, rgba(190,24,93,0.14) 48%, rgba(5,9,20,0) 76%)," +
            "linear-gradient(160deg, #0a1128 0%, #050914 55%, #04070f 100%)",
        }}
      />
      {/* Soft top sheen */}
      <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/[0.06] to-transparent" />

      {/* Wordmark */}
      <div className="absolute inset-0 flex items-center justify-center px-6">
        <div
          className="flex items-center gap-[0.32em] text-white select-none"
          style={{ fontFamily: "Inter, sans-serif" }}
        >
          <span className="relative inline-flex items-baseline font-bold leading-none tracking-[-0.04em] text-[clamp(34px,7.2vw,84px)]">
            1
            <span className="relative inline-block">
              0
              {/* Red play triangle inside the 0 */}
              <span
                aria-hidden="true"
                className="absolute left-1/2 top-[54%] -translate-x-1/2 -translate-y-1/2"
                style={{
                  width: 0,
                  height: 0,
                  borderTop: "0.11em solid transparent",
                  borderBottom: "0.11em solid transparent",
                  borderLeft: "0.17em solid #e02424",
                }}
              />
            </span>
          </span>
          <span className="flex flex-col font-bold uppercase leading-[1.04] tracking-[0.14em] text-[clamp(13px,2.6vw,30px)]">
            <span>Minute</span>
            <span>School</span>
          </span>
        </div>
      </div>
    </div>
  );
}
