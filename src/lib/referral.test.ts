import { describe, it, expect } from 'vitest'
import { readStoredReferral, referralCodeFrom, referralLink } from './referral'

describe('referralCodeFrom', () => {
  it('reads the code from the invitation link and upper-cases it', () => {
    expect(referralCodeFrom('?ref=abcd2345')).toBe('ABCD2345')
    expect(referralCodeFrom('?utm_source=fb&ref=QWER7890')).toBe('QWER7890')
  })

  it('ignores a missing or malformed code', () => {
    expect(referralCodeFrom('')).toBeNull()
    expect(referralCodeFrom('?ref=')).toBeNull()
    expect(referralCodeFrom('?ref=ab')).toBeNull()
    expect(referralCodeFrom('?ref=<script>')).toBeNull()
    expect(referralCodeFrom('?ref=' + 'A'.repeat(17))).toBeNull()
  })
})

describe('referralLink', () => {
  it('points at the landing page of the given origin', () => {
    expect(referralLink('ABCD2345', 'https://www.kalmio.hu')).toBe('https://www.kalmio.hu/?ref=ABCD2345')
  })
})

describe('readStoredReferral', () => {
  const now = Date.UTC(2026, 11, 15)
  const day = 24 * 60 * 60 * 1000

  it('returns the code while the invitation is fresh', () => {
    expect(readStoredReferral(JSON.stringify({ code: 'ABCD2345', savedAt: now - 29 * day }), now)).toBe('ABCD2345')
  })

  it('forgets an invitation older than thirty days', () => {
    expect(readStoredReferral(JSON.stringify({ code: 'ABCD2345', savedAt: now - 31 * day }), now)).toBeNull()
  })

  it('ignores anything that is not a stored invitation', () => {
    expect(readStoredReferral(null, now)).toBeNull()
    expect(readStoredReferral('ABCD2345', now)).toBeNull()
    expect(readStoredReferral(JSON.stringify({ code: '<x>', savedAt: now }), now)).toBeNull()
    expect(readStoredReferral(JSON.stringify({ code: 'ABCD2345' }), now)).toBeNull()
  })
})
