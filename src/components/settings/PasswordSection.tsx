import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { KeyRound } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { mapAuthError } from '@/lib/authErrors'
import { capture } from '@/lib/analytics'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'

const MIN_LENGTH = 8

/**
 * Optional password for the account. Sign-in by link, passkey, Google or Apple stays the
 * recommended path; a password is there for people who prefer one. The set-password mail
 * (from the sign-in page) lands here with `?password=1`.
 */
export function PasswordSection() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const focusRequested = searchParams.get('password') === '1'
  const sectionRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (!focusRequested) return
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    inputRef.current?.focus()
  }, [focusRequested])

  const tooShort = password.length > 0 && password.length < MIN_LENGTH

  const save = async () => {
    if (password.length < MIN_LENGTH) return
    setSaving(true)
    setError(null)
    setSaved(false)
    // A passkey sign-in carries no Supabase session, so the password cannot be changed from it.
    const { data } = await supabase.auth.getSession()
    if (!data.session) {
      setSaving(false)
      setError(t('settings.password.needsEmailSession'))
      return
    }
    const { error: err } = await supabase.auth.updateUser({ password })
    setSaving(false)
    if (err) {
      setError(t(mapAuthError(err)))
      return
    }
    capture('password_set')
    setPassword('')
    setSaved(true)
  }

  return (
    <div ref={sectionRef} className="space-y-2 border-t border-gray-100 pt-4">
      <div>
        <h3 className="font-semibold text-sm text-[#1A1A1A]">{t('settings.password.title')}</h3>
        <p className="text-xs text-gray-400 mt-0.5">{t('settings.password.hint')}</p>
      </div>
      <Label htmlFor="settings-new-password" className="sr-only">{t('settings.password.label')}</Label>
      <div className="flex gap-2">
        <Input
          id="settings-new-password"
          ref={inputRef}
          type="password"
          autoComplete="new-password"
          placeholder={t('settings.password.placeholder', { count: MIN_LENGTH })}
          value={password}
          onChange={(e) => { setPassword(e.target.value); setError(null); setSaved(false) }}
          onKeyDown={(e) => { if (e.key === 'Enter') save() }}
          className="text-sm flex-1"
        />
        <Button
          type="button"
          onClick={save}
          disabled={saving || password.length < MIN_LENGTH}
          className="gap-2 bg-midnight-black hover:bg-midnight-black/90 text-white rounded-xl"
        >
          {saving ? <Spinner /> : <KeyRound size={15} />}
          {t('settings.password.save')}
        </Button>
      </div>
      {tooShort && <p className="text-xs text-gray-400">{t('settings.password.tooShort', { count: MIN_LENGTH })}</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
      {saved && <p className="text-xs text-green-600">{t('settings.password.saved')}</p>}
    </div>
  )
}
