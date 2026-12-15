import type { Property } from "@/features/landing/data/properties";
import { formatMoney } from "@/lib/format";
import {
  ANY,
  bedroomsLabel,
  classifyTypeName,
  PROPERTY_CATEGORIES,
  typeChipLabel,
  withCategory,
  type FilterOption,
} from "@/lib/property-category";
import type {
  PropertySearchFilters,
  SearchSort,
  SearchStatus,
} from "@/lib/property-search-filters";

/* ─── Property type ─── */

/** The design's four, and Land while a listing is land. */
export function categoryOptions(properties: readonly Property[]): FilterOption[] {
  const hasLand = properties.some((property) => classifyTypeName(property.type).type === "land");
  return [
    { value: ANY, label: "All" },
    ...PROPERTY_CATEGORIES.filter(({ value }) => value !== "land" || hasLand),
  ];
}

/* ─── Price ─── */

/** In the listings' own currency: prices are compared as-is, with no
 *  conversion (clientSearchProperties gets no `convert`), so the labels must
 *  name that currency too — they used to read in dollars over GHS prices
 *  (DEF: AFX-LST-059). Each value is "min-max", blank for no limit. */
const PRICE_BANDS = ["0-100000", "100000-300000", "300000-600000", "600000-"];

/** For the labels when there are no listings to take a currency from. */
const DEFAULT_CURRENCY = "GHS";

/** The currency most listings are priced in. */
export function listingCurrency(properties: readonly Property[]): string {
  const counts = new Map<string, number>();
  for (const { currency } of properties) {
    if (currency) counts.set(currency, (counts.get(currency) ?? 0) + 1);
  }
  return [...counts].sort(([, a], [, b]) => b - a)[0]?.[0] ?? DEFAULT_CURRENCY;
}

/** The filters' price range as a band value, whether or not it is one of ours:
 *  a link can carry any range. */
export function priceValue({ priceMin, priceMax }: PropertySearchFilters): string {
  if (!priceMin && priceMax === undefined) return ANY;
  return `${priceMin ?? 0}-${priceMax ?? ""}`;
}

export function priceLabel(value: string, currency: string): string {
  if (value === ANY) return "Any price";
  const [min, max] = value.split("-").map(Number);
  if (!min) return `Under ${formatMoney(max, currency)}`;
  if (!max) return `Over ${formatMoney(min, currency)}`;
  return `${formatMoney(min, currency)} – ${formatMoney(max, currency)}`;
}

export const priceOptions = (currency: string): FilterOption[] =>
  [ANY, ...PRICE_BANDS].map((value) => ({ value, label: priceLabel(value, currency) }));

export function withPrice(filters: PropertySearchFilters, value: string): PropertySearchFilters {
  const [min, max] = value === ANY ? [] : value.split("-").map(Number);
  return { ...filters, priceMin: min || undefined, priceMax: max || undefined };
}

/* ─── Status and sort ─── */

/** Fixed to what clientSearchProperties' status filter understands, not every
 *  PropertyStatus the data may hold. */
export const STATUS_OPTIONS: readonly FilterOption[] = [
  { value: ANY, label: "All" },
  { value: "available", label: "Available" },
  { value: "under_offer", label: "Under Offer" },
];

export const SORT_OPTIONS: readonly FilterOption[] = [
  { value: ANY, label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

export const withStatus = (filters: PropertySearchFilters, value: string) => ({
  ...filters,
  status: value === ANY ? undefined : (value as SearchStatus),
});

export const withSort = (filters: PropertySearchFilters, value: string) => ({
  ...filters,
  sort: value === ANY ? undefined : (value as SearchSort),
});

/* ─── Chips ─── */

export interface FilterChip {
  id: string;
  label: string;
  /** The filters without this one. */
  without: PropertySearchFilters;
}

export const withoutLocation = (filters: PropertySearchFilters): PropertySearchFilters => ({
  ...filters,
  region: undefined,
  city: undefined,
  area: undefined,
});

/** What is narrowing the list, one removable chip each, in the fields' order. */
export function filterChips(
  filters: PropertySearchFilters,
  location: string | null,
  currency: string,
): FilterChip[] {
  const price = priceValue(filters);
  const status = STATUS_OPTIONS.find((option) => option.value === filters.status);
  const chips: (Omit<FilterChip, "label"> & { label?: string | null })[] = [
    { id: "location", label: location, without: withoutLocation(filters) },
    { id: "type", label: typeChipLabel(filters), without: withCategory(filters) },
    {
      id: "bedrooms",
      label: filters.bedrooms && bedroomsLabel(filters.bedrooms),
      without: { ...filters, bedrooms: undefined },
    },
    {
      id: "price",
      label: price === ANY ? null : priceLabel(price, currency),
      without: withPrice(filters, ANY),
    },
    { id: "status", label: status?.label, without: withStatus(filters, ANY) },
  ];
  return chips.filter((chip): chip is FilterChip => Boolean(chip.label));
}
