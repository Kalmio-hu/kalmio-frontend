/**
 * The 2026 Christmas campaign (/karacsony) shows on the landing page until Epiphany, then leaves by itself:
 * nobody has to remember to take the decoration down.
 */
const CHRISTMAS_2026_ENDS = new Date('2027-01-07T00:00:00+01:00')

export function isChristmasCampaignLive(now: Date = new Date()): boolean {
  return now.getTime() < CHRISTMAS_2026_ENDS.getTime()
}
