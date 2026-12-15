/**
 * Dashboard card: join the Facebook group, find the code in its pinned post, get a week of Prémium.
 *
 * Shown to a signed-in member until they redeem the code or say they are not interested (the
 * choice is kept on the account as a coachmark, so it holds on every device). The code itself is
 * never shown here: it lives in the group.
 */

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ExternalLink, X } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CouponRedeemForm } from '@/components/promotions/CouponRedeemForm'
import { promotionsService, PROMOTIONS_QUERY_KEY } from '@/services/promotions'
import { usersService, USERS_ME_QUERY_KEY } from '@/services/users'
import { FACEBOOK_GROUP_NAME, FACEBOOK_GROUP_OFFER_COACHMARK, FACEBOOK_GROUP_URL } from '@/lib/community'
import { capture } from '@/lib/analytics'

export function FacebookGroupOfferCard() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [entering, setEntering] = useState(false)
  // Keeps the confirmation on screen after the offer itself closes (the redeemed code ends it).
  const [redeemed, setRedeemed] = useState(false)

  const me = useQuery({ queryKey: USERS_ME_QUERY_KEY, queryFn: usersService.getMe, staleTime: 30_000 })
  const promotions = useQuery({
    queryKey: PROMOTIONS_QUERY_KEY,
    queryFn: promotionsService.getMine,
    staleTime: 60_000,
    enabled: !!FACEBOOK_GROUP_URL,
  })

  const dismiss = useMutation({
    mutationFn: () => usersService.markCoachmarkSeen(FACEBOOK_GROUP_OFFER_COACHMARK),
    onSuccess: (updated) => qc.setQueryData(USERS_ME_QUERY_KEY, updated),
  })

  const dismissed = me.data?.coachmarksSeen?.includes(FACEBOOK_GROUP_OFFER_COACHMARK) ?? true
  const open = promotions.data?.facebookGroup.open === true
  if (!FACEBOOK_GROUP_URL || dismissed || dismiss.isPending || (!open && !redeemed)) return null

  return (
    <div className="px-4 pt-4">
      <Card>
        <CardContent className="pt-5 pb-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-headline font-bold text-[#1A1A1A]">{t('promotions.facebookGroup.title')}</h3>
            <button
              type="button"
              onClick={() => {
                if (!redeemed) capture('facebook_group_offer_dismissed')
                dismiss.mutate()
              }}
              aria-label={t(redeemed ? 'common.close' : 'promotions.facebookGroup.dismiss')}
              className="shrink-0 -mt-1 -mr-1 p-1 rounded-full text-gray-400 hover:text-[#1A1A1A] hover:bg-black/5"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {!redeemed && (
            <p className="text-sm text-[#6B6460] mt-1 mb-4">
              {t('promotions.facebookGroup.body', { group: FACEBOOK_GROUP_NAME })}
            </p>
          )}

          {/* One form instance from typing to the confirmation: it holds the result it shows. */}
          {entering ? (
            <div className={redeemed ? 'mt-2' : undefined}>
              <CouponRedeemForm idPrefix="fb-offer" onRedeemed={() => setRedeemed(true)} />
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild size="sm">
                <a
                  href={FACEBOOK_GROUP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => capture('facebook_group_opened')}
                >
                  {t('promotions.facebookGroup.openGroup')}
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setEntering(true)}>
                {t('promotions.facebookGroup.haveCode')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  capture('facebook_group_offer_dismissed')
                  dismiss.mutate()
                }}
              >
                {t('promotions.facebookGroup.dismiss')}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
