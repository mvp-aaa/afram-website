/**
 * Every event the site sends to Google Tag Manager, with the fields each one
 * may carry. This is the only list: `track()` accepts nothing else.
 *
 * - Add an event: add it here, then call `track("name", {...})` where it
 *   happens. GTM forwards it to GA4 without a container change if the GA4
 *   event tag fires on all custom events (see the README).
 * - Remove an event: delete it here. The build then fails at every call left.
 * - Never add personal data: no names, emails, phone numbers, message text
 *   or support references. Fields hold choices from a fixed list.
 *
 * Keep the README's event table in step with this file.
 */

import type { AccessRole } from "@/features/access/roles";

export interface AnalyticsEvents {
  /** A page, first load and each in-app navigation. See PageViewTracking. */
  virtual_page_view: { page_path: string; page_location: string };
  /** The Request access dialog opened. */
  request_access_open: { role: AccessRole };
  /** The API accepted a Request access form. */
  request_access_submit: { role: AccessRole };
  /** The contact / callback form was sent. `topic` is the dropdown choice. */
  contact_form_submit: { topic: string };
  /** A help request was filed. */
  support_request_submit: Record<string, never>;
  /** A visitor looked up a help request. */
  support_request_track: { result: "found" | "not_found" | "error" };
  /** A phone, WhatsApp or email link was clicked. */
  contact_click: { method: "phone" | "whatsapp" | "email" };
  /** Share on a property page. */
  property_share: { method: "share_sheet" | "copy_link" };
  /** "Verify a title" opened from the nav. */
  verify_title_open: Record<string, never>;
}

export type AnalyticsEventName = keyof AnalyticsEvents;

/** Every event name, for tests and docs. Typed so it can't drift from the interface. */
export const ANALYTICS_EVENT_NAMES = [
  "virtual_page_view",
  "request_access_open",
  "request_access_submit",
  "contact_form_submit",
  "support_request_submit",
  "support_request_track",
  "contact_click",
  "property_share",
  "verify_title_open",
] as const satisfies readonly AnalyticsEventName[];

// Fails to compile if an event is in the interface but missing above.
type Missing = Exclude<AnalyticsEventName, (typeof ANALYTICS_EVENT_NAMES)[number]>;
const _allListed: Missing extends never ? true : Missing = true;
void _allListed;
