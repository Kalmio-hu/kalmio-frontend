/**
 * Invitation links: https://www.kalmio.hu/?ref=CODE.
 *
 * The code is remembered in this browser from the moment the visitor arrives until they have an
 * account (the registration may pass through a confirmation mail or Google), then handed to the
 * backend once. Storage failures are ignored: an invitation is a bonus, never a blocker.
 */

const STORAGE_KEY = 'kalmio.referral'
const CODE_PATTERN = /^[A-Za-z0-9]{4,16}$/
/** An invitation nobody followed up on is forgotten, so it cannot attach to whoever registers here much later. */
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

/** The invitation code in a query string, upper-cased; null when there is none or it is malformed. */
export function referralCodeFrom(search: string): string | null {
  const raw = new URLSearchParams(search).get('ref')?.trim() ?? ''
  return CODE_PATTERN.test(raw) ? raw.toUpperCase() : null
}

/** The stored value → the code, while it is well-formed and younger than {@link MAX_AGE_MS}. */
export function readStoredReferral(value: string | null, now: number): string | null {
  if (!value) return null
  try {
    const { code, savedAt } = JSON.parse(value) as { code?: unknown; savedAt?: unknown }
    if (typeof code !== 'string' || typeof savedAt !== 'number') return null
    return CODE_PATTERN.test(code) && now - savedAt < MAX_AGE_MS ? code : null
  } catch {
    return null
  }
}

/** Call once at startup: remembers the code of the invitation link the visitor arrived through. */
export function rememberReferralFromUrl(search: string = window.location.search): void {
  const code = referralCodeFrom(search)
  if (!code) return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ code, savedAt: Date.now() }))
  } catch {
    // private window or blocked storage
  }
}

export function storedReferral(): string | null {
  try {
    return readStoredReferral(window.localStorage.getItem(STORAGE_KEY), Date.now())
  } catch {
    return null
  }
}

export function forgetReferral(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // nothing to forget
  }
}

/** The link a member shares. */
export function referralLink(code: string, origin: string = window.location.origin): string {
  return `${origin}/?ref=${encodeURIComponent(code)}`
}
