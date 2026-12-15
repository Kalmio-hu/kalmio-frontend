/**
 * The Kalmio community on Facebook. The group's address is a build-time setting
 * (VITE_FACEBOOK_GROUP_URL, see .env.production); while it is unset nothing links to the group.
 */

export const FACEBOOK_GROUP_NAME = 'Kalmio - Életmódváltók csoportja'

export const FACEBOOK_GROUP_URL: string = (import.meta.env.VITE_FACEBOOK_GROUP_URL as string | undefined)?.trim() ?? ''

/** The coachmark that records "not interested" for the group's premium-week offer. */
export const FACEBOOK_GROUP_OFFER_COACHMARK = 'facebookGroupOffer'
