// ===========================================================================
// Sober tone tokens -> Tailwind classes. No aggressive red/green; muted,
// premium financial palette only.
// ===========================================================================

export type Tone = "indigo" | "graphite" | "amber" | "rose" | "emerald" | "zinc";

export const TONE_BADGE: Record<Tone, string> = {
  indigo: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  graphite: "bg-slate-100 text-slate-700 ring-slate-300",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  rose: "bg-rose-50 text-rose-800 ring-rose-200",
  emerald: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  zinc: "bg-zinc-100 text-zinc-600 ring-zinc-200",
};

export const TONE_DOT: Record<Tone, string> = {
  indigo: "bg-indigo-500",
  graphite: "bg-slate-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  emerald: "bg-emerald-500",
  zinc: "bg-zinc-400",
};

export const TONE_BAR: Record<Tone, string> = {
  indigo: "bg-indigo-500",
  graphite: "bg-slate-600",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  emerald: "bg-emerald-600",
  zinc: "bg-zinc-400",
};
