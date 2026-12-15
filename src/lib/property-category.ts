/**
 * The Property type filter: a category, then a type in it, then Bedrooms for
 * the categories that are homes. The same tree and the same reading of type
 * names as afram-web's src/utils/property-category.ts, where vendors pick a
 * unit type from it — keep the two in step.
 */
export interface FilterOption {
  value: string;
  label: string;
}

export interface PropertyCategory extends FilterOption {
  types: readonly FilterOption[];
  /** "Any house": the field's value while no type in the category is picked. */
  anyLabel: string;
  /** Homes have bedrooms; offices and plots don't. */
  hasBedrooms: boolean;
}

/** Stands for "no choice" in a list of options. Never written to the URL. */
export const ANY = "any";

export const PROPERTY_CATEGORIES: readonly PropertyCategory[] = [
  { value: "apartment", label: "Apartment", types: [], anyLabel: "Apartment", hasBedrooms: true },
  {
    value: "house",
    label: "House",
    types: [
      { value: "detached", label: "Detached" },
      { value: "semi-detached", label: "Semi-Detached" },
      { value: "townhouse", label: "Townhouse" },
      { value: "villa", label: "Villa" },
    ],
    anyLabel: "Any house",
    hasBedrooms: true,
  },
  {
    value: "commercial",
    label: "Commercial",
    types: [
      { value: "office", label: "Office" },
      { value: "retail", label: "Retail / Shop" },
      { value: "warehouse", label: "Warehouse" },
    ],
    anyLabel: "Any commercial",
    hasBedrooms: false,
  },
  { value: "land", label: "Land", types: [], anyLabel: "Land", hasBedrooms: false },
];

/** `4` is "4 or more". */
export const BEDROOM_OPTIONS: readonly FilterOption[] = [
  { value: ANY, label: "Any" },
  { value: "studio", label: "Studio" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4+" },
];

/** What is chosen. A missing field means any. */
export interface TypeFilter {
  type?: string;
  subtype?: string;
  bedrooms?: string;
}

export const findCategory = (value?: string | null) =>
  PROPERTY_CATEGORIES.find((category) => category.value === value);

/** Only Apartment and House bring up the Bedrooms filter. */
export const hasBedrooms = (type?: string) => findCategory(type)?.hasBedrooms ?? false;

/* ─── Reading a listing ─── */

/* Most specific first. Words are matched from their start: "Warehouse" and
   "Penthouse" both end in "house". */
const TYPE_WORDS: ReadonlyArray<[RegExp, string, string?]> = [
  [/\bwarehouse/, "commercial", "warehouse"],
  [/\boffice/, "commercial", "office"],
  [/\b(retail|shop)/, "commercial", "retail"],
  [/\b(commercial|mixed use)\b/, "commercial"],
  [/\b(bare ?land|land|plot)s?\b/, "land"],
  [/\b(apartment|flat|condo|condominium|penthouse|studio|loft)s?\b/, "apartment"],
  [/\bsemi ?detached/, "house", "semi-detached"],
  [/\b(town ?house|terrace)/, "house", "townhouse"],
  [/\bvilla/, "house", "villa"],
  [/\bdetached/, "house", "detached"],
  [/\b(house|duplex|bungalow|single family)/, "house"],
];

/** Where a type name sits: "Semi-Detached" is a house, "Retail / Shop" is
 *  commercial. Empty when the name doesn't say ("Single Unit"). */
export function classifyTypeName(raw?: string | null): { type?: string; subtype?: string } {
  const name = (raw ?? "").toLowerCase().replace(/[-_/\s]+/g, " ");
  const hit = TYPE_WORDS.find(([words]) => words.test(name));
  return { type: hit?.[1], subtype: hit?.[2] };
}

interface TypedListing {
  type: string;
  beds: number;
  bedsUnknown?: boolean;
}

function matchesBedrooms({ beds, bedsUnknown }: TypedListing, wanted: string): boolean {
  if (bedsUnknown) return false;
  if (wanted === "studio") return beds === 0;
  return wanted === "4" ? beds >= 4 : beds === Number(wanted);
}

export function matchesTypeFilter(listing: TypedListing, filter: TypeFilter): boolean {
  if (!filter.type) return true;
  const { type, subtype } = classifyTypeName(listing.type);
  if (type !== filter.type) return false;
  if (filter.subtype && subtype !== filter.subtype) return false;
  if (!filter.bedrooms || !hasBedrooms(filter.type)) return true;
  return matchesBedrooms(listing, filter.bedrooms);
}

/* ─── Choosing ─── */

/** Changing the category starts its types over, and drops Bedrooms where the
 *  new one has none. */
export const withCategory = <T extends TypeFilter>(filter: T, type?: string): T => ({
  ...filter,
  type,
  subtype: undefined,
  bedrooms: hasBedrooms(type) ? filter.bedrooms : undefined,
});

const offered = (options: readonly FilterOption[], value?: string | null) =>
  options.find((option) => option.value === value && value !== ANY)?.value;

/** Only values the filter offers, however they arrived (a link, say). */
export function parseTypeFilter(raw: Record<keyof TypeFilter, string | null>): TypeFilter {
  const category = findCategory(raw.type?.trim().toLowerCase());
  if (!category) return {};
  const subtype = offered(category.types, raw.subtype);
  const bedrooms = category.hasBedrooms ? offered(BEDROOM_OPTIONS, raw.bedrooms) : undefined;
  return { type: category.value, ...(subtype && { subtype }), ...(bedrooms && { bedrooms }) };
}

/* ─── Words ─── */

/** What the Property type field reads: "Detached", "Any house", "Apartment". */
export function typeFieldLabel({ type, subtype }: TypeFilter): string {
  const category = findCategory(type);
  if (!category) return "Any property type";
  return category.types.find((t) => t.value === subtype)?.label ?? category.anyLabel;
}

/** The chip under the filters: "House · Detached", "Commercial · Any", "Apartment". */
export function typeChipLabel({ type, subtype }: TypeFilter): string | null {
  const category = findCategory(type);
  if (!category) return null;
  if (category.types.length === 0) return category.label;
  return `${category.label} · ${category.types.find((t) => t.value === subtype)?.label ?? "Any"}`;
}

/** "3 bedrooms", "4+ bedrooms", "Studio", or "Any". */
export function bedroomsLabel(bedrooms: string = ANY): string {
  const label = BEDROOM_OPTIONS.find((option) => option.value === bedrooms)?.label ?? "Any";
  if (bedrooms === ANY || bedrooms === "studio") return label;
  return `${label} ${bedrooms === "1" ? "bedroom" : "bedrooms"}`;
}
