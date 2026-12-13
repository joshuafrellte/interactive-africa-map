import { facts } from './facts.ts'

export type GlottologCitation = {
  code: string
  name: string
  url: string
}

export function glottologUrl(code: string): string {
  return `https://glottolog.org/resource/languoid/id/${code}`
}

export function glottologCitations(): GlottologCitation[] {
  const byCode = new Map<string, string>()
  for (const country of Object.values(facts)) {
    for (const language of country.languages) {
      if (!language.glottocode || byCode.has(language.glottocode)) continue
      byCode.set(language.glottocode, language.name)
    }
  }
  return [...byCode.entries()]
    .map(([code, name]) => ({ code, name, url: glottologUrl(code) }))
    .sort((left, right) => left.name.localeCompare(right.name) || left.code.localeCompare(right.code))
}
