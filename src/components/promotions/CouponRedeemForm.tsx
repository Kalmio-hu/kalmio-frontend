/**
 * Coupon code field: redeems a code for premium days (POST /api/promotions/coupon).
 * Used by the Facebook group card on the dashboard and by the Settings card.
 */

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { promotionsService, PROMOTIONS_QUERY_KEY, type CouponResult } from '@/services/promotions'
import { USERS_ME_QUERY_KEY } from '@/services/users'
import { formatLocalDate } from '@/lib/utils'

interface Props {
  /** Distinguishes the field's id when two forms share a page. */
  idPrefix: string
  onRedeemed?: (result: CouponResult) => void
}

export function CouponRedeemForm({ idPrefix, onRedeemed }: Props) {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const lang = i18n.language?.startsWith('hu') ? 'hu' : 'en'
  const [code, setCode] = useState('')
  const [result, setResult] = useState<CouponResult | null>(null)

  const redeem = useMutation({
    mutationFn: () => promotionsService.redeemCoupon(code.trim()),
    onSuccess: (res) => {
      setResult(res)
      if (res.outcome !== 'REDEEMED') return
      void qc.invalidateQueries({ queryKey: USERS_ME_QUERY_KEY })
      void qc.invalidateQueries({ queryKey: PROMOTIONS_QUERY_KEY })
      onRedeemed?.(res)
    },
  })

  if (result?.outcome === 'REDEEMED') {
    return (
      <p role="status" className="text-sm text-[#1A1A1A]">
        {t('promotions.coupon.success', {
          count: result.premiumDays ?? 7,
          date: formatLocalDate(result.premiumUntil ?? '', lang, { year: 'numeric', month: 'long', day: 'numeric' }),
        })}
      </p>
    )
  }

  const message = redeem.isError
    ? t('promotions.coupon.error')
    : result?.outcome === 'INVALID'
      ? t('promotions.coupon.invalid')
      : result?.outcome === 'ALREADY_USED'
        ? t('promotions.coupon.alreadyUsed')
        : result?.outcome === 'ALREADY_PREMIUM'
          ? t('promotions.coupon.alreadyPremium')
          : null

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (code.trim() && !redeem.isPending) redeem.mutate()
      }}
    >
      <label htmlFor={`${idPrefix}-coupon`} className="block text-xs font-medium text-[#6B6460] mb-1">
        {t('promotions.coupon.label')}
      </label>
      <div className="flex gap-2">
        <Input
          id={`${idPrefix}-coupon`}
          value={code}
          onChange={(e) => {
            setCode(e.target.value)
            setResult(null)
            redeem.reset()
          }}
          placeholder={t('promotions.coupon.placeholder')}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          aria-describedby={message ? `${idPrefix}-coupon-message` : undefined}
          aria-invalid={message ? true : undefined}
          className="uppercase placeholder:normal-case"
        />
        <Button type="submit" disabled={!code.trim() || redeem.isPending} className="shrink-0">
          {t('promotions.coupon.submit')}
        </Button>
      </div>
      {message && (
        <p id={`${idPrefix}-coupon-message`} role="alert" className="mt-2 text-sm text-red-700">
          {message}
        </p>
      )}
    </form>
  )
}
