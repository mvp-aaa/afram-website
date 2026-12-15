import type { AnalyticsEventName, AnalyticsEvents } from "./events";

/**
 * Send an event to Google Tag Manager. A no-op when GTM isn't on the page
 * (no NEXT_PUBLIC_GTM_ID): it never creates the dataLayer itself.
 *
 * Consent is GTM's job: the event always reaches the dataLayer, and tags
 * fire only for what the visitor allowed (Consent Mode, lib/gtm.ts).
 */
export function track<E extends AnalyticsEventName>(
  event: E,
  ...[params]: AnalyticsEvents[E] extends Record<string, never> ? [] : [AnalyticsEvents[E]]
): void {
  if (typeof window === "undefined" || !Array.isArray(window.dataLayer)) return;
  window.dataLayer.push({ event, ...params });
}

const CONTACT_METHODS: [RegExp, AnalyticsEvents["contact_click"]["method"]][] = [
  [/^tel:/i, "phone"],
  [/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i, "whatsapp"],
  [/^mailto:/i, "email"],
];

/** Which contact method a link opens, if any. */
export function contactMethod(href: string): AnalyticsEvents["contact_click"]["method"] | null {
  return CONTACT_METHODS.find(([pattern]) => pattern.test(href))?.[1] ?? null;
}
