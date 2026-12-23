import { app } from 'electron';
import type { Session } from 'electron';
import type { Account } from '../src/types';

function getPlatformToken(): string {
  if (process.platform === 'darwin') {
    return 'Macintosh; Intel Mac OS X 10_15_7';
  }
  if (process.platform === 'linux') {
    return 'X11; Linux x86_64';
  }
  return 'Windows NT 10.0; Win64; x64';
}

const PLATFORM_TOKEN = getPlatformToken();

// Keep the Chrome version in the UA in step with the bundled Chromium engine.
// A hard-coded, newer version disagrees with the engine's real client hints
// (Sec-CH-UA, navigator.userAgentData) and JS-visible version, which
// Cloudflare Turnstile treats as a tampered browser (error 600010). Deriving
// the major from the engine keeps UA, client hints and JS APIs consistent.
const CHROME_MAJOR = process.versions.chrome?.split('.')[0] || '130';

export const CHROME_UA = `Mozilla/5.0 (${PLATFORM_TOKEN}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROME_MAJOR}.0.0.0 Safari/537.36`;

export const FIREFOX_UA = `Mozilla/5.0 (${PLATFORM_TOKEN}; rv:136.0) Gecko/20100101 Firefox/136.0`;

export function installGlobalUserAgentFallback(): void {
  // Workers (shared/service workers) and requests without an explicit UA fall
  // back to app.userAgentFallback, which otherwise leaks
  // "MuseDesk/<version> ... Electron/<version>" to the site.
  app.userAgentFallback = CHROME_UA;
}

export function isGoogleAuthUrl(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return (
      host === 'accounts.google.com' ||
      host.endsWith('.accounts.google.com') ||
      host === 'accounts.youtube.com' ||
      host === 'myaccount.google.com' ||
      host === 'oauth2.googleapis.com'
    );
  } catch {
    return /accounts\.google\.com/i.test(rawUrl);
  }
}

export function resolveUserAgentForUrl(
  account: Pick<Account, 'userAgentMode' | 'customUserAgent'> | undefined,
  url?: string
): string {
  const mode = account?.userAgentMode ?? 'auto';
  if (mode === 'firefox') {
    return FIREFOX_UA;
  }
  if (mode === 'custom') {
    const custom = account?.customUserAgent?.trim();
    return custom || CHROME_UA;
  }
  if (mode === 'chrome') {
    return CHROME_UA;
  }
  // 'auto': Firefox UA specifically on Google sign-in endpoints to bypass embedded-browser blocks
  if (url && isGoogleAuthUrl(url)) {
    return FIREFOX_UA;
  }
  return CHROME_UA;
}

const configuredSessions = new WeakSet<Session>();

export function configureSessionUserAgent(
  ses: Session,
  getAccount: () => Account | undefined
): void {
  const acct = getAccount();
  ses.setUserAgent(resolveUserAgentForUrl(acct));

  if (configuredSessions.has(ses)) return;
  configuredSessions.add(ses);

  ses.webRequest.onBeforeSendHeaders((details, callback) => {
    const current = getAccount();
    const effectiveUa = resolveUserAgentForUrl(current, details.url);
    const headers: Record<string, string | string[]> = { ...details.requestHeaders };

    // Replace User-Agent regardless of casing. Chromium's own Sec-CH-UA*
    // client hints match the bundled engine, so keep them only when the
    // effective UA is the generated CHROME_UA. For Firefox or a custom UA
    // (which may claim another Chrome version) strip them so the request
    // never carries a contradictory UA/client-hints pair.
    const keepClientHints = effectiveUa === CHROME_UA;
    for (const key of Object.keys(headers)) {
      const lower = key.toLowerCase();
      if (lower === 'user-agent') {
        delete headers[key];
      } else if (!keepClientHints && lower.startsWith('sec-ch-ua')) {
        delete headers[key];
      }
    }

    headers['User-Agent'] = effectiveUa;

    callback({ requestHeaders: headers });
  });
}
