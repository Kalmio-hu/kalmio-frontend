/**
 * Settings card "Ingyenes Prémium": the two ways to earn premium days without paying.
 *
 *   1. A coupon code (the pinned post of the Facebook group), while the member can still use it.
 *   2. Invitations: the member's own link, how many invitees reached their first plan, and
 *      what that earned. An invitee gets a week at their first plan, the inviter a week for
 *      every five such invitees.
 *
 * Hidden for members whose premium never ends (Founding Member).
 */

import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Check, Copy, ExternalLink, Gift, Share2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CouponRedeemForm } from '@/components/promotions/CouponRedeemForm'
import { promotionsService, PROMOTIONS_QUERY_KEY } from '@/services/promotions'
import { FACEBOOK_GROUP_NAME, FACEBOOK_GROUP_URL } from '@/lib/community'
import { referralLink } from '@/lib/referral'
import { capture } from '@/lib/analytics'
import { formatLocalDate } from '@/lib/utils'

interface Props {
  isFoundingMember: boolean
}

export function PromotionsSection({ isFoundingMember }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language?.startsWith('hu') ? 'hu' : 'en'
  const [copied, setCopied] = useState(false)
  // Redeeming closes the offer; the form stays so its confirmation is read.
  const [justRedeemed, setJustRedeemed] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: PROMOTIONS_QUERY_KEY,
    queryFn: promotionsService.getMine,
    staleTime: 60_000,
    enabled: !isFoundingMember,
  })

  // /app/settings#promotions (from the pricing page) → bring the card into view.
  const { hash } = useLocation()
  useEffect(() => {
    if (hash === '#promotions' && !isLoading) {
      document.getElementById('promotions')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [hash, isLoading])

  if (isFoundingMember || !data) return null

  const { referral, facebookGroup, premiumGrantUntil } = data
  const link = referralLink(referral.code)
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  // progress toward the next week: 0…4 of 5, and "5 of 5" never shows because it rolls over into a reward
  const towardNext = referral.qualified % referral.inviteesPerReward

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      capture('referral_link_copied')
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      // the link stays selectable in the field
    }
  }

  async function shareLink() {
    try {
      await navigator.share({ title: 'Kalmio', text: t('promotions.referral.shareText'), url: link })
      capture('referral_link_shared')
    } catch {
      // the member closed the share sheet
    }
  }

  return (
    <div id="promotions" className="max-w-lg mt-6">
      <Card>
        <CardContent className="pt-5 space-y-5">
          <div className="flex items-center gap-2">
            <Gift size={15} className="text-gray-400 shrink-0" aria-hidden="true" />
            <h2 className="font-semibold text-sm text-[#1A1A1A]">{t('promotions.section.title')}</h2>
          </div>

          {premiumGrantUntil && (
            <p className="text-sm text-[#1A1A1A]">
              {t('promotions.section.grantUntil', {
                date: formatLocalDate(premiumGrantUntil, lang, { year: 'numeric', month: 'long', day: 'numeric' }),
              })}
            </p>
          )}

          {/* Coupon */}
          {(facebookGroup.open || justRedeemed) && (
            <div className="space-y-3">
              {!justRedeemed && (
                <p className="text-sm text-[#6B6460]">
                  {t('promotions.section.couponBody', { group: FACEBOOK_GROUP_NAME })}
                  {FACEBOOK_GROUP_URL && (
                    <>
                      {' '}
                      <a
                        href={FACEBOOK_GROUP_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => capture('facebook_group_opened')}
                        className="inline-flex items-center gap-1 font-medium text-[#F28C28] underline underline-offset-2"
                      >
                        {t('promotions.facebookGroup.openGroup')}
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    </>
                  )}
                </p>
              )}
              <CouponRedeemForm idPrefix="settings" onRedeemed={() => setJustRedeemed(true)} />
            </div>
          )}

          {/* Invitations */}
          <div className={facebookGroup.open || justRedeemed ? 'space-y-3 border-t border-[#e5e4e7] pt-5' : 'space-y-3'}>
            <h3 className="text-sm font-medium text-[#1A1A1A]">{t('promotions.referral.title')}</h3>
            <p className="text-sm text-[#6B6460]">
              {t('promotions.referral.body', { count: referral.inviteesPerReward })}
            </p>

            <div>
              <label htmlFor="referral-link" className="block text-xs font-medium text-[#6B6460] mb-1">
                {t('promotions.referral.linkLabel')}
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  id="referral-link"
                  readOnly
                  value={link}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 h-10 rounded-[12px] border border-[#e5e4e7] bg-[#F9F7F2] px-3 text-sm text-[#1A1A1A]"
                />
                <Button type="button" variant="secondary" onClick={() => void copyLink()} className="shrink-0">
                  {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {t(copied ? 'promotions.referral.copied' : 'promotions.referral.copy')}
                </Button>
                {canShare && (
                  <Button type="button" onClick={() => void shareLink()} className="shrink-0">
                    <Share2 size={14} aria-hidden="true" />
                    {t('promotions.referral.share')}
                  </Button>
                )}
              </div>
            </div>

            <div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={referral.inviteesPerReward}
                aria-valuenow={towardNext}
                aria-label={t('promotions.referral.progress', { done: towardNext, needed: referral.inviteesPerReward })}
                className="flex gap-1.5"
              >
                {Array.from({ length: referral.inviteesPerReward }, (_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 flex-1 rounded-full ${i < towardNext ? 'bg-[#F28C28]' : 'bg-[#e5e4e7]'}`}
                  />
                ))}
              </div>
              <p className="mt-2 text-sm text-[#1A1A1A]">
                {t('promotions.referral.progress', { done: towardNext, needed: referral.inviteesPerReward })}
              </p>
              <p className="text-xs text-gray-500">
                {t('promotions.referral.joined', { count: referral.joined })}
                {referral.rewards > 0 && <> {t('promotions.referral.rewards', { count: referral.rewards })}</>}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
