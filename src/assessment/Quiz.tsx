import { useEffect, useLayoutEffect, useRef } from 'react'
import { Picture } from '../lessons/Lessons'
import { byId, explanations, lessonById, photoById, questions, sourceById } from '../registry'
import { useEar } from '../state/store'
import { FIND_SCENE, isSpotter, MODES, promptOf, score, useQuiz, type Ask, type Mode } from './rounds'

const questionOf = (mode: Mode, ask: Ask) => isSpotter(mode) ? null : questions.find(q => q.id === ask.key)!
const textOf = (ask: Ask, id: string | undefined, mode: Mode) =>
  isSpotter(mode) ? byId[id ?? '']?.label ?? '' : ask.options.find(o => o.id === id)?.text ?? ''

/** Puts the question on the stage. No name of a structure is shown before the answer. */
function present() {
  const ear = useEar.getState(), { round, at, done } = useQuiz.getState(), ask = round?.asks[at]
  if (!round || done || !ask || !isSpotter(round.mode)) return ear.present({ tags: {} })
  const given = round.answers[at], answered = given !== undefined
  const names = Object.fromEntries([ask.right, given ?? ask.right].map(id => [id, byId[id]!.label]))
  if (round.mode === 'name') {
    ear.present({ clear: [ask.right], selected: ask.right, tags: answered ? { [ask.right]: names[ask.right]! } : { [ask.right]: '?' } })
  } else if (answered) {
    ear.present({ clear: [...new Set([ask.right, given])], selected: ask.right, tags: names })       // both parts, so the mistake can be seen
  } else {
    ear.present({ also: FIND_SCENE, tags: Object.fromEntries(ask.options.map(o => [o.id, o.text])), answerWith: useQuiz.getState().answer })
  }
}

function Menu({ textOnly }: { textOnly?: boolean }) {
  const { results, begin, clear } = useQuiz()
  const group = (name: string, modes: [Mode, string][]) => (
    <section>
      <h2>{name}</h2>
      <ul>{modes.map(([mode, about]) => (
        <li className="row" key={mode}><button className="pick" onClick={() => begin(mode)}><strong>{MODES[mode]}</strong><br /><span className="fine">{about}</span></button></li>
      ))}</ul>
    </section>
  )
  return <>
    <h1>Quiz</h1>
    <div className="scroll">
      {textOnly ? <p className="fine">The spotters need 3D, which this browser cannot show.</p>
        : group('Spotters on the real scan', [['name', 'One part is marked. Choose its name.'], ['find', 'Read a name. Pick the part on the model.']])}
      {group('Questions', [['disease', 'With photographs of real patients.'], ['basics', 'Middle ear, inner ear and the path of sound.']])}
      <p className="fine">Three parts are left out of the spotters, because faculty must confirm their names first.</p>
      {results.length > 0 && <section>
        <h2>Your last rounds, kept only in this browser</h2>
        <ul className="results">{results.slice(0, 5).map(r => (
          <li key={r.when}>{MODES[r.mode]}: {r.right} of {r.of} <span className="fine">{new Date(r.when).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span></li>
        ))}</ul>
        <div className="actions"><button onClick={clear}>Clear results</button></div>
      </section>}
    </div>
  </>
}

function Sources({ ids }: { ids: string[] }) {
  return <>Source: {ids.map((id, i) => <span key={id}>{i > 0 && '; '}<a href={sourceById[id]!.url} target="_blank" rel="noreferrer">{sourceById[id]!.title}</a></span>)}. </>
}

function Question() {
  const { round, at, answer, next, leave } = useQuiz()
  const { mode, asks, answers } = round!, ask = asks[at]!, given = answers[at], answered = given !== undefined
  const heading = useRef<HTMLHeadingElement>(null), forward = useRef<HTMLButtonElement>(null)
  const missing = useEar(s => isSpotter(mode) && !!s.failed[ask.key]), failed = useEar(s => s.failed)
  useEffect(() => { if (missing && !answered) useQuiz.getState().drop() }, [missing, answered])
  useEffect(() => { (answered ? forward : heading).current?.focus({ preventScroll: innerWidth >= 760 }) }, [at, answered])
  const question = questionOf(mode, ask), right = given === ask.right
  const why = question?.explanation ?? explanations[ask.right]!.text
  return <>
    <p className="fine">{MODES[mode]}, question {at + 1} of {asks.length}</p>
    <div className="scroll">
      <h1 ref={heading} tabIndex={-1} className="ask">{promptOf(mode, ask)}</h1>
      {mode === 'find' && !answered && <p className="fine">Turn the model and pick the part<span className="wide-only">, or its letter</span>.</p>}
      {!(mode === 'find' && answered) && (
        <ul className={`options${mode === 'find' ? ' letters' : ''}`}>{ask.options.filter(o => mode !== 'find' || !failed[o.id]).map(o => {
          const mark = !answered ? '' : o.id === ask.right ? 'Right answer' : o.id === given ? 'Your answer' : ''
          return <li key={o.id}><button data-option={o.id} disabled={answered} className={mark === 'Right answer' ? 'good' : mark ? 'bad' : ''} onClick={() => answer(o.id)}>
            {o.text}{mark && <span className="mark">{mark}</span>}</button></li>
        })}</ul>
      )}
      <div role="status">{answered && <>
        <p className="verdict">{right ? 'Right.' : mode === 'find' ? `Not quite. You picked: ${textOf(ask, given, mode)}.` : 'Not quite.'}</p>
        <p className="why">{why}</p>
        <p className="fine"><Sources ids={question?.source_ids ?? explanations[ask.right]!.source_ids} />{question && <>NMC {question.nmc_codes.join(', ')}. </>}<span className="warn">Draft, needs faculty review</span></p>
      </>}</div>
    </div>
    <div className="actions">
      {answered && <button ref={forward} className="main" onClick={next}>{at + 1 < asks.length ? 'Next' : 'See the result'}</button>}
      <button onClick={leave}>Stop this round</button>
    </div>
  </>
}

function Outcome() {
  const { round, begin, leave } = useQuiz()
  const { mode, asks, answers } = round!, heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  const wrong = asks.map((ask, i) => ({ ask, given: answers[i] })).filter(x => x.given !== x.ask.right)
  const lookAt = (id: string) => { const ear = useEar.getState(); ear.setQuiz(false); ear.select(id); ear.goTo({ kind: 'focus', id }) }
  return <>
    <p className="fine">{MODES[mode]}</p>
    <div className="scroll" tabIndex={0} role="group" aria-label="Result">
      <h1 ref={heading} tabIndex={-1} className="score">{asks.length ? `${score(round!)} of ${asks.length} right` : 'Nothing to ask'}</h1>
      {!asks.length && <p>The model files could not be loaded, so no question could be shown.</p>}
      {asks.length > 0 && !wrong.length && <p>No mistakes in this round.</p>}
      {wrong.length > 0 && <>
        <h2>Look at these again</h2>
        <ul className="again">{wrong.map(({ ask, given }) => {
          const question = questionOf(mode, ask), lesson = question?.lesson
          return <li key={ask.key}>
            {question && <p>{question.question}</p>}
            <p><strong>{textOf(ask, ask.right, mode)}</strong> <span className="fine">You said: {textOf(ask, given, mode)}</span></p>
            {isSpotter(mode) && <button onClick={() => lookAt(ask.key)}>Look at it<span className="unseen">: {byId[ask.key]!.label}</span></button>}
            {lesson && <button onClick={() => { const ear = useEar.getState(); ear.openLesson(lesson.id); ear.toStep(lesson.step - 1) }}>Open the lesson<span className="unseen">: {lessonById[lesson.id]!.title}</span></button>}
          </li>
        })}</ul>
      </>}
    </div>
    <div className="actions">
      <button className="main" onClick={() => begin(mode)}>Another round</button>
      <button onClick={leave}>All quizzes</button>
    </div>
  </>
}

export function Quiz({ textOnly }: { textOnly?: boolean }) {
  const { round, at, done } = useQuiz()
  const given = round?.answers.length
  useLayoutEffect(() => {
    present()
    useEar.setState({ again: present })
  }, [round?.asks, at, done, given])
  const question = round && !done ? questionOf(round.mode, round.asks[at]!) : null
  return <>
    <section className="list quiz" data-area="list" aria-label="Quiz">
      {!round ? <Menu textOnly={textOnly} /> : done ? <Outcome /> : <Question key={round.asks[at]!.key} />}
      <p className="fine practice">Practice only. This does not certify a skill.</p>
    </section>
    {question?.photo && (
      <aside className="aside" data-area="aside" aria-label="Photograph">
        <Picture key={question.id} photo={photoById[question.photo]!} secret={given === at} />
      </aside>
    )}
  </>
}
