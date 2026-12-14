/**
 * Christmas — /karacsony
 *
 * Public one-pager for the 2026 Christmas menu campaign: six lighter festive recipes
 * (seeded by backend migration 175). The recipes are mailed to anyone with an account, free
 * plan included.
 *
 * Flow: signed out → /auth?next=/karacsony?kuldes=1 → back here → the mail goes out by itself.
 *       signed in  → the button sends the mail straight away.
 */

import { useEffect, useRef } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { useMutation } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ArrowRight, Check, Flame, Leaf, Loader2, Mail, Scale } from 'lucide-react'
import { useAuthStore } from '@/store/auth'
import { campaignService } from '@/services/campaign'
import { capture } from '@/lib/analytics'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'

const PINE = '#0F241B'
const PINE_SOFT = '#17352A'
const CREAM = '#F8F2E4'
const GOLD = '#C9A45C'
const ORANGE = '#F28C28'
const ORANGE_DARK = '#D97316'

const DISPLAY_FONT = "'Playfair Display', 'Montserrat', serif"
const ASSETS = '/assets/karacsony'

/** Must stay in step with the recipes of migration 175 (per-serving values, the menu serves four). */
const DISHES = [
  { key: 'halaszle', image: 'halaszle.jpg', kcal: 229, protein: 28, minutes: 50 },
  { key: 'sullo', image: 'sullo.jpg', kcal: 468, protein: 45, minutes: 36 },
  { key: 'krumplisalata', image: 'krumplisalata.jpg', kcal: 261, protein: 10, minutes: 45 },
  { key: 'toltottKaposzta', image: 'toltott-kaposzta.jpg', kcal: 588, protein: 43, minutes: 115 },
  { key: 'cekla', image: 'cekla.jpg', kcal: 335, protein: 7, minutes: 65 },
  { key: 'sultAlma', image: 'sult-alma.jpg', kcal: 288, protein: 8, minutes: 50 },
] as const

const AUTO_SEND_PARAM = 'kuldes'
const RETURN_PATH = `/karacsony?${AUTO_SEND_PARAM}=1`

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.6, ease: 'easeOut' as const },
}

function formatDuration(minutes: number, t: TFunction): string {
  if (minutes < 60) return t('christmas.menu.minutes', { value: minutes })
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? t('christmas.menu.hours', { h }) : t('christmas.menu.hoursMinutes', { h, m })
}

function useChristmasFont() {
  useEffect(() => {
    const id = 'kalmio-christmas-font'
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,700;1,500&display=swap'
    document.head.appendChild(link)
  }, [])
}

function Ornament({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px w-12 sm:w-20" style={{ backgroundColor: GOLD, opacity: 0.6 }} />
      <svg width="18" height="18" viewBox="0 0 24 24" fill={GOLD}>
        <path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" />
      </svg>
      <span className="h-px w-12 sm:w-20" style={{ backgroundColor: GOLD, opacity: 0.6 }} />
    </div>
  )
}

interface RequestState {
  status: 'idle' | 'pending' | 'success' | 'error'
  email?: string
  onRequest: () => void
}

function RequestBlock({ state, tone, id }: { state: RequestState; tone: 'dark' | 'light'; id?: string }) {
  const { t } = useTranslation()
  const muted = tone === 'dark' ? 'text-white/60' : 'text-[#1A1A1A]/60'

  if (state.status === 'success') {
    return (
      <div
        id={id}
        role="status"
        className="rounded-2xl p-5 sm:p-6 max-w-xl text-left"
        style={{ backgroundColor: tone === 'dark' ? 'rgba(255,255,255,0.08)' : '#FFFFFF', border: `1px solid ${GOLD}55` }}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: GOLD }}>
            <Check className="h-4 w-4" color={PINE} strokeWidth={3} />
          </span>
          <div>
            <p className={`font-bold text-lg ${tone === 'dark' ? 'text-white' : 'text-[#1A1A1A]'}`}>{t('christmas.sent.title')}</p>
            <p className={`mt-1 text-sm leading-relaxed ${tone === 'dark' ? 'text-white/75' : 'text-[#1A1A1A]/70'}`}>
              {t('christmas.sent.body', { email: state.email })}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                to="/app/recipes"
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold"
                style={{ backgroundColor: ORANGE, color: '#111111' }}
              >
                {t('christmas.sent.openApp')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button type="button" onClick={state.onRequest} className={`text-sm underline underline-offset-4 ${muted}`}>
                {t('christmas.sent.resend')}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const pending = state.status === 'pending'
  return (
    <div id={id} className="max-w-xl">
      <button
        type="button"
        onClick={state.onRequest}
        disabled={pending}
        className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full px-7 sm:px-9 py-4 text-base sm:text-lg font-bold shadow-lg transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-80 disabled:hover:scale-100"
        style={{ backgroundColor: ORANGE, color: '#111111' }}
        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = ORANGE_DARK)}
        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = ORANGE)}
      >
        {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Mail className="h-5 w-5" />}
        {pending ? t('christmas.cta.sending') : t('christmas.cta.label')}
      </button>
      {state.status === 'error' ? (
        <p role="alert" className="mt-3 text-sm text-red-400">{t('christmas.cta.error')}</p>
      ) : (
        <p className={`mt-3 text-sm ${muted}`}>{t('christmas.cta.hint')}</p>
      )}
    </div>
  )
}

export function Christmas() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const session = useAuthStore((s) => s.session)
  const initialized = useAuthStore((s) => s.initialized)
  const locale = i18n.language?.startsWith('en') ? 'en' : 'hu'
  useChristmasFont()

  const send = useMutation({
    mutationFn: () => campaignService.sendChristmasRecipes(locale),
    onSuccess: (result) => capture('christmas_recipes_sent', { alreadySent: result.alreadySent }),
    onError: () => capture('christmas_recipes_failed'),
  })

  // The tab title comes from useDocumentTitle (App.tsx), the link preview from the campaign shell (vite.config.ts).
  useEffect(() => {
    capture('christmas_landing_viewed')
  }, [])

  // Back from sign-up with ?kuldes=1: send the mail without a second click. The ref keeps
  // StrictMode's double effect (and a re-render) from sending it twice.
  const autoSent = useRef(false)
  const wantsAutoSend = searchParams.get(AUTO_SEND_PARAM) === '1'
  useEffect(() => {
    if (!wantsAutoSend || !initialized || autoSent.current) return
    autoSent.current = true
    const next = new URLSearchParams(searchParams)
    next.delete(AUTO_SEND_PARAM)
    setSearchParams(next, { replace: true })
    if (session) send.mutate()
  }, [wantsAutoSend, initialized, session]) // eslint-disable-line react-hooks/exhaustive-deps

  function request() {
    capture('christmas_cta_clicked', { signedIn: !!session })
    if (session) send.mutate()
    else navigate(`/auth?next=${encodeURIComponent(RETURN_PATH)}`)
  }

  const state: RequestState = {
    status: send.status,
    email: send.data?.email,
    onRequest: request,
  }

  const reasons = [
    { icon: Flame, key: 'oven' },
    { icon: Leaf, key: 'yoghurt' },
    { icon: Scale, key: 'portions' },
  ] as const

  return (
    <div className="min-h-screen w-full overflow-x-hidden" style={{ backgroundColor: PINE, color: '#FFFFFF' }}>
      {/* ── Nav ── */}
      <nav className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-5 sm:px-8 py-4">
        <Link to="/">
          <img src="/assets/images/logo.png" alt="Kalmio" className="h-8 object-contain" />
        </Link>
        <div className="flex items-center gap-3 sm:gap-4">
          <span className="hidden sm:block text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: GOLD }}>
            {t('christmas.navTag')}
          </span>
          <LanguageSwitcher />
        </div>
      </nav>

      {/* ── Hero ── */}
      <header className="relative flex min-h-[92vh] items-end overflow-hidden md:items-center">
        {/* The photo keeps its food on the right; its own dark left third blends into the page colour. */}
        <img
          src={`${ASSETS}/hero.jpg`}
          alt=""
          className="absolute inset-y-0 right-0 h-full w-full object-cover object-[72%_center] md:w-[74%] md:object-right"
          fetchPriority="high"
        />
        <div
          className="absolute inset-0 md:hidden"
          style={{ background: `linear-gradient(0deg, ${PINE} 0%, ${PINE}F5 50%, ${PINE}B3 68%, ${PINE}33 100%)` }}
        />
        <div
          className="absolute inset-0 hidden md:block"
          style={{ background: `linear-gradient(90deg, ${PINE} 0%, ${PINE} 27%, ${PINE}D9 42%, ${PINE}00 66%), linear-gradient(0deg, ${PINE} 0%, ${PINE}00 20%)` }}
        />
        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12 pt-28 pb-14 md:py-28">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="max-w-xl"
          >
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.25em]" style={{ color: GOLD }}>
              {t('christmas.hero.eyebrow')}
            </p>
            <h1
              className="mt-4 text-[2.4rem] leading-[1.1] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08] font-medium"
              style={{ fontFamily: DISPLAY_FONT, fontWeight: 500 }}
            >
              {t('christmas.hero.headline')}
            </h1>
            <p className="mt-6 max-w-md text-base sm:text-xl leading-relaxed text-white/80">
              {t('christmas.hero.sub')}
            </p>
            <div className="mt-9">
              <RequestBlock state={state} tone="dark" id="kerem" />
            </div>
          </motion.div>
        </div>
      </header>

      {/* ── The menu ── */}
      <section style={{ backgroundColor: CREAM, color: '#1A1A1A' }}>
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-20 sm:py-28">
          <motion.div {...fadeUp} className="mx-auto max-w-2xl text-center">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.25em]" style={{ color: '#9A7A36' }}>
              {t('christmas.menu.eyebrow')}
            </p>
            <h2 className="mt-3 text-3xl sm:text-5xl" style={{ fontFamily: DISPLAY_FONT, fontWeight: 500 }}>
              {t('christmas.menu.headline')}
            </h2>
            <Ornament className="mt-6" />
            <p className="mt-6 text-base sm:text-lg leading-relaxed text-[#1A1A1A]/70">{t('christmas.menu.intro')}</p>
          </motion.div>

          <div className="mt-16 sm:mt-24 space-y-16 sm:space-y-24">
            {DISHES.map((dish, index) => {
              const flipped = index % 2 === 1
              return (
                <motion.article
                  key={dish.key}
                  {...fadeUp}
                  className="grid items-center gap-7 sm:gap-14 md:grid-cols-2"
                >
                  <div className={flipped ? 'md:order-2' : ''}>
                    <div className="relative">
                      <div
                        className="absolute -inset-2 sm:-inset-3 rounded-[28px]"
                        style={{ border: `1px solid ${GOLD}80` }}
                        aria-hidden="true"
                      />
                      <img
                        src={`${ASSETS}/${dish.image}`}
                        alt={t(`christmas.dishes.${dish.key}.name`)}
                        loading="lazy"
                        width={1536}
                        height={1024}
                        className="relative aspect-[3/2] w-full rounded-[20px] object-cover shadow-[0_24px_60px_-24px_rgba(15,36,27,0.55)]"
                      />
                    </div>
                  </div>
                  <div className={flipped ? 'md:order-1 md:text-right' : ''}>
                    <p className="text-xs font-semibold uppercase tracking-[0.25em]" style={{ color: '#9A7A36' }}>
                      <span className="tabular-nums">{String(index + 1).padStart(2, '0')}</span>
                      <span className="mx-2">·</span>
                      {t(`christmas.dishes.${dish.key}.course`)}
                    </p>
                    <h3 className="mt-3 text-2xl sm:text-4xl leading-tight" style={{ fontFamily: DISPLAY_FONT, fontWeight: 500 }}>
                      {t(`christmas.dishes.${dish.key}.name`)}
                    </h3>
                    <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#1A1A1A]/70">
                      {t(`christmas.dishes.${dish.key}.description`)}
                    </p>
                    <ul className={`mt-5 flex flex-wrap gap-2 text-sm font-semibold ${flipped ? 'md:justify-end' : ''}`}>
                      <li className="rounded-full px-3.5 py-1.5" style={{ backgroundColor: '#EFE5CC' }}>
                        {t('christmas.menu.kcal', { value: dish.kcal })}
                      </li>
                      <li className="rounded-full px-3.5 py-1.5" style={{ backgroundColor: '#EFE5CC' }}>
                        {t('christmas.menu.protein', { value: dish.protein })}
                      </li>
                      <li className="rounded-full px-3.5 py-1.5" style={{ backgroundColor: '#EFE5CC' }}>
                        {formatDuration(dish.minutes, t)}
                      </li>
                    </ul>
                  </div>
                </motion.article>
              )
            })}
          </div>

          <p className="mt-16 text-center text-sm text-[#1A1A1A]/50">{t('christmas.menu.footnote')}</p>
        </div>
      </section>

      {/* ── Why lighter ── */}
      <section style={{ backgroundColor: PINE }}>
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-20 sm:py-28">
          <motion.div {...fadeUp} className="max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.25em]" style={{ color: GOLD }}>
              {t('christmas.why.eyebrow')}
            </p>
            <h2 className="mt-3 text-3xl sm:text-5xl leading-tight" style={{ fontFamily: DISPLAY_FONT, fontWeight: 500 }}>
              {t('christmas.why.headline')}
            </h2>
          </motion.div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {reasons.map(({ icon: Icon, key }) => (
              <motion.div
                key={key}
                {...fadeUp}
                className="rounded-2xl p-7"
                style={{ backgroundColor: PINE_SOFT, border: '1px solid rgba(255,255,255,0.06)' }}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: `${GOLD}26` }}>
                  <Icon className="h-5 w-5" color={GOLD} />
                </span>
                <h3 className="mt-5 text-xl font-bold">{t(`christmas.why.${key}.title`)}</h3>
                <p className="mt-2.5 leading-relaxed text-white/70">{t(`christmas.why.${key}.body`)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section style={{ backgroundColor: CREAM, color: '#1A1A1A' }}>
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-20 sm:py-28">
          <motion.div {...fadeUp} className="mx-auto max-w-2xl text-center">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.25em]" style={{ color: '#9A7A36' }}>
              {t('christmas.how.eyebrow')}
            </p>
            <h2 className="mt-3 text-3xl sm:text-5xl" style={{ fontFamily: DISPLAY_FONT, fontWeight: 500 }}>
              {t('christmas.how.headline')}
            </h2>
          </motion.div>
          <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            {(['register', 'mail', 'list'] as const).map((key, index) => (
              <motion.li key={key} {...fadeUp} className="text-center md:text-left">
                <span className="text-6xl leading-none" style={{ fontFamily: DISPLAY_FONT, fontStyle: 'italic', color: GOLD }}>
                  {index + 1}
                </span>
                <h3 className="mt-3 text-xl font-bold">{t(`christmas.how.${key}.title`)}</h3>
                <p className="mt-2.5 leading-relaxed text-[#1A1A1A]/70">{t(`christmas.how.${key}.body`)}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Closing call ── */}
      <section className="relative" style={{ backgroundColor: PINE }}>
        <div className="mx-auto flex max-w-3xl flex-col items-center px-5 sm:px-8 py-20 sm:py-28 text-center">
          <Ornament />
          <h2 className="mt-8 text-3xl sm:text-5xl leading-tight" style={{ fontFamily: DISPLAY_FONT, fontWeight: 500 }}>
            {t('christmas.closing.headline')}
          </h2>
          <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-white/75">{t('christmas.closing.body')}</p>
          <div className="mt-9 flex w-full justify-center [&>div]:flex [&>div]:flex-col [&>div]:items-center">
            <RequestBlock state={state} tone="dark" />
          </div>
        </div>
        <footer className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 sm:px-8 py-6 text-sm text-white/50 sm:flex-row">
            <p>{t('christmas.footer.note')}</p>
            <div className="flex gap-5">
              <Link to="/privacy" className="hover:text-white/80">{t('christmas.footer.privacy')}</Link>
              <Link to="/terms" className="hover:text-white/80">{t('christmas.footer.terms')}</Link>
              <Link to="/" className="hover:text-white/80">kalmio.hu</Link>
            </div>
          </div>
        </footer>
      </section>
    </div>
  )
}
