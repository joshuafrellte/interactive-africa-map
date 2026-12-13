import { useEffect, useRef, useState, type MutableRefObject } from 'react'
import { motion, useAnimation, useReducedMotion } from 'motion/react'
import { Card, CardContent, CardHeader, CardTitle } from '@pixelore/react'
import { facts, studyFacts } from '../data/facts.ts'
import type { StudyFact } from '../data/types.ts'
import { ProvenanceChip } from '../panel/facts.tsx'
import { playConfirm, playWrong } from '../sound/blips.ts'
import {
  answerMatches,
  chipsFor,
  choiceLabel,
  drawSession,
  quizChoices,
  revealText,
  type StudyMode,
} from './session.ts'

const MODES: { id: StudyMode; label: string }[] = [
  { id: 'cards', label: 'Cards' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'point', label: 'Point' },
  { id: 'blank', label: 'Blank' },
]

function steps(count: number) {
  return (progress: number) => (progress >= 1 ? 1 : Math.floor(progress * count) / count)
}

type Mark = 'correct' | 'wrong' | null

export function StudyPanel({ pointRef }: { pointRef: MutableRefObject<(id: string) => boolean> }) {
  const reduced = useReducedMotion()
  const invert = useAnimation()
  const [mode, setMode] = useState<StudyMode>('cards')
  const [round, setRound] = useState(() => drawSession(studyFacts, 'cards'))
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<'ask' | 'shown' | 'graded'>('ask')
  const [mark, setMark] = useState<Mark>(null)
  const [correct, setCorrect] = useState(0)
  const [draft, setDraft] = useState('')
  const [choices, setChoices] = useState<string[]>([])
  const [picked, setPicked] = useState<string | null>(null)
  const [hop, setHop] = useState(0)
  const showing = useRef(false)
  const fact = round[index]
  const finished = index >= round.length

  function start(nextMode: StudyMode) {
    const next = drawSession(studyFacts, nextMode)
    setMode(nextMode)
    setRound(next)
    setIndex(0)
    setPhase('ask')
    setMark(null)
    setCorrect(0)
    setDraft('')
    setPicked(null)
    setChoices(next[0] ? quizChoices(next[0], studyFacts) : [])
    showing.current = false
    invert.set({ scaleY: 1 })
  }

  function grade(right: boolean, answer: string | null) {
    setPhase('graded')
    setMark(right ? 'correct' : 'wrong')
    setPicked(answer)
    setHop((value) => value + 1)
    if (right) {
      setCorrect((value) => value + 1)
      playConfirm()
    } else {
      playWrong()
    }
  }

  async function showCard() {
    if (showing.current || phase !== 'ask') return
    showing.current = true
    if (!reduced) {
      await invert.start({ scaleY: 0, transition: { duration: 0.08, ease: steps(2) } })
    }
    setPhase('shown')
    if (!reduced) {
      await invert.start({ scaleY: 1, transition: { duration: 0.08, ease: steps(2) } })
    }
  }

  function next() {
    const following = index + 1
    const upcoming = round[following]
    setIndex(following)
    setPhase('ask')
    setMark(null)
    setDraft('')
    setPicked(null)
    setChoices(upcoming ? quizChoices(upcoming, studyFacts) : [])
    showing.current = false
    invert.set({ scaleY: 1 })
  }

  useEffect(() => {
    pointRef.current = (id: string) => {
      if (mode !== 'point' || phase !== 'ask' || !fact) return false
      grade(id === fact.countryId, null)
      return true
    }
    return () => {
      pointRef.current = () => false
    }
  }, [fact, mode, phase, pointRef])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLButtonElement
      ) {
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (finished || !fact) {
        if (event.key === 'Enter') {
          event.preventDefault()
          start(mode)
        }
        return
      }
      if (mode === 'quiz' && phase === 'ask' && /^[1-4]$/.test(event.key)) {
        const choice = choices[Number(event.key) - 1]
        if (!choice) return
        event.preventDefault()
        grade(answerMatches(fact, choice), choice)
        return
      }
      if (mode === 'cards' && phase === 'shown' && (event.key === 'k' || event.key === 'K')) {
        event.preventDefault()
        grade(true, null)
        return
      }
      if (mode === 'cards' && phase === 'shown' && (event.key === 'm' || event.key === 'M')) {
        event.preventDefault()
        grade(false, null)
        return
      }
      if (event.key !== 'Enter') return
      event.preventDefault()
      if (mode === 'cards' && phase === 'ask') void showCard()
      else if (phase === 'graded') next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const prompt = fact ? (mode === 'point' ? fact.mapPrompt : fact.prompt) : ''
  const revealed = phase === 'shown' || phase === 'graded'
  const matched = mark === 'correct' ? matchedAnswer(fact, mode, picked, draft) : null
  const chips = fact && revealed ? chipsFor(fact, mode === 'point' || phase === 'shown' ? null : matched) : []

  return (
    <aside className="panel" aria-label="Study">
      <Card>
        <CardHeader>
          <CardTitle className="panel-title">Study</CardTitle>
        </CardHeader>
        <CardContent className="panel-copy">
          <div className="mode-row" role="group" aria-label="Study mode">
            {MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                className="press-button mode-button"
                aria-pressed={mode === item.id}
                onClick={() => start(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="study-count">{correct} correct</p>
          <p className="study-keys">1–4 answers a quiz. Enter shows a card or goes on. K knew it. M missed it.</p>
          {finished || !fact ? (
            <div className="study-card">
              <p>{round.length === 0 ? 'No questions for this mode.' : 'Session done.'}</p>
              <button type="button" className="press-button mode-button" onClick={() => start(mode)}>
                New session
              </button>
            </div>
          ) : (
            <motion.div
              className={mark ? `study-card ${mark}` : 'study-card'}
              animate={invert}
              initial={{ scaleY: 1 }}
              style={{ transformOrigin: 'top center' }}
            >
              <motion.div
                key={hop}
                animate={
                  reduced || !mark
                    ? { x: 0, y: 0 }
                    : mark === 'correct'
                      ? { y: [0, -8, 0] }
                      : { x: [0, -8, 8, -8, 0] }
                }
                transition={{ duration: 0.16, ease: steps(4) }}
              >
                <p>{prompt}</p>
                {mode === 'point' && phase === 'ask' ? (
                  <p>Click the country on the map, or choose it from the list.</p>
                ) : null}
                {mode === 'quiz' && phase === 'ask' ? (
                  <div className="study-choices">
                    {choices.map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        className="press-button mode-button"
                        data-sound="answer"
                        onClick={() => grade(answerMatches(fact, choice), choice)}
                      >
                        {choiceLabel(fact, choice)}
                      </button>
                    ))}
                  </div>
                ) : null}
                {mode === 'blank' && phase === 'ask' ? (
                  <form
                    className="study-blank"
                    onSubmit={(event) => {
                      event.preventDefault()
                      grade(answerMatches(fact, draft), draft)
                    }}
                  >
                    <input
                      className="study-input"
                      value={draft}
                      aria-label="Answer"
                      onChange={(event) => setDraft(event.target.value)}
                    />
                    <button type="submit" className="press-button mode-button" data-sound="answer">
                      Check
                    </button>
                  </form>
                ) : null}
                {mode === 'cards' && phase === 'ask' ? (
                  <button type="button" className="press-button mode-button" onClick={() => void showCard()}>
                    Show answer
                  </button>
                ) : null}
                {revealed ? (
                  <div aria-live="polite">
                    <p>{mode === 'point' ? facts[fact.countryId]?.name : revealText(fact)}</p>
                    {chips.map((chip) => (
                      <ProvenanceChip key={`${chip.basis}-${chip.year}-${chip.source}`} provenance={chip} />
                    ))}
                  </div>
                ) : null}
                {mode === 'cards' && phase === 'shown' ? (
                  <div className="study-actions">
                    <button
                      type="button"
                      className="press-button mode-button"
                      data-sound="answer"
                      onClick={() => grade(true, null)}
                    >
                      Knew it
                    </button>
                    <button
                      type="button"
                      className="press-button mode-button"
                      data-sound="answer"
                      onClick={() => grade(false, null)}
                    >
                      Missed it
                    </button>
                  </div>
                ) : null}
                {phase === 'graded' ? (
                  <button type="button" className="press-button mode-button" onClick={next}>
                    Next
                  </button>
                ) : null}
              </motion.div>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </aside>
  )
}

function matchedAnswer(
  fact: StudyFact | undefined,
  mode: StudyMode,
  picked: string | null,
  draft: string,
): string | null {
  if (!fact || mode === 'point') return null
  if (mode === 'quiz') return picked
  if (mode === 'blank') return draft
  return null
}
