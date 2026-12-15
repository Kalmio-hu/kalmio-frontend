import { describe, expect, it } from 'vitest'
import { isChristmasCampaignLive } from './season'

describe('isChristmasCampaignLive', () => {
  it('is on through Epiphany', () => {
    expect(isChristmasCampaignLive(new Date('2026-12-15T10:00:00+01:00'))).toBe(true)
    expect(isChristmasCampaignLive(new Date('2027-01-06T23:59:00+01:00'))).toBe(true)
  })

  it('takes the decoration down on 7 January', () => {
    expect(isChristmasCampaignLive(new Date('2027-01-07T00:00:00+01:00'))).toBe(false)
    expect(isChristmasCampaignLive(new Date('2027-12-01T10:00:00+01:00'))).toBe(false)
  })
})
