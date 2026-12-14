"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { isHolidaySeason } from "@/lib/holiday";

/**
 * Christmas decorations, shown automatically from 1 December to 6 January (visitor's local date)
 * and gone the rest of the year, with no deploy needed to switch them on or off.
 * Decided in the browser so cached pages never get stuck showing (or hiding) them.
 */
const noSubscription = () => () => {};

function useHolidaySeason() {
  return useSyncExternalStore(noSubscription, () => isHolidaySeason(new Date()), () => false);
}

// ─── String lights under the header ──────────────────────────────────────────
const BULB_COLOURS = ["#E5484D", "#F9C74F", "#52B788", "#F4845F", "#5AA9E6"];
const SWAG = 120; // width of one dip in the wire, px
const SWAGS = 24; // enough for very wide screens; the rest is clipped

// Three bulbs per dip, sitting on the curve M0 4 Q60 26 120 4
const BULBS_PER_SWAG = [0.2, 0.5, 0.8].map((t) => ({
  x: t * SWAG,
  y: 4 * (1 - t) ** 2 + 2 * (1 - t) * t * 26 + 4 * t ** 2,
}));

export function HolidayLights() {
  if (!useHolidaySeason()) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-full h-9 overflow-hidden">
      <svg width={SWAG * SWAGS} height="36" className="block">
        {Array.from({ length: SWAGS }, (_, s) => (
          <g key={s} transform={`translate(${s * SWAG} 0)`}>
            <path d={`M0 4 Q${SWAG / 2} 26 ${SWAG} 4`} fill="none" stroke="#1B4D35" strokeWidth="2" />
            {BULBS_PER_SWAG.map((b, i) => {
              const n = s * BULBS_PER_SWAG.length + i;
              const colour = BULB_COLOURS[n % BULB_COLOURS.length];
              return (
                <g key={i} transform={`translate(${b.x} ${b.y})`}>
                  <g className="holiday-bulb" style={{ animationDelay: `${(n % 4) * -0.6}s` }}>
                    <circle cy="9" r="9" fill={colour} opacity=".28" />
                    <path d="M-4 5 C-6 10 -3 16 0 17 C3 16 6 10 4 5Z" fill={colour} />
                    <ellipse cx="-1.5" cy="9" rx="1.1" ry="2.4" fill="#fff" opacity=".7" />
                  </g>
                  <rect x="-3" y="-1" width="6" height="6" rx="1.5" fill="#1B4D35" />
                </g>
              );
            })}
          </g>
        ))}
      </svg>
    </div>
  );
}

// ─── Santa hat ───────────────────────────────────────────────────────────────
export function LogoSantaHat() {
  if (!useHolidaySeason()) return null;
  return (
    <svg aria-hidden viewBox="0 0 60 44" className="pointer-events-none absolute -top-[11px] -left-[9px] w-[34px] -rotate-[18deg]">
      <path d="M8 34 C10 12 26 2 40 6 C50 9 54 18 55 27 C48 20 43 22 46 34Z" fill="#D7263D" />
      <path d="M40 6 C50 9 54 18 55 27 C51 23 47 22 45 25 C46 17 44 11 40 6Z" fill="#B01C30" />
      <rect x="3" y="31" width="48" height="11" rx="5.5" fill="#fff" stroke="#E0EDE2" />
      <circle cx="55" cy="29" r="5" fill="#fff" stroke="#E0EDE2" />
    </svg>
  );
}

// ─── Greeting ribbon above the header ────────────────────────────────────────
const DISMISS_KEY = "pbs-holiday-ribbon-dismissed";
const DISMISSED = "pbs-holiday-ribbon-changed";
// Remembers the choice for this visit when storage is unavailable
let dismissedThisVisit = false;

function subscribeDismissed(onChange: () => void) {
  window.addEventListener(DISMISSED, onChange);
  return () => window.removeEventListener(DISMISSED, onChange);
}

function seasonYear() {
  const d = new Date();
  return String(d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear());
}

function isDismissed() {
  if (dismissedThisVisit) return true;
  try {
    return localStorage.getItem(DISMISS_KEY) === seasonYear();
  } catch {
    return false;
  }
}

export function HolidayRibbon() {
  const on = useHolidaySeason();
  const dismissed = useSyncExternalStore(subscribeDismissed, isDismissed, () => true);
  if (!on || dismissed) return null;

  function close() {
    dismissedThisVisit = true;
    try {
      localStorage.setItem(DISMISS_KEY, seasonYear());
    } catch {
      /* storage unavailable: stays dismissed for this visit only */
    }
    window.dispatchEvent(new Event(DISMISSED));
  }

  return (
    <div className="holiday-ribbon text-white text-xs sm:text-sm">
      <div className="relative max-w-[1200px] mx-auto pl-4 pr-10 py-1.5 flex items-center justify-center gap-x-2.5 text-center">
        <span aria-hidden>🎄</span>
        <span className="font-bold">Happy Howlidays!</span>
        <span className="hidden sm:inline text-white/90">Traveling for the holidays? Call ahead to book early.</span>
        <Link href="/search" className="font-semibold underline underline-offset-2 hover:text-y whitespace-nowrap">
          Find a stay
        </Link>
        <button
          type="button"
          onClick={close}
          aria-label="Dismiss holiday message"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-0.5 text-white/80 hover:text-white hover:bg-white/15"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

// ─── Hero: falling snow, plus a dog and cat in Santa hats ────────────────────
// Fixed values (not random) so every render matches: [left %, size px, fall s, delay s]
const FLAKES: [number, number, number, number][] = [
  [3, 6, 11, -2], [9, 4, 14, -9], [15, 8, 10, -5], [21, 5, 13, -11], [27, 4, 16, -3], [33, 7, 12, -8],
  [39, 5, 15, -13], [45, 4, 11, -6], [51, 6, 14, -1], [57, 4, 12, -10], [63, 8, 13, -4], [69, 5, 16, -14],
  [75, 4, 10, -7], [81, 7, 14, -12], [87, 5, 12, -2], [92, 4, 15, -9], [97, 6, 11, -5],
];

export function HolidayHeroScene() {
  if (!useHolidaySeason()) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {FLAKES.map(([left, size, fall, delay]) => (
        <span
          key={left}
          className="holiday-flake absolute top-0 rounded-full bg-white"
          style={{ left: `${left}%`, width: size, height: size, animationDuration: `${fall}s`, animationDelay: `${delay}s` }}
        />
      ))}
      <SantaDog className="absolute bottom-3 sm:bottom-6 left-[6%] lg:left-[5%] w-[76px] sm:w-[104px] lg:w-[150px]" />
      <SantaCat className="absolute bottom-3 sm:bottom-6 right-[6%] lg:right-[5%] w-[70px] sm:w-[96px] lg:w-[138px]" />
    </div>
  );
}

function SantaDog({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 200" className={className}>
      {/* tail + body */}
      <path className="holiday-tail" d="M120 170 C142 166 152 148 148 132" fill="none" stroke="#D08A45" strokeWidth="13" strokeLinecap="round" />
      <path d="M44 200 C36 160 50 126 80 126 C110 126 124 160 116 200Z" fill="#E0A05A" />
      <path d="M60 200 C56 168 66 142 80 142 C94 142 104 168 100 200Z" fill="#FBE8CC" />
      {/* ears behind the head */}
      <path d="M48 66 C28 62 20 92 28 112 C33 124 46 120 50 104Z" fill="#A9652F" />
      <path d="M112 66 C132 62 140 92 132 112 C127 124 114 120 110 104Z" fill="#A9652F" />
      {/* head */}
      <path d="M80 48 C108 48 120 68 118 92 C116 116 100 128 80 128 C60 128 44 116 42 92 C40 68 52 48 80 48Z" fill="#E0A05A" />
      <path d="M80 60 C86 60 88 78 92 88 C104 92 104 120 80 120 C56 120 56 92 68 88 C72 78 74 60 80 60Z" fill="#FBE8CC" />
      <circle cx="61" cy="85" r="5.5" fill="#2E211A" /><circle cx="63" cy="83" r="1.8" fill="#fff" />
      <circle cx="99" cy="85" r="5.5" fill="#2E211A" /><circle cx="101" cy="83" r="1.8" fill="#fff" />
      <path d="M74 109 C74 122 86 122 86 109Z" fill="#F07C8E" />
      <path d="M80 99 V106 M80 106 C76 112 69 111 67 107 M80 106 C84 112 91 111 93 107" fill="none" stroke="#2E211A" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M71 94 C71 89 89 89 89 94 C89 99 83 102 80 102 C77 102 71 99 71 94Z" fill="#2E211A" />
      {/* scarf */}
      <path d="M50 122 C64 134 96 134 110 122 L113 134 C96 147 64 147 47 134Z" fill="#2D6A4F" />
      <path d="M92 138 L108 134 L113 168 L96 171Z" fill="#2D6A4F" />
      <path d="M94 150 L110 147 M95 160 L112 157" stroke="#F9C74F" strokeWidth="3.5" />
      {/* hat */}
      <path d="M48 56 C50 22 78 4 104 14 C124 22 132 40 132 58 C122 46 112 46 112 56Z" fill="#D7263D" />
      <path d="M104 14 C124 22 132 40 132 58 C126 50 119 47 115 50 C116 36 112 24 104 14Z" fill="#B01C30" />
      <rect x="40" y="50" width="80" height="17" rx="8.5" fill="#fff" />
      <circle cx="132" cy="62" r="9" fill="#fff" />
    </svg>
  );
}

function SantaCat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 200" className={className}>
      <path className="holiday-tail" d="M42 180 C14 180 10 150 22 134" fill="none" stroke="#7E8CA0" strokeWidth="12" strokeLinecap="round" />
      <path d="M46 200 C40 162 54 128 80 128 C106 128 120 162 114 200Z" fill="#93A1B5" />
      <path d="M62 200 C59 170 68 144 80 144 C92 144 101 170 98 200Z" fill="#F3F6FA" />
      {/* ears */}
      <path d="M43 86 L38 44 L72 60Z" fill="#93A1B5" /><path d="M48 72 L45 54 L61 62Z" fill="#F4B6BE" />
      <path d="M117 86 L122 44 L88 60Z" fill="#93A1B5" /><path d="M112 72 L115 54 L99 62Z" fill="#F4B6BE" />
      {/* head */}
      <path d="M80 54 C108 54 122 72 120 94 C118 116 101 128 80 128 C59 128 42 116 40 94 C38 72 52 54 80 54Z" fill="#93A1B5" />
      <path d="M80 98 C96 96 102 106 98 114 C94 121 87 123 80 123 C73 123 66 121 62 114 C58 106 64 96 80 98Z" fill="#F3F6FA" />
      <ellipse cx="61" cy="90" rx="7" ry="8" fill="#F9C74F" /><ellipse cx="61" cy="90" rx="3" ry="7" fill="#1F2937" /><circle cx="63" cy="86" r="1.8" fill="#fff" />
      <ellipse cx="99" cy="90" rx="7" ry="8" fill="#F9C74F" /><ellipse cx="99" cy="90" rx="3" ry="7" fill="#1F2937" /><circle cx="101" cy="86" r="1.8" fill="#fff" />
      <path d="M75 101 H85 L80 107Z" fill="#EE8095" />
      <path d="M80 107 C78 113 72 113 70 110 M80 107 C82 113 88 113 90 110" fill="none" stroke="#1F2937" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M54 104 L30 100 M54 110 L31 113 M106 104 L130 100 M106 110 L129 113" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      {/* scarf */}
      <path d="M52 123 C66 134 94 134 108 123 L111 135 C95 147 65 147 49 135Z" fill="#D7263D" />
      <path d="M54 138 L69 141 L65 173 L49 169Z" fill="#D7263D" />
      <path d="M52 151 L68 154 M51 161 L66 164" stroke="#fff" strokeWidth="3.5" />
      {/* hat */}
      <path d="M56 56 C56 26 74 8 96 14 C114 19 122 34 122 50 C113 41 104 44 105 56Z" fill="#D7263D" />
      <path d="M96 14 C114 19 122 34 122 50 C116 44 110 43 107 46 C108 33 104 22 96 14Z" fill="#B01C30" />
      <rect x="49" y="50" width="62" height="15" rx="7.5" fill="#fff" />
      <circle cx="122" cy="53" r="8" fill="#fff" />
    </svg>
  );
}

// ─── Snow settled on top of the footer ───────────────────────────────────────
export function HolidayFooterSnow() {
  if (!useHolidaySeason()) return null;
  return (
    <svg aria-hidden viewBox="0 0 1440 40" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 -top-px w-full h-7 sm:h-9">
      <path d="M0 0 H1440 V18 C1390 40 1350 12 1290 20 C1230 30 1200 38 1140 22 C1080 8 1040 34 970 28 C900 22 880 10 810 20 C740 32 700 36 640 22 C580 10 540 34 470 28 C400 20 370 12 310 22 C240 34 210 36 150 22 C100 10 50 36 0 20Z" fill="#fff" />
    </svg>
  );
}
