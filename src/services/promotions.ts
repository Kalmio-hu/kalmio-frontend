/**
 * promotions service — premium days without paying: coupon codes and invitations.
 *
 * Backend endpoints (PromotionController):
 *   GET  /api/promotions/mine     — earned premium days, the Facebook group offer, invitations.
 *   POST /api/promotions/coupon   — { code } → 200 REDEEMED · 404 INVALID · 409 ALREADY_USED | ALREADY_PREMIUM.
 *   POST /api/promotions/referral — { code } → { outcome }; links a new member to their inviter.
 */

import { api } from '@/lib/api'

export const PROMOTIONS_QUERY_KEY = ['promotions', 'mine'] as const

export interface Promotions {
  /** When the member's earned (coupon, invitation, stage) premium runs out; null when none is running. */
  premiumGrantUntil: string | null
  facebookGroup: {
    /** The campaign has a usable code and the member could still gain from it. */
    open: boolean
    redeemed: boolean
  }
  referral: {
    code: string
    /** Members who registered with the code. */
    joined: number
    /** Of those, the ones who reached their first plan. */
    qualified: number
    inviteesPerReward: number
    rewardDays: number
    /** Weeks the member earned by inviting. */
    rewards: number
    /** The member arrived through someone's invitation. */
    invited: boolean
  }
}

export type CouponOutcome = 'REDEEMED' | 'INVALID' | 'ALREADY_USED' | 'ALREADY_PREMIUM'

export interface CouponResult {
  outcome: CouponOutcome
  premiumDays: number | null
  premiumUntil: string | null
}

export type ReferralAcceptOutcome = 'ACCEPTED' | 'INVALID' | 'OWN_CODE' | 'ALREADY_INVITED' | 'NOT_ELIGIBLE'

async function getMine(): Promise<Promotions> {
  const res = await api.get<Promotions>('/api/promotions/mine')
  return res.data
}

/** Resolves with the outcome for every answer the backend defines; rejects only when the request itself failed. */
async function redeemCoupon(code: string): Promise<CouponResult> {
  const res = await api.post<CouponResult>('/api/promotions/coupon', { code }, {
    validateStatus: (status) => status === 200 || status === 404 || status === 409,
  })
  return res.data
}

async function acceptReferral(code: string): Promise<ReferralAcceptOutcome> {
  const res = await api.post<{ outcome: ReferralAcceptOutcome }>('/api/promotions/referral', { code })
  return res.data.outcome
}

export const promotionsService = { getMine, redeemCoupon, acceptReferral }
