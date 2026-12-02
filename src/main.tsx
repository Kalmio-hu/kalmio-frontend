import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { SplashScreen } from '@capacitor/splash-screen'
import './index.css'
import './i18n'
import App from './App.tsx'
import { PersistingShell } from '@/components/PersistingShell'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* The router sits above PersistingShell on purpose: the shell remounts its subtree when the
        signed-in user changes, and a router inside it was recreated at sign-in, so the
        navigation the sign-in page had just made was lost (address bar on /app, sign-in page
        still on screen). */}
    <BrowserRouter>
      <PersistingShell>
        <App />
      </PersistingShell>
    </BrowserRouter>
  </StrictMode>,
)

// Hide the native splash screen once React has painted its first frame.
// The HTML preloader (#kalmio-preloader) takes over seamlessly — both use
// #1A1A1A so the transition is invisible. requestAnimationFrame waits for
// the first real paint before dismissing, preventing any white flash.
requestAnimationFrame(() => {
  void SplashScreen.hide({ fadeOutDuration: 200 })
})
