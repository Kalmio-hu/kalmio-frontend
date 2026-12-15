import React, { useEffect, Suspense } from 'react'
import posthog from 'posthog-js'
import { isMoveHost, mainOrigin } from '@/lib/hosts'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AppShell } from '@/components/layout/AppShell'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { AdminRoute } from '@/components/AdminRoute'
import { LandingPage } from '@/pages/LandingPage'
import { Auth } from '@/pages/Auth'
import { AuthCallback } from '@/pages/AuthCallback'
import { Dashboard } from '@/pages/Dashboard'
import { Recipes } from '@/pages/Recipes'
import { Ingredients } from '@/pages/Ingredients'
import { ShoppingList } from '@/pages/ShoppingList'
import { Fridge } from '@/pages/Fridge'
import { Grooming } from '@/pages/Grooming'
import { RetailProducts } from '@/pages/RetailProducts'
import { RetailProviders } from '@/pages/RetailProviders'
import { Settings } from '@/pages/Settings'
import { Profile } from '@/pages/Profile'
import { UserManagement } from '@/pages/admin/UserManagement'
import { IpVault } from '@/pages/admin/IpVault'
import { ContentReview } from '@/pages/admin/ContentReview'
import { RecipeFamilies } from '@/pages/admin/RecipeFamilies'
import { TransferOrders } from '@/pages/admin/TransferOrders'
import { InvestorVault } from '@/pages/InvestorVault'
import { Valuation } from '@/pages/Valuation'
import { CaptainsBridge } from '@/pages/CaptainsBridge'
import { BlogIndex } from '@/pages/BlogIndex'
import { BlogPost } from '@/pages/BlogPost'
import { Privacy } from '@/pages/Privacy'
import { Terms } from '@/pages/Terms'
import { OAuthConsent } from '@/pages/OAuthConsent'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth'
import { restorePasskeySession, clearPasskeyToken } from '@/lib/passkeySession'
import { usersService } from '@/services/users'
import { Toaster, toast } from '@/components/ui/toast'
import { OfflineBanner } from '@/components/OfflineBanner'
import { CookieConsent } from '@/components/CookieConsent'
import { BarionIdentity } from '@/components/BarionIdentity'
import { initAnalytics, identify, resetIdentity, registerSuperProperties, pageView } from '@/lib/analytics'
import { promotionsService } from '@/services/promotions'
import { rememberReferralFromUrl, storedReferral, forgetReferral } from '@/lib/referral'
import i18n from '@/i18n'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { Grove } from '@/pages/Grove'
import { FoundingMember } from '@/pages/FoundingMember'
import { Premium } from '@/pages/Premium'
import { PremiumSuccess } from '@/pages/PremiumSuccess'
import { GuestFoundingMember } from '@/pages/GuestFoundingMember'
import { GuestFoundingMemberSuccess } from '@/pages/GuestFoundingMemberSuccess'
import { GuestFoundingMemberClaim } from '@/pages/GuestFoundingMemberClaim'
import { Family } from '@/pages/Family'
import { Plans } from '@/pages/Plans'
import { PlanCreate } from '@/pages/PlanCreate'
import { PlanDetail } from '@/pages/PlanDetail'
import { ScheduleDetail } from '@/pages/ScheduleDetail'
import { OnboardingShell } from '@/pages/onboarding/OnboardingShell'
import { ConversationalOnboarding } from '@/pages/onboarding/ConversationalOnboarding'
import { OnboardingGate } from '@/components/OnboardingGate'
import { MemberView } from '@/pages/MemberView'
import ReceiptScanPage from '@/pages/ReceiptScanPage'
import { CookMode } from '@/pages/CookMode'
import { RetailConnectCallback } from '@/pages/RetailConnectCallback'
import { RecipeDetail } from '@/pages/RecipeDetail'
import { CraftConference } from '@/pages/CraftConference'
import { Christmas } from '@/pages/Christmas'
import { MoveReviewQueue } from '@/pages/admin/MoveReviewQueue'
// Kalmio Move — loaded on demand through the feature index only (movement-prd.md D8).
import { MoveRoutes, MoveStartRoute, MovePlayerRoute, MoveLandingRoute } from '@/features/move'

// _preview pages — lazy-loaded and only registered as routes in DEV.
// Vite's dead-code elimination ensures they are absent from production chunks.
const PlantingPreview = import.meta.env.DEV
  ? React.lazy(() => import('@/pages/_preview/PlantingPreview').then(m => ({ default: m.PlantingPreview })))
  : null
const DiofaPreview = import.meta.env.DEV
  ? React.lazy(() => import('@/pages/_preview/DiofaPreview').then(m => ({ default: m.DiofaPreview })))
  : null
const TasteSwipePreview = import.meta.env.DEV
  ? React.lazy(() => import('@/pages/_preview/TasteSwipePreview').then(m => ({ default: m.TasteSwipePreview })))
  : null

initAnalytics()

// Register ?_test_source=... as a sticky super-property so test sessions
// are flagged on every event throughout the browser session.
const _testSource = new URLSearchParams(window.location.search).get('_test_source')
if (_testSource) {
  registerSuperProperties({ test_source: _testSource })
}

// An invitation link (?ref=CODE) is remembered until the visitor has an account.
rememberReferralFromUrl()

function AuthProvider({ children }: { children: React.ReactNode }) {
  const setSession = useAuthStore((s) => s.setSession)
  const setAppRole = useAuthStore((s) => s.setAppRole)
  const session = useAuthStore((s) => s.session)
  const impersonationToken = useAuthStore((s) => s.impersonationToken)

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        clearPasskeyToken()
        setSession(session)
        // Associate the PostHog anonymous profile with the authenticated user.
        identify(session.user.id)
      } else if (event === 'INITIAL_SESSION') {
        const restored = restorePasskeySession()
        setSession(restored)
        if (restored) {
          identify(restored.user.id)
        }
      } else {
        clearPasskeyToken()
        setSession(null)
        // Reset PostHog so the next anonymous session starts fresh.
        resetIdentity()
      }
    })

    return () => subscription.unsubscribe()
  }, [setSession])

  useEffect(() => {
    if (session) {
      usersService.getMe()
        .then(user => {
          setAppRole(user.role)
          registerSuperProperties({ isAdmin: user.role === 'ADMIN' })
          if (session) posthog.setPersonProperties({ isAdmin: user.role === 'ADMIN' })
          // The account row exists now: hand over the invitation the visitor arrived with, once.
          // Never under impersonation: read the store now, the effect's closure may predate it.
          const invitation = useAuthStore.getState().impersonationToken ? null : storedReferral()
          if (invitation) {
            promotionsService.acceptReferral(invitation)
              .then((outcome) => {
                forgetReferral()
                if (outcome === 'ACCEPTED') {
                  toast({
                    title: i18n.t('promotions.referral.acceptedTitle'),
                    description: i18n.t('promotions.referral.acceptedBody'),
                    duration: 10_000,
                  })
                }
              })
              .catch(() => {
                // kept for the next visit
              })
          }
        })
        .catch(() => setAppRole('USER'))
    } else {
      setAppRole(null)
    }
  }, [session, impersonationToken, setAppRole])

  return <>{children}</>
}

/**
 * Fires a manual `$pageview` event on every route change.
 * Must be rendered inside BrowserRouter so useLocation() is available.
 * capture_pageview is disabled in PostHog init — we own all page view tracking.
 */
function PageViewTracker() {
  const location = useLocation()
  const { i18n } = useTranslation()
  const session = useAuthStore((s) => s.session)

  useEffect(() => {
    pageView(location.pathname, i18n.resolvedLanguage ?? i18n.language, !!session)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname])

  return null
}

/** On move.kalmio.hu every path but the landing continues on the main site (app, sign-in, legal pages). */
function MoveHostRedirect() {
  const location = useLocation()
  useEffect(() => {
    if (isMoveHost() && location.pathname !== '/') {
      window.location.replace(`${mainOrigin()}${location.pathname}${location.search}${location.hash}`)
    }
  }, [location])
  return null
}

// A direct load of any other path on the Move host: nothing renders, the effect above redirects.
const OFF_MOVE_LANDING = isMoveHost() && window.location.pathname !== '/'

export default function App() {
  useDocumentTitle()

  return (
    <>
      <Toaster />
      <OfflineBanner />
      {/* The BrowserRouter lives in main.tsx, above PersistingShell (see there). */}
      <PageViewTracker />
      <MoveHostRedirect />
      <CookieConsent />
      <AuthProvider>
        <BarionIdentity />
        {!OFF_MOVE_LANDING && <Routes>
          {/* move.kalmio.hu holds only the Move landing; www keeps it at /move */}
          <Route path="/" element={isMoveHost() ? <MoveLandingRoute /> : <LandingPage />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          {/* Kalmio Move public landing — leads straight into /app/move/start (D8 rule 9) */}
          <Route path="/move" element={<MoveLandingRoute />} />
          {/* Guest Founding Member order — PUBLIC, bank transfer only. The confirmed
              order is claimed after the buyer registers. */}
          <Route path="/founding-member" element={<GuestFoundingMember />} />
          {/* Legacy guest Barion return page — kept for sessions started before the
              switch to bank transfer and for links in sent emails. */}
          <Route path="/founding-member/success" element={<GuestFoundingMemberSuccess />} />
          <Route element={<ProtectedRoute />}>
            {/* Claim a settled guest payment. OUTSIDE OnboardingGate so a brand-new
                user is granted membership before being routed into onboarding. */}
            <Route path="/founding-member/claim" element={<GuestFoundingMemberClaim />} />
            {/* Full-screen onboarding flow — no AppShell sidebar/nav chrome.
                These routes are intentionally OUTSIDE OnboardingGate so that
                new users can reach them before completing the flow. */}
            <Route path="/app/onboarding" element={<OnboardingShell />} />
            {/* Conversational onboarding alternative — E11.7, premium-only */}
            <Route path="/app/onboarding/conversational" element={<ConversationalOnboarding />} />
            {/* Kalmio Move start flow and full-screen player — OUTSIDE OnboardingGate's
                nutrition logic and outside both shells (movement-build-contract.md §2). */}
            <Route path="/app/move/start" element={<MoveStartRoute />} />
            <Route path="/app/move/session/:sessionId" element={<MovePlayerRoute />} />
            {/* OnboardingGate — redirects first-time users to /app/onboarding.
                Passes through for users who have completed or skipped onboarding.
                See src/components/OnboardingGate.tsx — KALMIO-45. */}
            <Route element={<OnboardingGate />}>
              {/* Cook mode is rendered OUTSIDE AppShell so it can claim every
                  pixel for the phone-propped-in-the-kitchen experience. */}
              <Route path="/app/recipes/:id/cook" element={<CookMode />} />
              <Route path="/app/retail/connect/callback" element={<RetailConnectCallback />} />
              {/* Kalmio Move space — its own shell with four destinations (D8 rule 2).
                  The gate always lets /app/move/* through. */}
              <Route path="/app/move/*" element={<MoveRoutes />} />
              <Route path="/app" element={<AppShell />}>
                <Route index element={<Dashboard />} />
                {/* Recipe detail page — must appear before the list route so
                    React Router resolves /app/recipes/:id correctly. */}
                <Route path="recipes/:id" element={<RecipeDetail />} />
                <Route path="recipes" element={<Recipes />} />
                <Route path="ingredients" element={<Ingredients />} />
                <Route path="shopping-list" element={<ShoppingList />} />
                {/* Persistent in-store shopping checklist (KALMIO-375 / C12) */}
                <Route path="shop/:planId" element={<Navigate to="/app/shopping-list" replace />} />
                <Route path="fridge" element={<Fridge />} />
                <Route path="grooming" element={<Grooming />} />
                {/* retail-products legacy path — redirect to admin route (KALMIO-305) */}
                <Route path="retail-products" element={<Navigate to="/app/admin/retail/products" replace />} />
                {/* /app/shopping → canonical /app/shopping-list */}
                <Route path="shopping" element={<Navigate to="/app/shopping-list" replace />} />
                <Route path="settings" element={<Settings />} />
                <Route path="profile" element={<Profile />} />
                {/* Preferences page folded into Profile tabs (KALMIO).
                    Legacy bookmarks land on the Diet tab. */}
                <Route path="preferences" element={<Navigate to="/app/profile?tab=diet" replace />} />
                <Route path="grove" element={<Grove />} />
                {/* Kalmio Prémium — Barion recurring card subscription */}
                <Route path="premium" element={<Premium />} />
                <Route path="premium/success" element={<PremiumSuccess />} />
                {/* Founding Member — bank transfer only; the Barion success page is gone */}
                <Route path="founding-member" element={<FoundingMember />} />
                <Route path="founding-member/success" element={<Navigate to="/app/founding-member" replace />} />
                <Route path="family" element={<Family />} />
                {/* The cart is the shopping list — one surface (KALMIO consolidation) */}
                <Route path="cart" element={<Navigate to="/app/shopping-list" replace />} />
                <Route path="cart/:cartId/receipt" element={<ReceiptScanPage />} />
                <Route path="members/:memberId" element={<MemberView />} />
                <Route path="plans" element={<Plans />} />
                <Route path="plans/new" element={<PlanCreate />} />
                <Route path="plans/:id" element={<PlanDetail />} />
                {/* Schedules / Rhythm — redirected to Plans after KALMIO-306 nav consolidation.
                    Backend entities are preserved; scheduling is now a tab on Plan detail. */}
                <Route path="schedules" element={<Navigate to="/app/plans" replace />} />
                <Route path="schedules/new" element={<Navigate to="/app/plans" replace />} />
                <Route path="schedules/:id" element={<ScheduleDetail />} />
                <Route path="calendar" element={<Navigate to="/app?view=calendar" replace />} />
                {import.meta.env.DEV && PlantingPreview && DiofaPreview && TasteSwipePreview && (
                  <>
                    <Route path="_preview/planting" element={<Suspense fallback={null}><PlantingPreview /></Suspense>} />
                    <Route path="_preview/diofa" element={<Suspense fallback={null}><DiofaPreview /></Suspense>} />
                    <Route path="_preview/taste-swipe" element={<Suspense fallback={null}><TasteSwipePreview /></Suspense>} />
                  </>
                )}
                <Route element={<AdminRoute />}>
                  <Route path="admin/users" element={<UserManagement />} />
                  <Route path="admin/ip-vault" element={<IpVault />} />
                  <Route path="admin/content-review" element={<ContentReview />} />
                  {/* Recipe families admin (W10 / recipe-families epic) */}
                  <Route path="admin/recipe-families" element={<RecipeFamilies />} />
                  {/* Retail routes moved under admin (KALMIO-305) */}
                  <Route path="admin/retail/products" element={<RetailProducts />} />
                  <Route path="admin/retail/providers" element={<RetailProviders />} />
                  {/* Kalmio Move demonstration review queue (movement-prd.md §12.4) */}
                  <Route path="admin/move/review" element={<MoveReviewQueue />} />
                  {/* Founding Member bank-transfer orders — confirm / cancel */}
                  <Route path="admin/founding-member/transfers" element={<TransferOrders />} />
                </Route>
              </Route>
            </Route>
          </Route>
          <Route path="/oauth/consent" element={<OAuthConsent />} />
          <Route path="/craft" element={<CraftConference />} />
          <Route path="/karacsony" element={<Christmas />} />
          <Route path="/christmas" element={<Navigate to="/karacsony" replace />} />
          <Route path="/vault" element={<InvestorVault />} />
          <Route path="/valuation" element={<Valuation />} />
          <Route path="/timeline" element={<CaptainsBridge />} />
          <Route path="/blog" element={<BlogIndex />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>}
      </AuthProvider>
    </>
  )
}
