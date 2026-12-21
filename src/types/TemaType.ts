export const HERO_THEMES = [
  "default",
  "natal",
  "idulfitri",
  "konghucu",
  "kemerdekaan",
  "iduladha",
  "nyepi",
  "waisak",
  "tahun_baru",
  "pancasila",
  "hari_kesehatan",
] as const;

export type HeroThemeKey = (typeof HERO_THEMES)[number];

const HERO_THEME_SET = new Set<string>(HERO_THEMES);

export function normalizeHeroTheme(value: unknown): HeroThemeKey {
  if (typeof value === "string") {
    const cleaned = value.trim();
    if (HERO_THEME_SET.has(cleaned)) {
      return cleaned as HeroThemeKey;
    }
  }
  return "default";
}

export interface HeroThemeVisual {
  cardClass: string;
  panelClass: string;
  subtitleClass: string;
  badgeClass: string;
  skeletonClass: string;
}

export const HERO_THEME_VISUALS: Record<HeroThemeKey, HeroThemeVisual> = {
  default: {
    cardClass: "flex flex-col rounded-2xl bg-blue-600 p-4 sm:p-6",
    panelClass:
      "mt-6 grid grid-cols-2 gap-3 sm:gap-4 rounded-2xl bg-blue-300/40 p-4 sm:p-5",
    subtitleClass: "text-blue-100",
    badgeClass:
      "shrink-0 rounded-full bg-blue-800/40 px-3 py-1 text-xs font-medium text-blue-100",
    skeletonClass: "bg-blue-400/40",
  },
  natal: {
    cardClass:
      "relative overflow-hidden flex flex-col rounded-2xl bg-gradient-to-br from-[#0f2b68] via-[#1d4ed8] to-[#1e3a8a] p-4 pt-6 sm:p-6 sm:pt-7 shadow-sm",
    panelClass:
      "mt-6 grid grid-cols-2 gap-3 sm:gap-4 rounded-2xl border border-white/15 bg-white/15 p-4 sm:p-5 backdrop-blur-[2px]",
    subtitleClass: "text-blue-100",
    badgeClass:
      "shrink-0 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-medium text-blue-50 backdrop-blur-xs",
    skeletonClass: "bg-blue-300/35",
  },
  idulfitri: {
    cardClass:
      "relative overflow-hidden flex flex-col rounded-2xl bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#065f46] p-4 pt-6 sm:p-6 sm:pt-7 shadow-sm",
    panelClass:
      "mt-6 grid grid-cols-2 gap-3 sm:gap-4 rounded-2xl border border-amber-200/20 bg-white/15 p-4 sm:p-5 backdrop-blur-[2px]",
    subtitleClass: "text-emerald-100",
    badgeClass:
      "shrink-0 rounded-full border border-amber-200/25 bg-white/15 px-3 py-1 text-xs font-medium text-amber-50 backdrop-blur-xs",
    skeletonClass: "bg-emerald-200/35",
  },
  konghucu: {
    cardClass:
      "relative overflow-hidden flex flex-col rounded-2xl bg-gradient-to-br from-[#991b1b] via-[#dc2626] to-[#7f1d1d] p-4 pt-6 sm:p-6 sm:pt-7 shadow-sm",
    panelClass:
      "mt-6 grid grid-cols-2 gap-3 sm:gap-4 rounded-2xl border border-amber-300/25 bg-black/15 p-4 sm:p-5 backdrop-blur-[2px]",
    subtitleClass: "text-amber-100",
    badgeClass:
      "shrink-0 rounded-full border border-amber-300/30 bg-amber-400/15 px-3 py-1 text-xs font-medium text-amber-50 backdrop-blur-xs",
    skeletonClass: "bg-rose-200/35",
  },
  kemerdekaan: {
    cardClass:
      "relative overflow-hidden flex flex-col rounded-2xl bg-gradient-to-br from-[#991b1b] via-[#dc2626] to-[#b91c1c] p-4 pt-6 sm:p-6 sm:pt-7 shadow-sm",
    panelClass:
      "mt-6 grid grid-cols-2 gap-3 sm:gap-4 rounded-2xl border border-white/20 bg-white/15 p-4 sm:p-5 backdrop-blur-[2px]",
    subtitleClass: "text-rose-100",
    badgeClass:
      "shrink-0 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur-xs",
    skeletonClass: "bg-rose-200/35",
  },
  iduladha: {
    cardClass:
      "relative overflow-hidden flex flex-col rounded-2xl bg-gradient-to-br from-[#0f5132] via-[#157347] to-[#0c4a3e] p-4 pt-6 sm:p-6 sm:pt-7 shadow-sm",
    panelClass:
      "mt-6 grid grid-cols-2 gap-3 sm:gap-4 rounded-2xl border border-amber-200/20 bg-white/15 p-4 sm:p-5 backdrop-blur-[2px]",
    subtitleClass: "text-emerald-100",
    badgeClass:
      "shrink-0 rounded-full border border-amber-200/25 bg-white/15 px-3 py-1 text-xs font-medium text-amber-50 backdrop-blur-xs",
    skeletonClass: "bg-emerald-200/35",
  },
  nyepi: {
    cardClass:
      "relative overflow-hidden flex flex-col rounded-2xl bg-gradient-to-br from-[#1e1b4b] via-[#312e81] to-[#1e3a5f] p-4 pt-5 sm:p-6 shadow-sm",
    panelClass:
      "mt-6 grid grid-cols-2 gap-3 sm:gap-4 rounded-2xl border border-indigo-200/20 bg-white/12 p-4 sm:p-5 backdrop-blur-[2px]",
    subtitleClass: "text-indigo-100",
    badgeClass:
      "shrink-0 rounded-full border border-indigo-200/25 bg-white/15 px-3 py-1 text-xs font-medium text-indigo-50 backdrop-blur-xs",
    skeletonClass: "bg-indigo-200/35",
  },
  waisak: {
    cardClass:
      "relative overflow-hidden flex flex-col rounded-2xl bg-gradient-to-br from-[#3b1d5e] via-[#5b21b6] to-[#92400e] p-4 pt-5 sm:p-6 shadow-sm",
    panelClass:
      "mt-6 grid grid-cols-2 gap-3 sm:gap-4 rounded-2xl border border-amber-200/20 bg-white/14 p-4 sm:p-5 backdrop-blur-[2px]",
    subtitleClass: "text-amber-100",
    badgeClass:
      "shrink-0 rounded-full border border-amber-200/25 bg-white/15 px-3 py-1 text-xs font-medium text-amber-50 backdrop-blur-xs",
    skeletonClass: "bg-purple-200/35",
  },
  tahun_baru: {
    cardClass:
      "relative overflow-hidden flex flex-col rounded-2xl bg-gradient-to-br from-[#0f172a] via-[#1e3a8a] to-[#312e81] p-4 pt-5 sm:p-6 shadow-sm",
    panelClass:
      "mt-6 grid grid-cols-2 gap-3 sm:gap-4 rounded-2xl border border-amber-200/20 bg-white/14 p-4 sm:p-5 backdrop-blur-[2px]",
    subtitleClass: "text-sky-100",
    badgeClass:
      "shrink-0 rounded-full border border-amber-200/25 bg-white/15 px-3 py-1 text-xs font-medium text-amber-50 backdrop-blur-xs",
    skeletonClass: "bg-sky-200/35",
  },
  pancasila: {
    cardClass:
      "relative overflow-hidden flex flex-col rounded-2xl bg-gradient-to-br from-[#7f1d1d] via-[#991b1b] to-[#1e3a8a] p-4 pt-5 sm:p-6 shadow-sm",
    panelClass:
      "mt-6 grid grid-cols-2 gap-3 sm:gap-4 rounded-2xl border border-amber-200/20 bg-white/14 p-4 sm:p-5 backdrop-blur-[2px]",
    subtitleClass: "text-amber-100",
    badgeClass:
      "shrink-0 rounded-full border border-amber-200/25 bg-white/15 px-3 py-1 text-xs font-medium text-amber-50 backdrop-blur-xs",
    skeletonClass: "bg-amber-200/35",
  },
  hari_kesehatan: {
    cardClass:
      "relative overflow-hidden flex flex-col rounded-2xl bg-gradient-to-br from-[#0c4a6e] via-[#0284c7] to-[#0d9488] p-4 pt-5 sm:p-6 shadow-sm",
    panelClass:
      "mt-6 grid grid-cols-2 gap-3 sm:gap-4 rounded-2xl border border-cyan-100/20 bg-white/15 p-4 sm:p-5 backdrop-blur-[2px]",
    subtitleClass: "text-cyan-100",
    badgeClass:
      "shrink-0 rounded-full border border-cyan-100/25 bg-white/15 px-3 py-1 text-xs font-medium text-cyan-50 backdrop-blur-xs",
    skeletonClass: "bg-cyan-200/35",
  },
};
