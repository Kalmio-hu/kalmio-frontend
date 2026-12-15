import { describe, it, expect } from 'vitest'
import { getIngredientName, pickerIngredients } from './i18nIngredient'

const ing = (id: string, name: string, hu: string | null, aliases: string[] = []) => ({
  id,
  name,
  aliases,
  translations: {
    en: { name, aliases: [] },
    hu: hu ? { name: hu, aliases: [] } : null,
  },
})

// The rows of the founder's screenshot: canonical English names with Hungarian translations.
const CATALOGUE = [
  ing('1', 'Almonds', 'Mandula'),
  ing('2', 'Almond Flour', 'Mandulaliszt'),
  ing('3', 'Cocoa Powder', 'Kakaópor'),
  ing('4', 'Hemp Seeds', 'Kendermag'),
  ing('5', 'Fresh Basil', 'Friss bazsalikom', ['bazsalikom']),
  ing('6', 'Kefir', 'Kefir'),
  ing('7', 'Quinoa', null),
]

describe('getIngredientName', () => {
  it('gives the Hungarian name to a Hungarian reader and the English one to an English reader', () => {
    expect(getIngredientName(CATALOGUE[0], 'hu')).toBe('Mandula')
    expect(getIngredientName(CATALOGUE[0], 'en')).toBe('Almonds')
  })

  it('falls back to the other language, then the canonical name', () => {
    expect(getIngredientName(CATALOGUE[6], 'hu')).toBe('Quinoa')
    expect(getIngredientName({ name: 'Raw', translations: null }, 'hu')).toBe('Raw')
  })
})

describe('pickerIngredients', () => {
  const names = (rows: typeof CATALOGUE, lang: 'hu' | 'en') => rows.map(r => getIngredientName(r, lang))

  it('lists Hungarian names in Hungarian alphabetical order', () => {
    expect(names(pickerIngredients(CATALOGUE, '', 'hu'), 'hu')).toEqual([
      'Friss bazsalikom', 'Kakaópor', 'Kefir', 'Kendermag', 'Mandula', 'Mandulaliszt', 'Quinoa',
    ])
  })

  it('finds an ingredient by its Hungarian name, its English name or an alias', () => {
    expect(names(pickerIngredients(CATALOGUE, 'mandula', 'hu'), 'hu')).toEqual(['Mandula', 'Mandulaliszt'])
    expect(names(pickerIngredients(CATALOGUE, 'almond', 'hu'), 'hu')).toEqual(['Mandula', 'Mandulaliszt'])
    expect(names(pickerIngredients(CATALOGUE, ' Bazsalikom ', 'hu'), 'hu')).toEqual(['Friss bazsalikom'])
  })

  it('leaves out excluded ingredients', () => {
    expect(pickerIngredients(CATALOGUE, 'mandula', 'hu', ['1']).map(r => r.id)).toEqual(['2'])
  })

  it('does not reorder the list it was given', () => {
    const before = CATALOGUE.map(r => r.id)
    pickerIngredients(CATALOGUE, '', 'hu')
    expect(CATALOGUE.map(r => r.id)).toEqual(before)
  })
})
