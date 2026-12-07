export const BROWSER_URL = 'https://www.google.com/chrome/';

/** Called synchronously from a user gesture. A blocked popup must not fail silently. */
export function openBrowserLink(): boolean {
  let tab: Window | null = null;
  try {
    // Open a blank same-origin tab first so a null handle actually means blocked.
    // Passing noopener to window.open itself also returns null on success.
    tab = window.open('about:blank', '_blank');
    if (!tab) return false;
    tab.opener = null;
    tab.location.replace(BROWSER_URL);
    return true;
  } catch {
    tab?.close();
    return false;
  }
}
