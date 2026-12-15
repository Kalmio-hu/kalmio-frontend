import i18n from '../i18n'

/**
 * Display label for an ingredient unit (`G`, `ML`, `PIECE`) in the current
 * UI language: "g", "ml", "db" / "pc". Unknown units fall back to lower case.
 * Never render the raw enum: Hungarian readers saw "2 PIECE".
 */
export function unitLabel(unit: string | null | undefined): string {
  if (!unit) return ''
  const key = unit.toUpperCase()
  return i18n.t(`units.${key}`, { defaultValue: unit.toLowerCase() })
}
