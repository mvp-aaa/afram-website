/** Every filter is a soft grey field with a thin edge. Its height comes from
 *  the caller: 48px in the card, 40px above the map. */
export const FIELD =
  "border-ink-200 bg-ink-50 text-ink-900 hover:border-ink-300 focus-visible:border-brand-500 focus-visible:ring-brand-100 flex w-full min-w-0 items-center gap-2.5 rounded-xl border px-3.5 text-left text-[14px] font-medium transition-colors outline-none focus-visible:ring-4";

/** A field whose menu or modal is open: white, ringed in teal. */
export const FIELD_OPEN = "border-brand-500 ring-brand-100 hover:border-brand-500 bg-white ring-4";

/** The floating panel a field opens. */
export const PANEL =
  "border-ink-100 absolute top-full z-30 mt-2 rounded-2xl border bg-white shadow-[0_16px_50px_-12px_rgba(0,86,94,0.18)]";

/** The small capitals over a panel's choices. */
export const OVERLINE = "text-ink-500 text-[11px] font-semibold tracking-[0.1em] uppercase";

/** A choice shown as a button in a row or a grid. */
const CHOICE =
  "focus-visible:ring-brand-200 min-h-10 rounded-[10px] px-2 text-[13px] font-semibold transition-colors outline-none focus-visible:ring-4";
export const choiceClass = (on: boolean) =>
  `${CHOICE} ${on ? "bg-brand-600 text-white" : "bg-ink-50 text-ink-900 hover:bg-ink-100"}`;
