export const GRIMOIRE_PINNED_COOKIE = 'wo_grimoire_pinned';
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/** Read wo_grimoire_pinned=1 from a Cookie header on the server so SSR paints open without layout shift. */
export function readGrimoirePinnedFromCookieHeader(cookieHeader: string | null): boolean {
  if (!cookieHeader) {
    return false;
  }
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const [rawName, ...rest] = part.trim().split('=');
    if (rawName === GRIMOIRE_PINNED_COOKIE) {
      return rest.join('=') === '1';
    }
  }
  return false;
}

/** Persist or clear the per-device wo_grimoire_pinned cookie in the browser. */
export function writeGrimoirePinnedCookie(pinned: boolean): void {
  if (typeof document === 'undefined') {
    return;
  }
  const secure =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  if (pinned) {
    document.cookie = `${GRIMOIRE_PINNED_COOKIE}=1; Path=/; Max-Age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
  } else {
    document.cookie = `${GRIMOIRE_PINNED_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  }
}
