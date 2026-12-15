"use client";

import {
  Building2,
  ChevronUp,
  LayoutGrid,
  Loader2,
  Map as MapIcon,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { buttonVariants } from "@/components/ui/button-variants";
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
import { clientSearchProperties } from "@/lib/property-search";
import { countPropertiesByLocation } from "@/lib/location-match";
import { cn } from "@/lib/utils";
import type { PropertySearchFilters } from "@/lib/property-search-filters";

type BrowseView = "grid" | "map";
const GRID_PATH = "/properties";
const MAP_PATH = "/properties/map";

/** How many cards a scroll into view reveals at a time. */
const PAGE_SIZE = 12;

export function PropertiesBrowser({ properties }: { properties: Property[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  /* Grid and Map are separate routes (/properties, /properties/map), not a
     client-side tab — a route switch is bookmarkable, shareable, and
     back-button-able on its own; a useState toggle was none of those. Both
     routes render this exact component (see each page.tsx), so which one
     is "current" is read from the URL, not held here. */
  const view: BrowseView = pathname === MAP_PATH ? "map" : "grid";
  const viewHref = (target: BrowseView) => {
    const base = target === "map" ? MAP_PATH : GRID_PATH;
    const query = searchParams.toString();
    return query ? `${base}?${query}` : base;
  };

  const [search, setSearch] = useState("");
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const { filters, setFilters } = useBrowseFilters();

  // The most specific level the URL names — area, then city, then region.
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

  // How many listings each place holds under the other active filters —
  // location itself left out, or every place but the selected one would read 0.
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

  // Markers derive from the same filtered set the grid shows — switching
  // view is a presentation choice, not a second query, and a property with
  // no resolved coordinates (Property.coordinates' own doc explains why
  // that happens) simply has nothing to plot, same as it would for any map.
  const mapMarkers = useMemo(() => deriveMapMarkers(filteredProperties), [filteredProperties]);
  const handleMarkerClick = (slug: string) => router.push(`/properties/${slug}`);

  // Hover previews a pin (transient); selecting a list row flies the map to
  // it and keeps it marked until another row is picked (sticky) — kept as
  // two separate pieces of state because they mean different things to
  // PropertyMap: hover is display-only, selection also drives the camera.
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const handleListSelect = (slug: string) => setSelectedSlug(slug);
  // Mobile pull-up sheet's own open/collapsed state — irrelevant on lg+,
  // where the list is a permanently visible sidebar instead.
  const [listExpanded, setListExpanded] = useState(false);

  const clearFilters = () => {
    setFilters({ sort: filters.sort });
    setSearch("");
  };

  // Infinite scroll: reveal PAGE_SIZE cards at a time, resetting to the first
  // page whenever the filtered result set itself changes (a new search or
  // filter) rather than every render — adjusted during render, not in an
  // effect, so a filter change never flashes the old page count first.
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [pagedFor, setPagedFor] = useState(filteredProperties);
  if (pagedFor !== filteredProperties) {
    setPagedFor(filteredProperties);
    setVisibleCount(PAGE_SIZE);
  }

  const visibleProperties = filteredProperties.slice(0, visibleCount);
  const hasMore = visibleCount < filteredProperties.length;

  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisibleCount((count) => Math.min(count + PAGE_SIZE, filteredProperties.length));
        }
      },
      { rootMargin: "600px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, filteredProperties.length]);

  const viewToggle = (
    <div className="border-ink-200 flex items-center gap-1 rounded-full border bg-white p-1">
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
            "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors",
            view === key ? "bg-brand-600 text-white" : "text-ink-500 hover:bg-ink-50",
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
      resultCount={filteredProperties.length}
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
      <>
        {/* No heading here — the map is the point of this route, so the
            chrome around it stays minimal: just the shared filter bar. */}
        {filterBar}

        {/* One PropertyMap, always — it owns a real WebGL context, a
            geolocation request, and a MapLibre worker, so two instances
            (one per breakpoint, swapped via CSS visibility) would mean two
            of all of that running at once, and a display:none'd canvas
            that often never recovers its size once shown again. Only the
            list's presentation is responsive: a fixed sidebar on the left
            on desktop/tablet (lg+, the map's container shifts right to
            make room for it), or — on mobile — Apple Maps' own pattern, a
            pull-up sheet over a full-screen map, collapsed to a handle bar
            by default so the map (the actual reason to be on this route)
            gets the whole screen and the list stays one tap away instead
            of a permanently cramped strip above it. */}
        <div className="border-ink-100 relative mt-3 h-[calc(100vh-232px)] min-h-[420px] overflow-hidden rounded-[22px] border sm:h-[calc(100vh-280px)] lg:h-[calc(100vh-272px)] lg:min-h-[520px]">
          <div className="absolute inset-0 lg:left-[380px]">
            <PropertyMap
              markers={mapMarkers}
              onMarkerClick={handleMarkerClick}
              highlightedSlug={selectedSlug ?? hoveredSlug}
              focusSlug={selectedSlug}
            />
          </div>

          {/* Desktop/tablet sidebar. z-10: MapLibre's own controls
              (attribution, zoom) are absolutely positioned inside the map
              layer too, with no explicit stacking order of their own —
              without this, the browser's default paint order can let the
              attribution control's (wider than it looks) hit area
              intercept clicks meant for whatever sits at the same
              coordinates on top of it. */}
          <div className="border-ink-100 absolute inset-y-0 left-0 z-10 hidden w-[380px] overflow-hidden border-r bg-white lg:block">
            <PropertyListPanel
              properties={filteredProperties}
              selectedSlug={selectedSlug}
              onSelect={handleListSelect}
              onHoverChange={setHoveredSlug}
            />
          </div>

          {/* Mobile pull-up sheet — same z-10 reasoning as the sidebar above. */}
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
                  handleListSelect(slug);
                  setListExpanded(false);
                }}
                onHoverChange={setHoveredSlug}
              />
            </div>
          </div>
        </div>

        {locationPicker}
      </>
    );
  }

  return (
    <>
      <div className="max-w-2xl">
        <h1 className="text-ink-900 text-[clamp(2rem,4vw,2.75rem)] leading-[1.15] font-bold tracking-[-0.02em]">
          Browse verified properties
        </h1>
        <p className="text-ink-500 mt-3 text-[16px] leading-relaxed">
          Every listing below is title-verified against Ghana&apos;s Lands Commission records and
          recorded on-chain.
        </p>
      </div>

      <div className="mt-8">{filterBar}</div>

      {properties.length === 0 ? (
        <div className="py-16 text-center">
          <div className="border-ink-100 bg-ink-50 mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full border">
            <Building2 className="text-ink-300 h-12 w-12" />
          </div>
          <h3 className="text-ink-900 mb-2 text-2xl font-semibold">No properties available</h3>
          <p className="text-ink-500 mx-auto max-w-md">
            We don&rsquo;t have any properties listed at the moment. Please check back later.
          </p>
        </div>
      ) : filteredProperties.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <SlidersHorizontal className="text-ink-200 mb-3 h-10 w-10" />
          <p className="text-ink-900 mb-2 text-[15px] font-semibold">
            No properties match your filters
          </p>
          <p className="text-ink-400 text-[13px]">
            Try adjusting or clearing your filters to see more results.
          </p>
          <button onClick={clearFilters} className={buttonVariants("primary", "sm", "mt-4")}>
            Clear All Filters
          </button>
        </div>
      ) : (
        <>
          <div className="gap-x-card mt-8 grid grid-cols-1 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-12">
            {visibleProperties.map((property) => (
              <PropertyCard key={property.slug} property={property} />
            ))}
          </div>

          {hasMore && (
            <div ref={sentinelRef} className="mt-10 flex items-center justify-center gap-2 py-6">
              <Loader2 className="text-ink-300 h-5 w-5 animate-spin" />
              <span className="text-ink-400 text-[13px]">Loading more properties…</span>
            </div>
          )}
        </>
      )}

      {locationPicker}
    </>
  );
}
