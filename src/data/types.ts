export type Basis = 'census' | 'estimate' | 'language-proxy'

export type Provenance = {
  basis: Basis
  year: number | null
  source: string
}

export type LanguageRole = 'official' | 'co-official' | 'major'

export type Origin =
  | 'indigenous'
  | 'lingua-franca'
  | 'colonial-official'
  | 'creole'
  | 'diaspora'

export type Language = {
  id: string
  name: string
  role: LanguageRole
  share: number | null
  provenance: Provenance | null
  origin: Origin
  periodId: string | null
  history: string
  glottocode: string | null
}

export type People = {
  id: string
  name: string
  share: number | null
  provenance: Provenance | null
  languageIds: string[]
  unpublished: boolean
}

export type ColonialPeriod = {
  id: string
  power: string | null
  colonialName: string | null
  startYear: number | null
  endYear: number | null
  capital: string | null
  cities: string[]
  history: string
}

export type Country = {
  id: string
  name: string
  disputed: boolean
  comparison: string
  peoplesNote: string
  languages: Language[]
  peoples: People[]
  periods: ColonialPeriod[]
}

export type StudyAsk = 'role' | 'name' | 'power' | 'period'

export type StudySource = 'language' | 'official' | 'people' | 'period'

export type StudyFact = {
  id: string
  ask: StudyAsk
  source: StudySource
  countryId: string
  prompt: string
  mapPrompt: string | null
  answers: string[]
  languageId: string | null
  periodId: string | null
  year: number | null
}
