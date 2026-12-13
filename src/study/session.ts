import { facts } from '../data/facts.ts'
import type { Provenance, StudyFact } from '../data/types.ts'

export type StudyMode = 'cards' | 'quiz' | 'point' | 'blank'

const ROLE_LABEL = {
  official: 'OFFICIAL',
  'co-official': 'CO-OFFICIAL',
  major: 'MAJOR',
} as const

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    const current = copy[index]
    copy[index] = copy[swap]
    copy[swap] = current
  }
  return copy
}

export function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ').replaceAll('co official', 'co-official')
}

export function answerMatches(fact: StudyFact, value: string): boolean {
  const got = normalizeAnswer(value)
  return fact.answers.some((answer) => normalizeAnswer(answer) === got)
}

export function drawSession(bank: StudyFact[], mode: StudyMode): StudyFact[] {
  if (mode === 'point') return shuffle(bank.filter((fact) => fact.mapPrompt)).slice(0, 8)
  const groups = {
    role: shuffle(bank.filter((fact) => fact.ask === 'role')),
    name: shuffle(bank.filter((fact) => fact.ask === 'name')),
    power: shuffle(bank.filter((fact) => fact.ask === 'power')),
    period: shuffle(bank.filter((fact) => fact.ask === 'period')),
  }
  const order = ['role', 'name', 'power', 'period', 'role', 'name', 'power', 'period'] as const
  const picked: StudyFact[] = []
  for (const ask of order) {
    const next = groups[ask].shift()
    if (next) picked.push(next)
  }
  return shuffle(picked)
}

export function choiceLabel(fact: StudyFact, answer: string): string {
  if (fact.ask === 'role' && answer in ROLE_LABEL) return ROLE_LABEL[answer as keyof typeof ROLE_LABEL]
  return answer
}

export function revealText(fact: StudyFact): string {
  if (fact.ask === 'role') return choiceLabel(fact, fact.answers[0] ?? '')
  if (fact.answers.length === 1) return fact.answers[0] ?? ''
  return fact.answers.join(', ')
}

export function quizChoices(fact: StudyFact, bank: StudyFact[]): string[] {
  if (fact.ask === 'role') return shuffle(['official', 'co-official', 'major'])
  const accepted = new Set(fact.answers.map((answer) => normalizeAnswer(answer)))
  const seen = new Set<string>()
  const pool: string[] = []
  for (const other of bank) {
    if (other.ask !== fact.ask) continue
    for (const answer of other.answers) {
      const key = normalizeAnswer(answer)
      if (accepted.has(key) || seen.has(key)) continue
      seen.add(key)
      pool.push(answer)
    }
  }
  return shuffle([fact.answers[0] ?? '', ...shuffle(pool).slice(0, 3)])
}

function sameChip(left: Provenance, right: Provenance): boolean {
  return left.basis === right.basis && left.year === right.year && left.source === right.source
}

export function chipsFor(fact: StudyFact, matched: string | null): Provenance[] {
  const country = facts[fact.countryId]
  if (!country) return []
  const found: Provenance[] = []
  function push(provenance: Provenance | null | undefined) {
    if (!provenance || found.some((chip) => sameChip(chip, provenance))) return
    found.push(provenance)
  }
  if (fact.source === 'language') {
    push(country.languages.find((language) => language.id === fact.languageId)?.provenance)
    return found
  }
  const names = matched ? [matched] : fact.answers
  for (const name of names) {
    const key = normalizeAnswer(name)
    if (fact.source === 'people') {
      push(country.peoples.find((person) => normalizeAnswer(person.name) === key)?.provenance)
    }
    if (fact.source === 'official') {
      push(country.languages.find((language) => normalizeAnswer(language.name) === key)?.provenance)
    }
  }
  return found
}
