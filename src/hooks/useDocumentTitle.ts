import { isMoveHost } from '@/lib/hosts'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'

/** Public campaign pages that carry their own tab title. */
const CAMPAIGN_TITLES: Record<string, string> = {
  '/karacsony': 'christmas.pageTitle',
}

/**
 * Sets document.title reactively from the i18n key `meta.tabTitle` (a campaign page gets its own).
 * Call once at the root of the component tree (App.tsx), inside the router.
 * Re-runs whenever the active locale or the path changes.
 */
export function useDocumentTitle() {
  const { t, i18n } = useTranslation()
  const { pathname } = useLocation()
  const campaignKey = CAMPAIGN_TITLES[pathname.replace(/\/+$/, '')]

  useEffect(() => {
    if (campaignKey) document.title = t(campaignKey)
    else document.title = isMoveHost() ? t('meta.moveTabTitle') : t('meta.tabTitle')
  }, [t, i18n.language, campaignKey])
}
