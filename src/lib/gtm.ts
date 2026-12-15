/**
 * Google Tag Manager, with Google Consent Mode v2 tied to the cookie banner
 * (lib/cookie-consent.ts).
 *
 * The container id comes from NEXT_PUBLIC_GTM_ID. Next inlines NEXT_PUBLIC_*
 * at build time, so it must be set where the site is built. Unset, or not a
 * GTM id, nothing loads: no script, no dataLayer.
 *
 * Every Google consent type starts denied. A saved choice is applied before
 * the container loads, and a new choice is passed on the moment it is saved.
 */

import { COOKIE_CONSENT_NAME, type CookieChoices } from "@/lib/cookie-consent";

const GTM_ID_PATTERN = /^GTM-[A-Z0-9]+$/;

/** The container id, or null when unset or malformed. */
export function getGtmId(raw: string | undefined = process.env.NEXT_PUBLIC_GTM_ID): string | null {
  const id = raw?.trim();
  return id && GTM_ID_PATTERN.test(id) ? id : null;
}

type GoogleConsentType =
  | "ad_storage"
  | "ad_user_data"
  | "ad_personalization"
  | "analytics_storage"
  | "functionality_storage"
  | "personalization_storage";

type GoogleConsent = Record<GoogleConsentType, "granted" | "denied">;

/**
 * Which banner category unlocks which Google consent type. "performance" has
 * no Google equivalent; essential cookies map to security_storage, always
 * granted.
 */
const CONSENT_MAP: Record<GoogleConsentType, keyof CookieChoices> = {
  ad_storage: "advertising",
  ad_user_data: "advertising",
  ad_personalization: "advertising",
  analytics_storage: "analytics",
  functionality_storage: "functional",
  personalization_storage: "functional",
};

export function toGoogleConsent(choices: CookieChoices): GoogleConsent {
  const out = {} as GoogleConsent;
  for (const [type, category] of Object.entries(CONSENT_MAP) as [
    GoogleConsentType,
    keyof CookieChoices,
  ][]) {
    out[type] = choices[category] ? "granted" : "denied";
  }
  return out;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** Tell GTM about a new cookie choice. A no-op when GTM isn't on the page. */
export function updateGoogleConsent(choices: CookieChoices) {
  if (typeof window === "undefined" || !window.gtag) return;
  window.gtag("consent", "update", toGoogleConsent(choices));
}

/**
 * The inline script for the page: consent defaults (all denied), any saved
 * choice, then the GTM loader. One script, so the order is guaranteed.
 * `id` must have passed getGtmId.
 */
export function gtmBootstrapScript(id: string): string {
  const denied = Object.fromEntries(Object.keys(CONSENT_MAP).map((k) => [k, "denied"]));
  return `(function(w,d){
w.dataLayer=w.dataLayer||[];
w.gtag=function(){w.dataLayer.push(arguments);};
w.gtag("consent","default",Object.assign(${JSON.stringify(denied)},{security_storage:"granted",wait_for_update:500}));
try{
var m=${JSON.stringify(CONSENT_MAP)},n=${JSON.stringify(COOKIE_CONSENT_NAME + "=")};
var c=d.cookie.split("; ").filter(function(x){return x.indexOf(n)===0;})[0];
var s=c&&JSON.parse(decodeURIComponent(c.slice(n.length)));
if(s&&s.v===1&&s.choices){var u={};for(var k in m)u[k]=s.choices[m[k]]===true?"granted":"denied";w.gtag("consent","update",u);}
}catch(e){}
w.dataLayer.push({"gtm.start":new Date().getTime(),event:"gtm.js"});
var j=d.createElement("script");j.async=true;j.src="https://www.googletagmanager.com/gtm.js?id="+${JSON.stringify(id)};
d.head.appendChild(j);
})(window,document);`;
}
