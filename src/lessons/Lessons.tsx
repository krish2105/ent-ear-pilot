// The lesson list, the words of a step, and the panel beside the model.
import { useLayoutEffect, useRef } from 'react'
import { lessonById, lessons, photoById, sourceById, type Lesson, type Photo } from '../registry'
import { reducedMotion, stepOf, useEar } from '../state/store'
import { Drawing } from './Drawings'

const GROUPS: [Lesson['group'], string][] = [['disease', 'Diseases'], ['hearing', 'Hearing'], ['anatomy', 'Anatomy']]

/** Left column: all lessons, or the steps of the open one. */
export function LessonList({ textOnly }: { textOnly?: boolean }) {
  const { lesson, at } = useEar()
  const { openLesson, toStep, goTo } = useEar.getState()
  const open = lesson ? lessonById[lesson]! : null
  // The panels of the step are in place now, so the camera can aim between them.
  useLayoutEffect(() => { if (open) goTo({ kind: 'group', ids: open.steps[at]!.structures }) }, [open, at, goTo])
  if (!open) {
    return (
      <nav className="list lessons" data-area="list" aria-label="Lessons">
        <h1>Lessons</h1>
        <div className="scroll">
          {GROUPS.map(([group, name]) => (
            <section key={group}>
              <h2>{name}</h2>
              <ul>{lessons.filter(l => l.group === group).map(l => (
                <li className="row" key={l.id}><button className="pick" onClick={() => openLesson(l.id)}>{l.title}</button></li>
              ))}</ul>
            </section>
          ))}
        </div>
      </nav>
    )
  }
  return (
    <nav className="list lessons" data-area="list" aria-label="Steps of this lesson">
      <button className="back" onClick={() => openLesson(null)}>All lessons</button>
      <h1>{open.title}</h1>
      <div className="scroll" tabIndex={0} role="group" aria-label="Lesson details and steps">
        <p className="aim">{open.objective}</p>
        <ol>{open.steps.map((s, i) => (
          <li className={`row${i === at ? ' on' : ''}`} key={s.title}>
            <button className="pick" aria-current={i === at ? 'step' : undefined} onClick={() => toStep(i)}>{s.title}</button>
          </li>
        ))}</ol>
        <p className="fine">NMC {open.nmc_codes.join(', ')}<br />Further reading: {open.further_reading}</p>
        {textOnly && open.group === 'disease' && <p className="fine">The model shows a healthy ear.</p>}
      </div>
    </nav>
  )
}

/** Bottom left: the words of the step. */
export function StepText({ textOnly }: { textOnly?: boolean }) {
  const { lesson, at, moving } = useEar()
  const { toStep, setMoving } = useEar.getState()
  const open = lesson ? lessonById[lesson]! : null, step = stepOf({ lesson, at })
  if (!open || !step) {
    return (
      <section className="about" data-area="about" aria-live="polite" aria-label="Explanation">
        <h2 className="long">Learn step by step</h2>
        <p>Real photographs show the disease. The model shows where it happens in a healthy ear.</p>
        <p className="fine">For teaching only, not for treating a patient. <span className="warn">Drafts, need faculty review</span></p>
      </section>
    )
  }
  const still = reducedMotion(), plays = !!open.label && (!!step.motion ? !textOnly : !!step.drawing)
  const management = step.title === 'Principles of management'
  return (
    <section className="about step" data-area="about" data-step={`${open.id}-${at + 1}`} aria-live="polite" aria-label="Explanation">
      <h2 className="long">{step.title}</h2>
      <p>{step.text}</p>
      {management && <p className="note">General principles for students. No doses, and no advice for a patient.</p>}
      <p className="fine">
        Source: {step.source_ids.map((id, i) => <span key={id}>{i > 0 && '; '}<a href={sourceById[id]!.url} target="_blank" rel="noreferrer">{sourceById[id]!.title}</a></span>)}.{' '}
        <span className="warn">Draft, needs faculty review</span>
      </p>
      <div className="actions">
        <button disabled={at === 0} onClick={() => toStep(at - 1)}>Previous</button>
        <button disabled={at === open.steps.length - 1} onClick={() => toStep(at + 1)}>Next</button>
        {plays && <button aria-pressed={moving} onClick={() => setMoving(!moving)}>
          {still ? (moving ? 'Show at rest' : 'Show moved') : moving ? 'Pause' : 'Play'}</button>}
      </div>
    </section>
  )
}

/** In a quiz, `secret` keeps back every word that would give the answer away. The author and the licence stay. */
export function Picture({ photo, secret }: { photo: Photo; secret?: boolean }) {
  const large = useRef<HTMLDialogElement>(null)
  const src = `${import.meta.env.BASE_URL}photos/${photo.file}`, title = secret ? 'Photograph' : photo.title
  const caption = secret ? '' : photo.caption, alt = secret ? 'Photograph for this question' : `Photograph: ${title}. ${caption}`
  const credit = <span className="fine">Photo: {secret ? photo.author : <a href={photo.page} target="_blank" rel="noreferrer">{photo.author}</a>},{' '}
    <a href={photo.licence_url} target="_blank" rel="noreferrer">{photo.licence}</a>, {photo.changes}</span>
  return (
    <figure className={photo.shape}>
      <button className="photo" aria-label={`Enlarge: ${title}`} onClick={() => large.current?.showModal()}><img src={src} alt={alt} /></button>
      <figcaption>{!secret && <><strong>{title}</strong> {caption}<br /></>}{credit}</figcaption>
      <dialog ref={large} aria-label={title} onClick={e => { if (e.target === large.current) large.current.close() }}>
        <div className={photo.shape}>
          <img src={src} alt={alt} />
          <p>{!secret && <><strong>{title}</strong> {caption}<br /></>}{credit}</p>
          <button onClick={() => large.current?.close()}>Close</button>
        </div>
      </dialog>
    </figure>
  )
}

/** Right of the model: photographs of real patients, or a labelled drawing. */
export function Aside() {
  const step = useEar(stepOf)
  if (!step?.photos && !step?.drawing) return null
  return (
    <aside className={`aside${step.photos?.length === 2 ? ' two' : ''}`} data-area="aside" aria-label={step.photos ? 'Photographs' : 'Drawing'}>
      {step.photos?.map(id => <Picture key={id} photo={photoById[id]!} />)}
      {step.drawing && <Drawing key={step.drawing} name={step.drawing} />}
    </aside>
  )
}
