/**
 * Shared-link access token utilities.
 *
 * Security model:
 * - A high-entropy 256-bit secret token is generated client-side using Web Crypto.
 * - The raw token lives ONLY in the URL fragment (#k=<token>), which browsers
 *   never transmit in HTTP requests or Referer headers.
 * - Firestore paths use the SHA-256 hex digest of the token (64 lowercase hex chars),
 *   so even viewing a Firestore document path never reveals the share token itself.
 * - Firestore Security Rules forbid listing /weddings and require valid 64-char hex keys
 *   with strict schema validation on every collection.
 */

const TOKEN_PARAM = 'k';
const LAST_TOKEN_STORAGE_KEY = 'vivahledger_last_access_token';
const TOKEN_REGEX = /^[A-Za-z0-9_-]{32,128}$/;

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Generates a cryptographically strong 256-bit URL-safe token (43 chars).
 */
export function generateAccessToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

/**
 * Validates token format (supports both full URLs with #k=... and raw tokens).
 */
export function extractTokenFromInput(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  // Check if user pasted a full URL
  if (trimmed.includes('#')) {
    const hashPart = trimmed.split('#').slice(1).join('#');
    const params = new URLSearchParams(hashPart);
    const candidate = params.get(TOKEN_PARAM);
    if (candidate && TOKEN_REGEX.test(candidate)) return candidate;
  }

  // Also check query fallback just in case someone pasted ?k=...
  if (trimmed.includes('?')) {
    const queryPart = trimmed.split('?')[1].split('#')[0];
    const params = new URLSearchParams(queryPart);
    const candidate = params.get(TOKEN_PARAM);
    if (candidate && TOKEN_REGEX.test(candidate)) return candidate;
  }

  // Otherwise check raw token
  if (TOKEN_REGEX.test(trimmed)) return trimmed;
  return null;
}

/**
 * Reads the shared token from the current window URL fragment.
 */
export function readTokenFromUrl() {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash ? window.location.hash.slice(1) : '';
  if (hash) {
    const params = new URLSearchParams(hash);
    const token = params.get(TOKEN_PARAM);
    if (token && TOKEN_REGEX.test(token)) return token;
  }
  return null;
}

/**
 * Updates the browser URL fragment with the active share token without reloading.
 */
export function writeTokenToUrl(token) {
  if (typeof window === 'undefined' || !token) return;
  const url = `${window.location.pathname}${window.location.search}#${TOKEN_PARAM}=${encodeURIComponent(token)}`;
  window.history.replaceState(null, '', url);
  try {
    localStorage.setItem(LAST_TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota errors
  }
}

export function getSavedToken() {
  try {
    const token = localStorage.getItem(LAST_TOKEN_STORAGE_KEY);
    return token && TOKEN_REGEX.test(token) ? token : null;
  } catch {
    return null;
  }
}

export function clearSavedToken() {
  try {
    localStorage.removeItem(LAST_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore
  }
  if (typeof window !== 'undefined') {
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}`
    );
  }
}

function normalizeOrigin(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
    }
  } catch {
    return '';
  }
  return '';
}

export function isLocalHostname(hostname) {
  if (!hostname) return false;
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname.endsWith('.local')
  );
}

export function isRunningLocally() {
  if (typeof window === 'undefined') return false;
  return isLocalHostname(window.location.hostname);
}

/**
 * Returns the configured canonical public app URL (if set via VITE_PUBLIC_APP_URL).
 */
export function getConfiguredPublicUrl() {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_PUBLIC_APP_URL
      : '';
  return normalizeOrigin(envUrl);
}

/**
 * Builds a share link preserving the exact secret key in the URL fragment (#k=<token>).
 * - In production, automatically uses window.location.origin (never hardcodes localhost).
 * - In local development, prefers VITE_PUBLIC_APP_URL if configured so copied links
 *   work immediately for family members on other devices.
 */
export function buildShareLink(token, options = {}) {
  if (!token) return '';
  const encoded = encodeURIComponent(token);

  if (options.baseUrl) {
    const clean = normalizeOrigin(options.baseUrl);
    if (clean) return `${clean}/#${TOKEN_PARAM}=${encoded}`;
  }

  if (typeof window === 'undefined') {
    const envBase = getConfiguredPublicUrl();
    return envBase ? `${envBase}/#${TOKEN_PARAM}=${encoded}` : '';
  }

  const currentOrigin = `${window.location.origin}${window.location.pathname}`.replace(
    /\/+$/,
    ''
  );
  const runningLocal = isLocalHostname(window.location.hostname);
  const publicBase = getConfiguredPublicUrl();

  // If on localhost and a public production URL is configured, default share links to production
  // unless caller explicitly requests the local link.
  if (runningLocal && !options.preferLocal && publicBase) {
    return `${publicBase}/#${TOKEN_PARAM}=${encoded}`;
  }

  return `${currentOrigin}/#${TOKEN_PARAM}=${encoded}`;
}

/**
 * Computes a deterministic SHA-256 hex digest (64 lowercase hex chars) from the raw token.
 */
export async function deriveWorkspaceKey(token) {
  if (!token || !TOKEN_REGEX.test(token)) {
    throw new Error('Invalid family access token.');
  }
  const encoded = new TextEncoder().encode(`vivahledger:v1:${token}`);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
