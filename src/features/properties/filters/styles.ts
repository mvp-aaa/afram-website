/** The site's field: a light-teal well, ringed in teal on focus. Its height
 *  comes from the caller: 48px in the card, 40px above the map. */
export const FIELD =
  "border-brand-500/10 bg-brand-50 text-ink-900 hover:border-brand-500/30 focus-visible:border-brand-500 focus-visible:shadow-focus flex w-full min-w-0 items-center gap-2.5 rounded-xl border px-3.5 text-left text-[14px] font-medium transition-[background-color,border-color,box-shadow] outline-none";

/** A field whose menu or modal is open: white, ringed in teal. */
export const FIELD_OPEN = "border-brand-500 shadow-focus hover:border-brand-500 bg-white";

/** The floating panel a field opens. */
export const PANEL = "shadow-float absolute top-full z-30 mt-2 rounded-2xl bg-white";

/** The small capitals over a panel's choices. */
export const OVERLINE = "t-overline text-ink-500";

/** A choice shown as a button in a row or a grid. */
const CHOICE =
  "focus-visible:shadow-focus min-h-10 rounded-[10px] px-2 text-[13px] font-semibold transition-colors outline-none";
export const choiceClass = (on: boolean) =>
  `${CHOICE} ${on ? "bg-brand-500 text-white" : "bg-ink-50 text-ink-900 hover:bg-ink-100"}`;
