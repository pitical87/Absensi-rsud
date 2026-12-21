import type { CSSProperties, ReactNode } from "react";
import type { HeroThemeKey } from "../../types/TemaType";

type ParticleCSSProperties = CSSProperties & {
  "--hero-fall-duration": string;
  "--hero-delay": string;
  "--hero-opacity": number;
  "--hero-sway": string;
  "--hero-sway-duration": string;
  "--hero-sway-delay": string;
  "--hero-rotate": string;
};

type TwinkleCSSProperties = CSSProperties & {
  "--twinkle-duration": string;
  "--twinkle-delay": string;
};

interface ParticleSeed {
  id: number;
  leftPercent: number;
  tier: number;
  fallDurationSec: number;
  fallDelaySec: number;
  swayPx: number;
  swayDurationSec: number;
  swayDelaySec: number;
}

const PARTICLE_SEEDS: ParticleSeed[] = Array.from({ length: 22 }, (_, index) => {
  const leftPercent = Number((((index * 43 + 7) % 94) + 3).toFixed(2));
  const tier = index % 3;
  const fallDurationSec = Number(
    (
      tier === 0
        ? 7.2 + (index % 4) * 0.7
        : tier === 1
          ? 5.6 + (index % 3) * 0.6
          : 4.5 + (index % 3) * 0.5
    ).toFixed(2),
  );
  const fallDelaySec = Number(
    (-(((index * 1.45) % fallDurationSec) + 0.1)).toFixed(2),
  );
  const swayPx = tier === 0 ? 8 : tier === 1 ? 12 : 16;
  const swayDurationSec = Number((2.6 + (index % 4) * 0.55).toFixed(2));
  const swayDelaySec = Number((-((index * 0.7) % swayDurationSec)).toFixed(2));

  return {
    id: index,
    leftPercent,
    tier,
    fallDurationSec,
    fallDelaySec,
    swayPx,
    swayDurationSec,
    swayDelaySec,
  };
});

const CHRISTMAS_BULBS = [
  { x: 26, y: 12, color: "#fde047", glow: "rgba(253, 224, 71, 0.75)", dur: "3.2s", delay: "0s" },
  { x: 64, y: 17, color: "#f87171", glow: "rgba(248, 113, 113, 0.75)", dur: "3.8s", delay: "-1.1s" },
  { x: 104, y: 13, color: "#4ade80", glow: "rgba(74, 222, 128, 0.75)", dur: "3.4s", delay: "-0.6s" },
  { x: 146, y: 18, color: "#fef08a", glow: "rgba(254, 240, 138, 0.75)", dur: "4.1s", delay: "-2.0s" },
  { x: 190, y: 12, color: "#7dd3fc", glow: "rgba(125, 211, 252, 0.75)", dur: "3.5s", delay: "-1.5s" },
  { x: 234, y: 18, color: "#fb7185", glow: "rgba(251, 113, 133, 0.75)", dur: "3.9s", delay: "-0.4s" },
  { x: 278, y: 13, color: "#fde047", glow: "rgba(253, 224, 71, 0.75)", dur: "3.1s", delay: "-1.8s" },
  { x: 320, y: 17, color: "#4ade80", glow: "rgba(74, 222, 128, 0.75)", dur: "4.0s", delay: "-0.9s" },
  { x: 362, y: 12, color: "#f87171", glow: "rgba(248, 113, 113, 0.75)", dur: "3.6s", delay: "-2.3s" },
];

const TWINKLE_STARS = [
  { top: "18%", right: "14%", size: 4, dur: "3.6s", delay: "-0.5s" },
  { top: "28%", right: "26%", size: 3, dur: "4.4s", delay: "-1.8s" },
  { top: "14%", left: "62%", size: 3, dur: "3.9s", delay: "-2.4s" },
  { top: "36%", right: "8%", size: 3.5, dur: "4.2s", delay: "-1.1s" },
];

function twinkleStyle(dur: string, delay: string): TwinkleCSSProperties {
  return {
    "--twinkle-duration": dur,
    "--twinkle-delay": delay,
  };
}

function CrystalSvg({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="block">
      <path
        d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07"
        stroke="#ffffff"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SparkleSvg({ size, color }: { size: number; color: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      aria-hidden="true"
      focusable="false"
      className="block">
      <path d="M12 1.5 L14.4 9.6 L22.5 12 L14.4 14.4 L12 22.5 L9.6 14.4 L1.5 12 L9.6 9.6 Z" />
    </svg>
  );
}

function PetalSvg({ size, color }: { size: number; color: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill={color}
      aria-hidden="true"
      focusable="false"
      className="block">
      <path d="M10 2 C14.5 5, 16 11, 10 18 C4 11, 5.5 5, 10 2 Z" />
    </svg>
  );
}

function MiniLanternSvg({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 1.25)}
      viewBox="0 0 16 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="block">
      <rect x="3" y="3" width="10" height="12" rx="4" fill="#fde68a" opacity="0.92" />
      <ellipse cx="8" cy="14" rx="3.2" ry="1.4" fill="#f59e0b" />
      <circle cx="8" cy="9" r="3" fill="#fffbeb" opacity="0.7" />
    </svg>
  );
}

function NatalBackdrop() {
  return (
    <>
      <div
        className="absolute -top-12 -right-10 h-44 w-44 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(253, 224, 71, 0.16) 0%, rgba(147, 197, 253, 0.08) 48%, transparent 72%)",
        }}
      />
      <div
        className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(186, 230, 253, 0.18) 0%, transparent 70%)",
        }}
      />

      {TWINKLE_STARS.map((star, idx) => (
        <span
          key={idx}
          className="hero-twinkle absolute rounded-full bg-amber-100/80"
          style={{
            top: star.top,
            right: star.right,
            left: star.left,
            width: star.size,
            height: star.size,
            ...twinkleStyle(star.dur, star.delay),
          }}
        />
      ))}

      <svg
        viewBox="0 0 388 34"
        preserveAspectRatio="none"
        className="absolute top-0 inset-x-0 h-7 w-full">
        <path
          d="M0 4 Q 46 21 96 9 T 194 10 T 292 10 T 388 4"
          fill="none"
          stroke="rgba(255, 255, 255, 0.28)"
          strokeWidth="1.2"
        />
        {CHRISTMAS_BULBS.map((bulb, index) => (
          <g
            key={index}
            className="hero-twinkle"
            style={twinkleStyle(bulb.dur, bulb.delay)}>
            <circle cx={bulb.x} cy={bulb.y + 3} r="6" fill={bulb.glow} opacity="0.32" />
            <rect
              x={bulb.x - 1.4}
              y={bulb.y - 1.5}
              width="2.8"
              height="2.6"
              rx="0.6"
              fill="rgba(226, 232, 240, 0.75)"
            />
            <circle cx={bulb.x} cy={bulb.y + 3.2} r="2.7" fill={bulb.color} />
          </g>
        ))}
      </svg>

      <svg
        viewBox="0 0 400 100"
        preserveAspectRatio="xMidYMax slice"
        className="absolute bottom-0 inset-x-0 h-24 w-full">
        <g fill="rgba(15, 23, 42, 0.18)">
          <polygon points="34,54 20,82 48,82" />
          <polygon points="34,42 23,66 45,66" />
          <polygon points="34,33 26,52 42,52" />
        </g>
        <g fill="rgba(15, 23, 42, 0.13)">
          <polygon points="64,66 54,88 74,88" />
          <polygon points="64,56 57,74 71,74" />
        </g>
        <g fill="rgba(15, 23, 42, 0.22)">
          <polygon points="354,46 334,88 374,88" />
          <polygon points="354,32 338,68 370,68" />
          <polygon points="354,20 342,48 366,48" />
        </g>
        <path
          d="M354 10 L355.7 14.3 L360.2 14.6 L356.7 17.5 L357.8 21.8 L354 19.4 L350.2 21.8 L351.3 17.5 L347.8 14.6 L352.3 14.3 Z"
          fill="#fde047"
          opacity="0.9"
        />
        <circle cx="348" cy="48" r="1.8" fill="#fca5a5" opacity="0.85" />
        <circle cx="359" cy="56" r="1.8" fill="#fde047" opacity="0.85" />
        <circle cx="346" cy="68" r="1.8" fill="#86efac" opacity="0.85" />
        <circle cx="362" cy="74" r="1.8" fill="#fca5a5" opacity="0.85" />
        <g fill="rgba(15, 23, 42, 0.14)">
          <polygon points="322,64 311,88 333,88" />
          <polygon points="322,52 314,72 330,72" />
        </g>
        <path
          d="M0 86 Q 95 72 195 85 T 400 80 L 400 100 L 0 100 Z"
          fill="rgba(255, 255, 255, 0.14)"
        />
        <path
          d="M0 93 Q 120 82 245 92 T 400 89 L 400 100 L 0 100 Z"
          fill="rgba(255, 255, 255, 0.22)"
        />
      </svg>
    </>
  );
}

function IslamicBackdrop({ withKetupat }: { withKetupat: boolean }) {
  return (
    <>
      <div
        className="absolute -top-12 -right-8 h-48 w-48 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(251, 191, 36, 0.22) 0%, rgba(16, 185, 129, 0.08) 52%, transparent 72%)",
        }}
      />

      {/* Bulan sabit & lentera gantung atas */}
      <svg
        viewBox="0 0 388 80"
        preserveAspectRatio="xMidYMin slice"
        className="absolute top-0 inset-x-0 h-20 w-full">
        {/* Bulan sabit kanan atas */}
        <path
          d="M348 16 A16 16 0 1 0 364 40 A12.5 12.5 0 1 1 348 16 Z"
          fill="#fde68a"
          opacity="0.85"
        />
        {/* Lentera kiri & kanan */}
        <g className="hero-twinkle" style={twinkleStyle("3.6s", "-0.4s")}>
          <line x1="30" y1="0" x2="30" y2="16" stroke="rgba(253, 230, 138, 0.55)" strokeWidth="1" />
          <polygon points="30,15 35,21 33,31 27,31 25,21" fill="#fbbf24" opacity="0.85" />
          <circle cx="30" cy="24" r="2.2" fill="#fffbeb" />
        </g>
        <g className="hero-twinkle" style={twinkleStyle("4.1s", "-1.6s")}>
          <line x1="306" y1="0" x2="306" y2="13" stroke="rgba(253, 230, 138, 0.55)" strokeWidth="1" />
          <polygon points="306,12 311,18 309,28 303,28 301,18" fill="#fbbf24" opacity="0.85" />
          <circle cx="306" cy="21" r="2.2" fill="#fffbeb" />
        </g>

        {/* Ketupat kecil khas Idul Fitri */}
        {withKetupat && (
          <g opacity="0.72">
            <line x1="274" y1="0" x2="274" y2="14" stroke="rgba(253, 230, 138, 0.5)" strokeWidth="1" />
            <polygon
              points="274,14 283,23 274,32 265,23"
              fill="#a3e635"
              stroke="#fef08a"
              strokeWidth="1"
            />
            <line x1="269.5" y1="18.5" x2="278.5" y2="27.5" stroke="#365314" strokeWidth="0.8" />
            <line x1="278.5" y1="18.5" x2="269.5" y2="27.5" stroke="#365314" strokeWidth="0.8" />
          </g>
        )}
      </svg>

      {/* Siluet kubah masjid & menara lembut di dasar card */}
      <svg
        viewBox="0 0 400 96"
        preserveAspectRatio="xMidYMax slice"
        className="absolute bottom-0 inset-x-0 h-24 w-full">
        <g fill="rgba(2, 44, 34, 0.24)">
          <rect x="28" y="42" width="10" height="54" />
          <polygon points="33,26 26,42 40,42" />
          <path d="M58 96 L58 64 Q88 30 118 64 L118 96 Z" />
          <path d="M276 96 L276 58 Q318 18 360 58 L360 96 Z" />
          <rect x="370" y="38" width="10" height="58" />
          <polygon points="375,22 368,38 382,38" />
        </g>
        <path
          d="M0 84 Q 100 72 200 84 T 400 82 L 400 96 L 0 96 Z"
          fill="rgba(253, 230, 138, 0.1)"
        />
      </svg>
    </>
  );
}

function KonghucuBackdrop() {
  return (
    <>
      <div
        className="absolute -top-10 -right-10 h-44 w-44 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(253, 224, 71, 0.24) 0%, rgba(248, 113, 113, 0.1) 50%, transparent 72%)",
        }}
      />

      {/* Lampion merah-emas gantung di atas */}
      <svg
        viewBox="0 0 388 54"
        preserveAspectRatio="none"
        className="absolute top-0 inset-x-0 h-12 w-full">
        <path
          d="M0 5 Q 97 18 194 7 T 388 5"
          fill="none"
          stroke="rgba(253, 224, 71, 0.45)"
          strokeWidth="1.2"
        />
        {[
          { x: 42, y: 12, dur: "3.4s", delay: "0s" },
          { x: 132, y: 15, dur: "3.9s", delay: "-1.2s" },
          { x: 262, y: 15, dur: "3.6s", delay: "-0.7s" },
          { x: 348, y: 12, dur: "4.0s", delay: "-1.9s" },
        ].map((l, i) => (
          <g key={i} className="hero-twinkle" style={twinkleStyle(l.dur, l.delay)}>
            <line x1={l.x} y1={l.y - 6} x2={l.x} y2={l.y} stroke="#fde047" strokeWidth="1.2" />
            <rect x={l.x - 4} y={l.y} width="8" height="2.4" rx="0.8" fill="#fbbf24" />
            <ellipse cx={l.x} cy={l.y + 9} rx="9.5" ry="7.2" fill="#ef4444" stroke="#fde047" strokeWidth="1" />
            <ellipse cx={l.x} cy={l.y + 9} rx="4" ry="7" fill="none" stroke="rgba(253, 224, 71, 0.55)" strokeWidth="0.9" />
            <rect x={l.x - 3.5} y={l.y + 15.5} width="7" height="2" rx="0.6" fill="#fbbf24" />
            <line x1={l.x} y1={l.y + 17.5} x2={l.x} y2={l.y + 24} stroke="#fde047" strokeWidth="1.3" />
          </g>
        ))}
      </svg>

      {/* Awan keberuntungan emas lembut di dasar card */}
      <svg
        viewBox="0 0 400 84"
        preserveAspectRatio="xMidYMax slice"
        className="absolute bottom-0 inset-x-0 h-20 w-full">
        <path
          d="M0 72 Q 30 56 62 68 Q 92 52 126 66 Q 160 54 196 68 Q 232 52 268 68 Q 304 54 342 66 Q 372 54 400 66 L 400 84 L 0 84 Z"
          fill="rgba(253, 224, 71, 0.14)"
        />
        <path
          d="M0 78 Q 50 66 104 76 T 212 74 T 320 76 T 400 72 L 400 84 L 0 84 Z"
          fill="rgba(254, 240, 138, 0.16)"
        />
      </svg>
    </>
  );
}

function KemerdekaanBackdrop() {
  return (
    <>
      <div
        className="absolute -top-12 -right-10 h-44 w-44 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255, 255, 255, 0.18) 0%, rgba(253, 224, 71, 0.08) 52%, transparent 72%)",
        }}
      />

      {/* Pita Merah-Putih berkibar di tepi atas */}
      <svg
        viewBox="0 0 400 32"
        preserveAspectRatio="none"
        className="absolute top-0 inset-x-0 h-7 w-full">
        <path
          d="M0 0 L400 0 L400 10 Q 300 22 200 11 T 0 14 Z"
          fill="rgba(255, 255, 255, 0.24)"
        />
        <path
          d="M0 10 Q 100 20 200 11 T 400 10 L400 16 Q 300 26 200 16 T 0 19 Z"
          fill="rgba(254, 226, 226, 0.22)"
        />
      </svg>

      {/* Siluet Monas & sinar kemerdekaan lembut di kanan bawah */}
      <svg
        viewBox="0 0 400 110"
        preserveAspectRatio="xMidYMax slice"
        className="absolute bottom-0 inset-x-0 h-24 w-full">
        <g fill="rgba(255, 255, 255, 0.15)">
          {/* Cawan & tugu Monas */}
          <polygon points="354,18 357,26 351,26" fill="#fde047" opacity="0.85" />
          <polygon points="352,27 356,27 358,76 350,76" />
          <polygon points="338,76 370,76 364,84 344,84" />
          <rect x="330" y="84" width="48" height="10" rx="2" />
          <rect x="320" y="94" width="68" height="16" />
        </g>
        <path
          d="M0 96 Q 110 82 220 94 T 400 90 L 400 110 L 0 110 Z"
          fill="rgba(255, 255, 255, 0.16)"
        />
      </svg>
    </>
  );
}

function NyepiBackdrop() {
  return (
    <>
      <div
        className="absolute -top-10 -right-10 h-44 w-44 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(254, 249, 195, 0.22) 0%, rgba(129, 140, 248, 0.1) 52%, transparent 72%)",
        }}
      />

      {TWINKLE_STARS.map((star, idx) => (
        <span
          key={idx}
          className="hero-twinkle absolute rounded-full bg-amber-100/90"
          style={{
            top: star.top,
            right: star.right,
            left: star.left,
            width: star.size,
            height: star.size,
            ...twinkleStyle(star.dur, star.delay),
          }}
        />
      ))}

      {/* Bulan purnama tenang */}
      <div
        className="absolute top-4 right-5 h-10 w-10 rounded-full bg-amber-100/85"
        style={{ boxShadow: "0 0 24px rgba(254, 240, 138, 0.45)" }}
      />

      {/* Siluet Candi Bentar Bali di dasar card */}
      <svg
        viewBox="0 0 400 96"
        preserveAspectRatio="xMidYMax slice"
        className="absolute bottom-0 inset-x-0 h-24 w-full">
        <g fill="rgba(15, 23, 42, 0.28)">
          {/* Candi Bentar kiri */}
          <polygon points="318,96 318,52 325,52 325,42 331,42 331,32 336,32 336,96" />
          {/* Candi Bentar kanan */}
          <polygon points="348,96 348,32 353,32 353,42 359,42 359,52 366,52 366,96" />
        </g>
        <path
          d="M0 86 Q 115 74 220 86 T 400 82 L 400 96 L 0 96 Z"
          fill="rgba(199, 210, 254, 0.12)"
        />
      </svg>
    </>
  );
}

function WaisakBackdrop() {
  return (
    <>
      <div
        className="absolute -bottom-12 right-4 h-44 w-44 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(251, 191, 36, 0.24) 0%, rgba(192, 132, 252, 0.1) 55%, transparent 75%)",
        }}
      />

      {/* Siluet teratai bercahaya di kanan bawah */}
      <svg
        viewBox="0 0 400 96"
        preserveAspectRatio="xMidYMax slice"
        className="absolute bottom-0 inset-x-0 h-24 w-full">
        <g fill="rgba(253, 230, 138, 0.18)">
          <path d="M336 86 C322 68, 326 42, 336 30 C346 42, 350 68, 336 86 Z" />
          <path d="M336 86 C312 76, 304 56, 310 42 C324 50, 334 68, 336 86 Z" />
          <path d="M336 86 C360 76, 368 56, 362 42 C348 50, 338 68, 336 86 Z" />
          <path d="M336 88 C302 86, 290 72, 292 62 C308 64, 326 74, 336 88 Z" />
          <path d="M336 88 C370 86, 382 72, 380 62 C364 64, 346 74, 336 88 Z" />
        </g>
        <path
          d="M0 88 Q 130 78 260 88 T 400 86 L 400 96 L 0 96 Z"
          fill="rgba(254, 240, 138, 0.12)"
        />
      </svg>
    </>
  );
}

function TahunBaruBackdrop() {
  return (
    <>
      {/* Kembang api halus kanan atas */}
      <svg
        viewBox="0 0 400 100"
        preserveAspectRatio="xMidYMin slice"
        className="absolute top-0 inset-x-0 h-24 w-full">
        <g
          className="hero-twinkle"
          style={twinkleStyle("3.4s", "-0.3s")}
          stroke="#fde047"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.72">
          <line x1="342" y1="30" x2="342" y2="14" />
          <line x1="342" y1="30" x2="342" y2="46" />
          <line x1="342" y1="30" x2="326" y2="30" />
          <line x1="342" y1="30" x2="358" y2="30" />
          <line x1="342" y1="30" x2="331" y2="19" />
          <line x1="342" y1="30" x2="353" y2="41" />
          <line x1="342" y1="30" x2="353" y2="19" />
          <line x1="342" y1="30" x2="331" y2="41" />
        </g>
        <g
          className="hero-twinkle"
          style={twinkleStyle("4.2s", "-1.5s")}
          stroke="#7dd3fc"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.6">
          <line x1="292" y1="22" x2="292" y2="12" />
          <line x1="292" y1="22" x2="292" y2="32" />
          <line x1="292" y1="22" x2="282" y2="22" />
          <line x1="292" y1="22" x2="302" y2="22" />
          <line x1="292" y1="22" x2="285" y2="15" />
          <line x1="292" y1="22" x2="299" y2="29" />
          <line x1="292" y1="22" x2="299" y2="15" />
          <line x1="292" y1="22" x2="285" y2="29" />
        </g>
      </svg>

      <div
        className="absolute -bottom-10 -right-10 h-44 w-44 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(250, 204, 21, 0.16) 0%, transparent 70%)",
        }}
      />
    </>
  );
}

function PancasilaBackdrop() {
  return (
    <>
      <div
        className="absolute -top-12 -right-10 h-44 w-44 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(251, 191, 36, 0.22) 0%, transparent 72%)",
        }}
      />
      <svg
        viewBox="0 0 400 100"
        preserveAspectRatio="xMidYMin slice"
        className="absolute top-0 inset-x-0 h-24 w-full">
        <path
          d="M350 14 L355 26 L368 27 L358 35 L361 48 L350 41 L339 48 L342 35 L332 27 L345 26 Z"
          fill="#fde047"
          opacity="0.3"
        />
      </svg>
      <svg
        viewBox="0 0 400 60"
        preserveAspectRatio="xMidYMax slice"
        className="absolute bottom-0 inset-x-0 h-16 w-full">
        <path
          d="M0 44 Q 100 28 200 42 T 400 36 L 400 60 L 0 60 Z"
          fill="rgba(253, 224, 71, 0.12)"
        />
      </svg>
    </>
  );
}

function HariKesehatanBackdrop() {
  return (
    <>
      <div
        className="absolute -top-12 -right-10 h-44 w-44 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(167, 243, 208, 0.22) 0%, transparent 72%)",
        }}
      />
      {/* Garis detak jantung EKG & simbol kesehatan halus */}
      <svg
        viewBox="0 0 400 90"
        preserveAspectRatio="none"
        className="absolute bottom-2 inset-x-0 h-20 w-full">
        <path
          d="M0 56 L110 56 L124 56 L134 32 L146 74 L158 20 L170 66 L180 56 L265 56 L278 40 L288 68 L298 30 L308 60 L318 56 L400 56"
          fill="none"
          stroke="rgba(255, 255, 255, 0.2)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g fill="rgba(255, 255, 255, 0.14)">
          <rect x="348" y="14" width="8" height="24" rx="2" />
          <rect x="340" y="22" width="24" height="8" rx="2" />
        </g>
      </svg>
    </>
  );
}

export function HeroThemeBackdrop({ theme }: { theme: HeroThemeKey }) {
  if (theme === "default") return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden">
      {theme === "natal" && <NatalBackdrop />}
      {theme === "idulfitri" && <IslamicBackdrop withKetupat />}
      {theme === "iduladha" && <IslamicBackdrop withKetupat={false} />}
      {theme === "konghucu" && <KonghucuBackdrop />}
      {theme === "kemerdekaan" && <KemerdekaanBackdrop />}
      {theme === "nyepi" && <NyepiBackdrop />}
      {theme === "waisak" && <WaisakBackdrop />}
      {theme === "tahun_baru" && <TahunBaruBackdrop />}
      {theme === "pancasila" && <PancasilaBackdrop />}
      {theme === "hari_kesehatan" && <HariKesehatanBackdrop />}
    </div>
  );
}

export function HeroThemeParticles({ theme }: { theme: HeroThemeKey }) {
  if (theme === "default") return null;

  const isRising = theme === "waisak";

  return (
    <div
      aria-hidden="true"
      className="hero-particle-layer no-print pointer-events-none select-none absolute inset-0 z-20 overflow-hidden">
      {PARTICLE_SEEDS.map((seed, index) => {
        const opacity =
          seed.tier === 0 ? 0.45 : seed.tier === 1 ? 0.68 : 0.85;
        const rotateDeg =
          theme === "kemerdekaan" || theme === "tahun_baru"
            ? index % 2 === 0
              ? 220
              : -220
            : theme === "konghucu"
              ? index % 2 === 0
                ? 140
                : -140
              : theme === "natal" && index % 4 === 0
                ? index % 2 === 0
                  ? 180
                  : -180
                : 0;

        const style: ParticleCSSProperties = {
          left: `${seed.leftPercent}%`,
          "--hero-fall-duration": `${isRising ? Number((seed.fallDurationSec * 1.25).toFixed(2)) : seed.fallDurationSec}s`,
          "--hero-delay": `${seed.fallDelaySec}s`,
          "--hero-opacity": opacity,
          "--hero-sway": `${seed.swayPx}px`,
          "--hero-sway-duration": `${seed.swayDurationSec}s`,
          "--hero-sway-delay": `${seed.swayDelaySec}s`,
          "--hero-rotate": `${rotateDeg}deg`,
        };

        let particleNode: ReactNode;

        if (theme === "natal") {
          const isCrystal = index % 4 === 0;
          const size = isCrystal
            ? 9 + (index % 3) * 2
            : seed.tier === 0
              ? 3.5
              : seed.tier === 1
                ? 5
                : 6.5;
          particleNode = isCrystal ? (
            <CrystalSvg size={size} />
          ) : (
            <span
              className="hero-snow-dot block"
              style={{ width: size, height: size }}
            />
          );
        } else if (theme === "idulfitri" || theme === "iduladha" || theme === "pancasila") {
          const isStar = index % 3 === 0;
          const size = isStar ? 8 + (index % 3) * 2 : 4 + (index % 3);
          particleNode = isStar ? (
            <SparkleSvg size={size} color="#fde68a" />
          ) : (
            <span
              className="block rounded-full"
              style={{
                width: size,
                height: size,
                background:
                  "radial-gradient(circle, #fef9c3 0%, #fbbf24 70%, transparent 100%)",
              }}
            />
          );
        } else if (theme === "konghucu") {
          const isPetal = index % 3 !== 0;
          const size = isPetal ? 8 + (index % 3) * 2 : 6 + (index % 2) * 2;
          particleNode = isPetal ? (
            <PetalSvg
              size={size}
              color={index % 2 === 0 ? "#fecdd3" : "#fda4af"}
            />
          ) : (
            <SparkleSvg size={size} color="#fde047" />
          );
        } else if (theme === "kemerdekaan") {
          const colors = ["#ffffff", "#fecaca", "#fde047"];
          const bg = colors[index % colors.length];
          particleNode = (
            <span
              className="block rounded-[2px]"
              style={{
                width: 4 + (index % 3),
                height: 8 + (index % 3) * 2,
                backgroundColor: bg,
              }}
            />
          );
        } else if (theme === "waisak") {
          const isLantern = index % 3 === 0;
          particleNode = isLantern ? (
            <MiniLanternSvg size={10 + (index % 3) * 2} />
          ) : (
            <span
              className="block rounded-full"
              style={{
                width: 4 + (index % 3),
                height: 4 + (index % 3),
                background:
                  "radial-gradient(circle, #fef3c7 0%, #f59e0b 75%, transparent 100%)",
              }}
            />
          );
        } else if (theme === "tahun_baru") {
          const isSpark = index % 3 === 0;
          const colors = ["#fde047", "#e2e8f0", "#7dd3fc"];
          particleNode = isSpark ? (
            <SparkleSvg size={9 + (index % 2) * 2} color={colors[index % 3]} />
          ) : (
            <span
              className="block rounded-[2px]"
              style={{
                width: 4 + (index % 2),
                height: 7 + (index % 3) * 2,
                backgroundColor: colors[index % colors.length],
              }}
            />
          );
        } else if (theme === "nyepi") {
          const isStar = index % 3 === 0;
          const size = isStar ? 7 + (index % 2) * 2 : 3.5 + (index % 2);
          particleNode = isStar ? (
            <SparkleSvg size={size} color="#e0e7ff" />
          ) : (
            <span
              className="block rounded-full"
              style={{
                width: size,
                height: size,
                backgroundColor: "#fef9c3",
                boxShadow: "0 0 6px rgba(254, 249, 195, 0.7)",
              }}
            />
          );
        } else {
          // hari_kesehatan
          const size = 4 + (index % 3) * 1.5;
          particleNode = (
            <span
              className="block rounded-full"
              style={{
                width: size,
                height: size,
                background:
                  "radial-gradient(circle, #ffffff 0%, #a7f3d0 65%, transparent 100%)",
              }}
            />
          );
        }

        return (
          <span
            key={seed.id}
            className={
              isRising ? "hero-particle hero-particle-rise" : "hero-particle hero-particle-fall"
            }
            style={style}>
            <span className="hero-particle-inner">{particleNode}</span>
          </span>
        );
      })}
    </div>
  );
}
