/**
 * The landing page's Christmas touch for the 2026 menu campaign (/karacsony): snow over the hero, a small festive
 * pill above the headline and a band under the hero. Rendered only while `isChristmasCampaignLive()`.
 */

import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { ArrowRight } from 'lucide-react'
import { capture } from '@/lib/analytics'

const PINE = '#0F241B'
const GOLD = '#C9A45C'
const DISPLAY_FONT = "'Playfair Display', Georgia, serif"

/** Fixed, not random: the same snow on every render, no layout work at run time. */
const FLAKES = Array.from({ length: 28 }, (_, i) => {
  const left = (i * 37 + 11) % 100
  const size = 2 + ((i * 7) % 4)
  return {
    left: `${left}%`,
    size,
    duration: 9 + ((i * 5) % 9),
    delay: -((i * 13) % 17),
    drift: ((i % 5) - 2) * 14,
    opacity: 0.35 + ((i * 3) % 5) * 0.11,
  }
})

/** Slow snow over the hero. Decorative, hidden from assistive tech, off under prefers-reduced-motion. */
export function Snowfall() {
  return (
    <div className="kalmio-snow pointer-events-none absolute inset-0 z-[5] overflow-hidden" aria-hidden="true">
      {FLAKES.map((flake, i) => (
        <span
          key={i}
          className="kalmio-snowflake"
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDuration: `${flake.duration}s`,
            animationDelay: `${flake.delay}s`,
            ['--kalmio-snow-drift' as string]: `${flake.drift}px`,
          }}
        />
      ))}
    </div>
  )
}

function Sprig({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2.5 7.6 9h2.6L5.6 15.2h3.3L4.5 21h15l-4.4-5.8h3.3L13.8 9h2.6L12 2.5Z" fill="#3E7A54" />
      <path d="M12 1.2l.62 1.5 1.6.14-1.22 1.04.38 1.56L12 4.6l-1.38.84.38-1.56-1.22-1.04 1.6-.14L12 1.2Z" fill={GOLD} />
      <circle cx="10" cy="12.4" r="1" fill="#D9534F" />
      <circle cx="14.2" cy="17" r="1" fill={GOLD} />
      <circle cx="9" cy="18.2" r="1" fill="#D9534F" />
    </svg>
  )
}

/** The pill above the hero headline. */
export function ChristmasPill() {
  const { t } = useTranslation()
  return (
    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-6">
      <Link
        to="/karacsony"
        onClick={() => capture('christmas_landing_link_clicked', { place: 'hero_pill' })}
        className="group inline-flex items-center gap-2.5 rounded-full py-1.5 pl-2 pr-4 text-sm text-white backdrop-blur-sm transition-colors"
        style={{ backgroundColor: 'rgba(15,36,27,0.72)', border: `1px solid ${GOLD}99` }}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10">
          <Sprig />
        </span>
        <span className="font-semibold" style={{ color: '#E9D5A3' }}>{t('landing.christmas.pillTag')}</span>
        <span className="hidden text-white/85 sm:inline">{t('landing.christmas.pillText')}</span>
        <ArrowRight className="h-3.5 w-3.5 text-white/70 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </motion.div>
  )
}

/** The band under the hero: the festive table and the way to the menu. */
export function ChristmasBanner() {
  const { t } = useTranslation()
  return (
    <section className="relative overflow-hidden px-6 py-14 sm:py-16" style={{ backgroundColor: PINE }}>
      {/* A string of lights along the top edge */}
      <div className="absolute inset-x-0 top-0 flex justify-around px-4" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <span
            key={i}
            className="kalmio-light mt-[-3px] h-2.5 w-2.5 rounded-full"
            style={{
              color: ['#E9C46A', '#D9534F', '#7FB069', '#F28C28'][i % 4],
              backgroundColor: 'currentColor',
              animationDelay: `${(i % 6) * 0.4}s`,
            }}
          />
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.6 }}
        className="mx-auto grid max-w-6xl items-center gap-8 md:grid-cols-[1.05fr_1fr] md:gap-12"
      >
        <div className="text-center md:text-left">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em]" style={{ color: GOLD }}>
            <Sprig size={18} />
            {t('landing.christmas.eyebrow')}
          </p>
          <h2 className="mt-3 text-3xl leading-tight text-white sm:text-4xl" style={{ fontFamily: DISPLAY_FONT, fontWeight: 500 }}>
            {t('landing.christmas.title')}
          </h2>
          <p className="mx-auto mt-4 max-w-md leading-relaxed text-white/75 md:mx-0">{t('landing.christmas.body')}</p>
          <Link
            to="/karacsony"
            onClick={() => capture('christmas_landing_link_clicked', { place: 'banner' })}
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#F28C28] px-7 py-3.5 font-bold text-[#111111] transition-colors hover:bg-[#e07820]"
          >
            {t('landing.christmas.cta')}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <Link
          to="/karacsony"
          onClick={() => capture('christmas_landing_link_clicked', { place: 'banner_photo' })}
          className="relative block"
          aria-label={t('landing.christmas.cta')}
        >
          <span className="absolute -inset-2 rounded-[26px]" style={{ border: `1px solid ${GOLD}80` }} aria-hidden="true" />
          <img
            src="/assets/karacsony/og.jpg"
            alt={t('landing.christmas.photoAlt')}
            width={1200}
            height={630}
            loading="lazy"
            className="relative aspect-[1200/630] w-full rounded-[18px] object-cover shadow-[0_24px_60px_-24px_rgba(0,0,0,0.7)]"
          />
        </Link>
      </motion.div>
    </section>
  )
}
