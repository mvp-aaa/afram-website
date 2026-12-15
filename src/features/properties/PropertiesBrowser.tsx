"use client";

import {
  Building2,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  LayoutGrid,
  Map as MapIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";

import { FilterBar } from "@/features/properties/filters/FilterBar";
import {
  categoryOptions,
  listingCurrency,
  withoutLocation,
} from "@/features/properties/filters/options";
import { LocationPicker, type LocationPickerSelection } from "@/features/properties/LocationPicker";
import { PropertyMap } from "@/features/properties/map/PropertyMap";
import { PropertyListPanel } from "@/features/properties/map/PropertyListPanel";
import { deriveMapMarkers } from "@/features/properties/map/markers";
import { useBrowseFilters } from "@/features/properties/useBrowseFilters";
import type { Property } from "@/features/landing/data/properties";
import { PropertyCard } from "@/features/landing/PropertyCard";
import { getBySlug, getPath } from "@/lib/location-taxonomy";
import { countPropertiesByLocation } from "@/lib/location-match";
import { clientSearchProperties } from "@/lib/property-search";
import type { PropertySearchFilters } from "@/lib/property-search-filters";
import { cn } from "@/lib/utils";

type BrowseView = "grid" | "map";
const GRID_PATH = "/properties";
const MAP_PATH = "/properties/map";

/** Three rows of three on desktop, as in the design. */
const PAGE_SIZE = 9;

export function PropertiesBrowser({
  properties,
  showListings = true,
}: {
  properties: Property[];
  /** false while listings are paused: only the filters show, with what is
   *  chosen in them; the count, status, sort, view toggle and cards are left
   *  out. */
  showListings?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  /* Grid and Map are sibling routes, so each is bookmarkable and
     back-button-able. Both render this component. */
  const view: BrowseView = pathname === MAP_PATH ? "map" : "grid";
  const viewHref = (target: BrowseView) => {
    const base = target === "map" ? MAP_PATH : GRID_PATH;
    const query = searchParams.toString();
    return query ? `${base}?${query}` : base;
  };

  const [search, setSearch] = useState("");
  const { filters, setFilters } = useBrowseFilters();
  const [page, setPage] = useState(1);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // The most specific place the URL names.
  const selectedLocationSlug = filters.area ?? filters.city ?? filters.region;
  const selectedLocationNode = selectedLocationSlug ? getBySlug(selectedLocationSlug) : null;
  const selectedLocationLabel = selectedLocationNode
    ? "displayName" in selectedLocationNode
      ? selectedLocationNode.displayName
      : selectedLocationNode.name
    : null;

  const handleLocationSelect = (selection: LocationPickerSelection) => {
    const next = withoutLocation(filters);

    if (selection.level === "region") {
      next.region = selection.slug;
    } else if (selection.level === "city") {
      next.city = selection.slug;
      const region = getPath(selection.id)[0];
      if (region) next.region = region.slug;
    } else {
      next.area = selection.slug;
      const [region, city] = getPath(selection.id);
      if (region) next.region = region.slug;
      if (city) next.city = city.slug;
    }
    setFilters(next);
  };

  const categories = useMemo(() => categoryOptions(properties), [properties]);
  const currency = useMemo(() => listingCurrency(properties), [properties]);

  const searchFilters = useMemo<PropertySearchFilters>(
    () => ({ ...filters, q: search.trim() || undefined }),
    [filters, search],
  );

  const filteredProperties = useMemo(
    () =>
      clientSearchProperties(
        searchFilters,
        { offset: 0, limit: Number.MAX_SAFE_INTEGER },
        { candidateRows: properties },
      ).rows,
    [properties, searchFilters],
  );

  // Counts per place under the other active filters, location left out.
  const locationCounts = useMemo(
    () =>
      countPropertiesByLocation(
        clientSearchProperties(
          withoutLocation(searchFilters),
          { offset: 0, limit: Number.MAX_SAFE_INTEGER },
          { candidateRows: properties },
        ).rows,
      ),
    [properties, searchFilters],
  );

  // Back to page 1 whenever the result set or its order changes — adjusted
  // during render so a filter change never flashes an out-of-range page.
  const [pagedFor, setPagedFor] = useState(filteredProperties);
  if (pagedFor !== filteredProperties) {
    setPagedFor(filteredProperties);
    setPage(1);
  }

  const pageCount = Math.max(1, Math.ceil(filteredProperties.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const pageItems = filteredProperties.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  function goTo(n: number) {
    setPage(n);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const clearFilters = () => {
    setFilters({ sort: filters.sort });
    setSearch("");
  };

  /* Map pins and the map's list come from the same filtered set as the grid. */
  const mapMarkers = useMemo(() => deriveMapMarkers(filteredProperties), [filteredProperties]);
  const handleMarkerClick = (slug: string) => router.push(`/properties/${slug}`);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [listExpanded, setListExpanded] = useState(false);

  const viewToggle = (
    <div className="border-ink-100 shadow-secondary flex h-10 items-center gap-1 rounded-full border bg-white p-1">
      {(
        [
          { key: "grid", label: "Grid", icon: LayoutGrid },
          { key: "map", label: "Map", icon: MapIcon },
        ] as const
      ).map(({ key, label, icon: Icon }) => (
        <Link
          key={key}
          href={viewHref(key)}
          aria-current={view === key ? "page" : undefined}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors",
            view === key ? "btn-primary" : "text-ink-500 hover:bg-ink-50",
          )}
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </Link>
      ))}
    </div>
  );

  const filterBar = (
    <FilterBar
      filters={filters}
      onChange={setFilters}
      location={selectedLocationLabel}
      onLocationClick={() => setLocationPickerOpen(true)}
      categories={categories}
      currency={currency}
      compact={view === "map"}
      search={search}
      onSearchChange={setSearch}
      resultCount={showListings ? filteredProperties.length : undefined}
      onClear={clearFilters}
      trailing={viewToggle}
    />
  );

  const locationPicker = (
    <LocationPicker
      open={locationPickerOpen}
      onOpenChange={setLocationPickerOpen}
      onSelect={handleLocationSelect}
      counts={locationCounts}
      selectedId={selectedLocationNode?.id}
    />
  );

  if (view === "map") {
    return (
      <div ref={topRef}>
        {filterBar}

        {/* One PropertyMap at every width (it owns a WebGL context). The list
            is a sidebar on lg+ and a pull-up sheet on phones. Its height leaves
            room for a line of filter chips, so choosing one doesn't push the
            sheet off the screen. */}
        <div className="border-ink-100 relative mt-4 h-[calc(100vh-272px)] min-h-[420px] overflow-hidden rounded-[22px] border sm:h-[calc(100vh-320px)] lg:h-[calc(100vh-280px)] lg:min-h-[520px]">
          <div className="absolute inset-0 lg:left-[380px]">
            <PropertyMap
              markers={mapMarkers}
              onMarkerClick={handleMarkerClick}
              highlightedSlug={selectedSlug ?? hoveredSlug}
              focusSlug={selectedSlug}
            />
          </div>

          {/* z-10 keeps MapLibre's own controls from catching clicks meant
              for the list. */}
          <div className="border-ink-100 absolute inset-y-0 left-0 z-10 hidden w-[380px] overflow-hidden border-r bg-white lg:block">
            <PropertyListPanel
              properties={filteredProperties}
              selectedSlug={selectedSlug}
              onSelect={setSelectedSlug}
              onHoverChange={setHoveredSlug}
            />
          </div>

          <div
            className={cn(
              "absolute inset-x-0 bottom-0 z-10 flex flex-col rounded-t-2xl bg-white shadow-[0_-8px_30px_-12px_rgba(10,13,20,0.35)] transition-[height] duration-300 ease-out lg:hidden",
              listExpanded ? "h-[70%]" : "h-14",
            )}
          >
            <button
              type="button"
              onClick={() => setListExpanded((v) => !v)}
              aria-expanded={listExpanded}
              className="flex shrink-0 flex-col items-center gap-1.5 pt-2.5 pb-2"
            >
              <span className="bg-ink-200 h-1 w-10 rounded-full" />
              <span className="text-ink-900 flex items-center gap-1.5 text-[13px] font-semibold">
                {filteredProperties.length} propert{filteredProperties.length === 1 ? "y" : "ies"}
                <ChevronUp
                  className={cn(
                    "text-ink-400 h-3.5 w-3.5 transition-transform",
                    listExpanded && "rotate-180",
                  )}
                />
              </span>
            </button>
            <div className="min-h-0 flex-1 overflow-hidden">
              <PropertyListPanel
                properties={filteredProperties}
                selectedSlug={selectedSlug}
                onSelect={(slug) => {
                  setSelectedSlug(slug);
                  setListExpanded(false);
                }}
                onHoverChange={setHoveredSlug}
              />
            </div>
          </div>
        </div>

        {locationPicker}
      </div>
    );
  }

  if (!showListings) {
    return (
      <div>
        {filterBar}
        {locationPicker}
      </div>
    );
  }

  return (
    <div ref={topRef} className="scroll-mt-24">
      {filterBar}

      {properties.length === 0 ? (
        <div className="border-ink-100 bg-ink-50 mt-8 rounded-[20px] border py-12 text-center sm:py-16">
          <Building2 className="text-ink-300 mx-auto mb-4 h-10 w-10" />
          <p className="text-ink-500 text-[15px]">
            We don&rsquo;t have any properties listed at the moment. Please check back later.
          </p>
        </div>
      ) : (
        <>
          {/* Keyed on the query, so a new set of results settles in together. */}
          <div
            key={`${searchParams}|${search}|${current}`}
            className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {pageItems.map((property, i) => (
              <div
                key={property.slug}
                className="rise flex [&>article]:w-full"
                style={{ animationDelay: `${(i % 3) * 50 + Math.floor(i / 3) * 40}ms` }}
              >
                <PropertyCard property={property} />
              </div>
            ))}
          </div>

          {filteredProperties.length === 0 && (
            <div className="border-ink-100 bg-ink-50 mt-8 rounded-[20px] border py-12 text-center sm:py-16">
              <p className="text-ink-500 text-[15px]">
                No properties match those filters. Try widening your search.
              </p>
            </div>
          )}

          {pageCount > 1 && (
            <nav
              aria-label="Pagination"
              className="mt-9 flex items-center justify-center gap-2 sm:mt-14"
            >
              <button
                type="button"
                onClick={() => goTo(current - 1)}
                disabled={current === 1}
                aria-label="Previous page"
                className="border-ink-100 text-ink-600 shadow-secondary hover:border-ink-200 hover:bg-ink-50 disabled:text-ink-300 flex h-10 w-10 items-center justify-center rounded-full border bg-white transition-colors disabled:pointer-events-none disabled:shadow-none"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => goTo(n)}
                  aria-current={n === current ? "page" : undefined}
                  className={
                    n === current
                      ? "btn-primary tnum shadow-primary flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-[14px] font-semibold"
                      : "tnum text-ink-600 hover:bg-ink-50 hover:text-ink-900 flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-[14px] font-medium transition-colors"
                  }
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                onClick={() => goTo(current + 1)}
                disabled={current === pageCount}
                aria-label="Next page"
                className="border-ink-100 text-ink-600 shadow-secondary hover:border-ink-200 hover:bg-ink-50 disabled:text-ink-300 flex h-10 w-10 items-center justify-center rounded-full border bg-white transition-colors disabled:pointer-events-none disabled:shadow-none"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </nav>
          )}
        </>
      )}

      {locationPicker}
    </div>
  );
}
