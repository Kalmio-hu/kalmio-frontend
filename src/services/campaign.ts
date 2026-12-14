/**
 * campaign service — seasonal campaigns (the Christmas menu, 2026-12).
 *
 * Backend endpoint:
 *   POST /api/campaigns/christmas-menu/recipes-email — user; mails the six menu recipes to the
 *        signed-in user's address. { locale } → { email, alreadySent }.
 */

import { api } from '@/lib/api'

export interface CampaignEmailResult {
  /** The address the recipes went to. */
  email: string
  /** True when the same mail went out moments ago and was not sent a second time. */
  alreadySent: boolean
}

async function sendChristmasRecipes(locale: 'hu' | 'en'): Promise<CampaignEmailResult> {
  const res = await api.post<CampaignEmailResult>('/api/campaigns/christmas-menu/recipes-email', { locale })
  return res.data
}

export const campaignService = { sendChristmasRecipes }
