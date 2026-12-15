import { describe, it, expect, afterEach } from 'vitest'
import i18n from '../i18n'
import { unitLabel } from './units'

describe('unitLabel', () => {
  afterEach(async () => { await i18n.changeLanguage('hu') })

  it('gives the Hungarian piece label', async () => {
    await i18n.changeLanguage('hu')
    expect(unitLabel('PIECE')).toBe('db')
    expect(unitLabel('piece')).toBe('db')
    expect(unitLabel('G')).toBe('g')
    expect(unitLabel('ML')).toBe('ml')
  })

  it('gives the English piece label', async () => {
    await i18n.changeLanguage('en')
    expect(unitLabel('PIECE')).toBe('pc')
  })

  it('falls back to lower case for an unknown unit and to empty for none', () => {
    expect(unitLabel('KG')).toBe('kg')
    expect(unitLabel(null)).toBe('')
    expect(unitLabel(undefined)).toBe('')
  })
})
