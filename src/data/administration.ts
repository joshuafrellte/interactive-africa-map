import type { ExpressionSpecification } from 'maplibre-gl'
import type { ColonialPeriod, Language } from './types.ts'
import officialLanguages from './official-languages.json' with { type: 'json' }
import palette from './powers.json' with { type: 'json' }

export const YEAR_MIN = 1880
export const YEAR_MAX = 1994
export const YEAR_START = 1914

export function periodCovers(period: ColonialPeriod, year: number): boolean {
  if (period.startYear === null || year < period.startYear) return false
  if (period.endYear !== null && year > period.endYear) return false
  return true
}

export function administrationIndex(periods: ColonialPeriod[], year: number): number {
  const names = new Set<string>()
  for (const period of periods) {
    if (!periodCovers(period, year) || period.power === null) continue
    names.add(period.power)
  }
  if (names.size === 0) return 0
  if (names.size > 1) return 1
  const index = palette.powers.findIndex((power) => power.name === [...names][0])
  return index < 0 ? 1 : index + 2
}

export type LegendEntry = { label: string; color: string }

export function legendFor(indexes: Iterable<number>): LegendEntry[] {
  const used = new Set(indexes)
  const entries: LegendEntry[] = []
  palette.powers.forEach((power, index) => {
    if (used.has(index + 2)) entries.push({ label: power.name, color: power.color })
  })
  if (used.has(1)) entries.push({ label: palette.many.label, color: palette.many.color })
  if (used.has(0)) entries.push({ label: palette.none.label, color: palette.none.color })
  return entries
}

const PAPER = '#fff1e8'

export function officialLanguageIndex(languages: Pick<Language, 'role' | 'name'>[]): number {
  const official = languages.filter((language) => language.role === 'official')
  if (official.length !== 1) return 0
  const index = officialLanguages.findIndex((item) => item.name === official[0].name)
  return index < 0 ? 0 : index + 1
}

export function languageLegend(indexes: Iterable<number>): LegendEntry[] {
  const used = new Set(indexes)
  const entries: LegendEntry[] = []
  officialLanguages.forEach((language, index) => {
    if (used.has(index + 1)) entries.push({ label: language.name, color: language.color })
  })
  if (used.has(0)) entries.push({ label: 'No single official language', color: PAPER })
  return entries
}

export function languageFillColor(): ExpressionSpecification {
  const pairs: Array<number | string> = [0, PAPER]
  officialLanguages.forEach((language, index) => {
    pairs.push(index + 1, language.color)
  })
  const expression = [
    'case',
    ['boolean', ['feature-state', 'flash'], false],
    '#ffec27',
    ['match', ['coalesce', ['feature-state', 'power'], 0], ...pairs, PAPER],
  ] as unknown as ExpressionSpecification
  return expression
}

export function colonialFillColor(): ExpressionSpecification {
  const pairs: Array<number | string> = [0, palette.none.color, 1, palette.many.color]
  palette.powers.forEach((power, index) => {
    pairs.push(index + 2, power.color)
  })
  const expression = [
    'case',
    ['boolean', ['feature-state', 'flash'], false],
    '#ffec27',
    ['match', ['coalesce', ['feature-state', 'power'], 0], ...pairs, palette.none.color],
  ] as unknown as ExpressionSpecification
  return expression
}
