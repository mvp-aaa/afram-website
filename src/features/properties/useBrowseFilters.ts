import { usePathname, useSearchParams } from "next/navigation";
import { useMemo } from "react";

import {
  filtersFromSearchParams,
  filtersToSearchParams,
  SEARCH_PARAM_NAMES,
  type PropertySearchFilters,
} from "@/lib/property-search-filters";

/**
 * The browse filters as URL state, so they survive the switch between
 * /properties and /properties/map, a reload and a shared link. The search text
 * isn't here: it changes on every key press and stays with the page.
 */
export function useBrowseFilters() {
  const pathname = usePathname();
  /* The text, not the object: filters only change when the URL does. */
  const current = useSearchParams().toString();

  const filters = useMemo<PropertySearchFilters>(() => {
    const parsed = filtersFromSearchParams(new URLSearchParams(current));
    // Nothing on the page shows these, so a link can't filter by them unseen.
    delete parsed.q;
    delete parsed.page;
    delete parsed.bbox;
    return parsed;
  }, [current]);

  /** Replaces this model's params and leaves any others in the URL alone. The
   *  History API, which Next keeps useSearchParams in step with: the filtering
   *  is all in the browser, so there is nothing to ask the server for. */
  const setFilters = (next: PropertySearchFilters) => {
    const params = new URLSearchParams(current);
    for (const name of SEARCH_PARAM_NAMES) params.delete(name);
    for (const [name, value] of filtersToSearchParams(next)) params.set(name, value);
    const query = params.toString();
    window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
  };

  return { filters, setFilters };
}
