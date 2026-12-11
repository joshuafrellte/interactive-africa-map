import type { ExpressionSpecification } from 'maplibre-gl'
import type { ColonialPeriod } from './types.ts'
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
