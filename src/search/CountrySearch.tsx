import { useMemo, useState } from 'react'
import { facts } from '../data/facts.ts'
import type { SelectedCountry } from '../countries.ts'

type CountrySearchProps = {
  onPick: (country: SelectedCountry) => void
}

export function CountrySearch({ onPick }: CountrySearchProps) {
  const countries = useMemo(
    () =>
      Object.values(facts)
        .map((fact) => ({ id: fact.id, name: fact.name, disputed: fact.disputed }))
        .sort((left, right) => left.name.localeCompare(right.name)),
    [],
  )
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const needle = query.trim().toLowerCase()
  const matches = needle ? countries.filter((country) => country.name.toLowerCase().includes(needle)) : countries
  const current = matches[Math.min(active, Math.max(matches.length - 1, 0))]

  function pick(country: SelectedCountry) {
    onPick(country)
    setQuery('')
    setOpen(false)
    setActive(0)
  }

  return (
    <div className="search">
      <input
        className="study-input search-input"
        role="combobox"
        aria-label="Find a country"
        aria-expanded={open}
        aria-controls="country-list"
        aria-activedescendant={open && current ? `country-${current.id}` : undefined}
        placeholder="Find a country"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value)
          setActive(0)
          setOpen(true)
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setOpen(true)
            setActive((index) => Math.min(index + 1, matches.length - 1))
          } else if (event.key === 'ArrowUp') {
            event.preventDefault()
            setActive((index) => Math.max(index - 1, 0))
          } else if (event.key === 'Enter' && current) {
            event.preventDefault()
            pick(current)
          } else if (event.key === 'Escape') {
            setOpen(false)
          }
        }}
        onBlur={() => setOpen(false)}
      />
      {open ? (
        <ul className="search-list" id="country-list" role="listbox">
          {matches.length === 0 ? <li>No country matches.</li> : null}
          {matches.map((country, index) => (
            <li key={country.id}>
              <button
                type="button"
                id={`country-${country.id}`}
                role="option"
                data-sound="select"
                aria-selected={index === active}
                className={index === active ? 'search-option active' : 'search-option'}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(country)}
              >
                {country.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
