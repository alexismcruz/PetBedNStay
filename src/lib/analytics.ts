/**
 * Safe GA4 event helper — works in both client and server contexts.
 * Silently no-ops if gtag isn't available (SSR, ad blockers, etc).
 */
export function trackEvent(
  eventName: string,
  params?: Record<string, string | number>,
) {
  if (typeof window === "undefined") return;
  const { gtag } = window as Window & { gtag?: (...args: unknown[]) => void };
  if (typeof gtag === "function") gtag("event", eventName, params);
}
