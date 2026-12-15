/**
 * searchProperties(filters, pagination) — client-side fallback over an
 * already-fetched page of rows, using the PropertySearchFilters shape the
 * URL codec (property-search-filters.ts) produces. Mirrors afram-web's
 * src/utils/search-properties.ts one-to-one in design, adapted to this repo's
 * `Property` type in place of afram-web's `ProjectFromQuery`. Location
 * matching is by containment — see lib/location-match.
 *
 * No server-side implementation exists here either — fetchPublicProperties
 * still pulls a flat, unfiltered 200-row page (00-findings.md §A4); this
 * only reduces "filtering has to happen after the fact in JS" from a
 * string-equality bug to a normalised, taxonomy-aware match. The real fix
 * is the $filter argument GetPublicProperties doesn't declare yet — see
 * docs/location-search/backend-requirements.md (shared with afram-web).
 */
import type { Property } from "@/features/landing/data/properties";
import { getBySlug, normalizeLocationName } from "@/lib/location-taxonomy";
import { getPropertyLocationTokens, propertyIsInLocation } from "@/lib/location-match";
import { matchesTypeFilter } from "@/lib/property-category";
import type { PropertySearchFilters } from "@/lib/property-search-filters";

export { getPropertyLocationTokens };

export interface SearchPropertiesPagination {
  offset: number;
  limit: number;
}

export interface SearchPropertiesResult {
  rows: Property[];
  /** True when there are more rows beyond this page, within the candidate
   *  set already fetched — never "more rows exist upstream," since there is
   *  no server-side filter to ask for another page from (see module doc). */
  hasMore: boolean;
}

export interface SearchPropertiesDeps {
  /** The already-fetched candidate rows this filters over. */
  candidateRows: Property[];
  /** Viewer-currency converter. Every listing here is already in one of a
   *  handful of currencies (property.currency); when absent, prices compare
   *  as-is, same as PropertiesBrowser does today. */
  convert?: (amount: number, fromCurrency?: string) => number;
}

const identityConvert = (amount: number) => amount;

export function getPropertySearchText(property: Property): string {
  return [property.name, ...getPropertyLocationTokens(property), property.type]
    .map(normalizeLocationName)
    .filter(Boolean)
    .join(" ");
}

/** Same UNAVAILABLE vocabulary as afram-web's propertyAvailability — shared
 *  backend PropertyStatus values, not duplicated logic by accident. Kept
 *  minimal here (just the two booleans filtering needs), not the full
 *  badge/CTA/tone classification afram-web's card UI also carries — this
 *  repo doesn't render that today, so building it would be new UI scope,
 *  not a search-engine port. */
const UNAVAILABLE_STATUSES = new Set(["sold", "under_offer", "delisted", "unlisted"]);

export function getPropertyAvailability(property: Property): {
  available: boolean;
  underOffer: boolean;
} {
  const status = normalizeLocationName(property.status);
  if (!status) return { available: true, underOffer: false };
  return {
    available: !UNAVAILABLE_STATUSES.has(status),
    underOffer: status === "under_offer",
  };
}

/** A location slug (?region= / ?city= / ?area=) → is the listing in that
 *  place or anywhere inside it (see lib/location-match). An unknown slug
 *  matches nothing rather than everything. */
function matchesLocationSlug(property: Property, slug: string): boolean {
  const node = getBySlug(slug);
  return node ? propertyIsInLocation(property, node) : false;
}

function matchesBbox(
  property: Property,
  bbox: NonNullable<PropertySearchFilters["bbox"]>,
): boolean {
  if (!property.coordinates) return false; // can't place it, can't claim it's in the viewport
  const { lat, lng } = property.coordinates;
  return lat >= bbox.south && lat <= bbox.north && lng >= bbox.west && lng <= bbox.east;
}

/** Featured listings first, each group still in the server's newest-first order. */
export function featuredFirst(rows: readonly Property[]): Property[] {
  return [...rows].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
}

function sortRows(
  rows: Property[],
  sort: PropertySearchFilters["sort"],
  convert: (amount: number, fromCurrency?: string) => number,
): Property[] {
  if (!sort) return featuredFirst(rows);
  if (sort === "newest") return rows; // already in server (newest-first) order
  const direction = sort === "price_asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    // A listing with no price goes last, whichever way the rest run.
    if (a.price <= 0 || b.price <= 0) return Number(a.price <= 0) - Number(b.price <= 0);
    return direction * (convert(a.price, a.currency) - convert(b.price, b.currency));
  });
}

/**
 * Filters+sorts+paginates an already-fetched candidate set. Cannot discover
 * rows the caller didn't already load — see the module doc for what closes
 * that gap (a real $filter argument on GetPublicProperties).
 */
export function clientSearchProperties(
  filters: PropertySearchFilters,
  pagination: SearchPropertiesPagination,
  deps: SearchPropertiesDeps,
): SearchPropertiesResult {
  const convert = deps.convert ?? identityConvert;

  let rows = deps.candidateRows.filter((property) => {
    // Each named level must hold; a city inside its region satisfies both.
    for (const slug of [filters.region, filters.city, filters.area]) {
      if (slug && !matchesLocationSlug(property, slug)) return false;
    }

    if (!matchesTypeFilter(property, filters)) return false;

    if (filters.status) {
      const { available, underOffer } = getPropertyAvailability(property);
      if (filters.status === "available" && !available) return false;
      if (filters.status === "under_offer" && !underOffer) return false;
    }

    if (filters.priceMin !== undefined || filters.priceMax !== undefined) {
      if (property.price <= 0) return false; // can't prove it's in range with no price at all
      const value = convert(property.price, property.currency);
      if (filters.priceMin !== undefined && value < filters.priceMin) return false;
      if (filters.priceMax !== undefined && value > filters.priceMax) return false;
    }

    if (filters.q) {
      const query = normalizeLocationName(filters.q);
      if (!getPropertySearchText(property).includes(query)) return false;
    }

    if (filters.bbox && !matchesBbox(property, filters.bbox)) return false;

    return true;
  });

  rows = sortRows(rows, filters.sort, convert);

  const page = rows.slice(pagination.offset, pagination.offset + pagination.limit);
  const hasMore = pagination.offset + pagination.limit < rows.length;

  return { rows: page, hasMore };
}
