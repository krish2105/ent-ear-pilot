import { byId, explanations, sourceById, whyMissing } from '../registry'
import { hasModel, useEar } from '../state/store'

export function About({ textOnly }: { textOnly?: boolean }) {
  const { selected, visible, ghost, beforeIsolate, failed, classroom } = useEar()
  const { toggleVisible, toggleGhost, toggleIsolate, goTo, step } = useEar.getState()
  const s = selected ? byId[selected] : null
  if (!s) {
    return (
      <section className="about" data-area="about" aria-live="polite" aria-label="Explanation">
        <h2>One real ear</h2>
        <p>{textOnly ? 'Pick a structure from the list to read about it.'
          : 'Every shape here comes from one scanned specimen. Turn it, then pick a structure on the model or in the list.'}</p>
        <p className="fine">People differ. Do not take one specimen as the rule.</p>
      </section>
    )
  }
  const text = explanations[s.id]
  return (
    <section className="about" data-area="about" data-selected={s.id} aria-live="polite" aria-label="Explanation">
      <h2 className={s.label.length > 22 ? 'long' : ''}>{s.label}</h2>
      {text ? <>
        <p>{text.text}</p>
        {text.model_note && !classroom && <p className="note">{text.model_note}</p>}
        {failed[s.id] && <p className="note warn">The model file for this structure could not be loaded. The text still works.</p>}
        <p className="fine">
          Source: {text.source_ids.map((id, i) => <span key={id}>{i > 0 && ', '}<a href={sourceById[id]!.url} target="_blank" rel="noreferrer">{sourceById[id]!.title}</a></span>)}.{' '}
          <span className="warn">Draft, needs faculty review</span>
        </p>
      </> : <p>{whyMissing(s)}</p>}
      {hasModel(s.id) && !textOnly && !failed[s.id] && !classroom && (
        <div className="actions">
          <button onClick={() => goTo({ kind: 'focus', id: s.id })}>Focus</button>
          <button aria-pressed={!!beforeIsolate} onClick={() => toggleIsolate(s.id)}>Isolate</button>
          {s.id !== 'external_auditory_canal' &&
            <button aria-pressed={!!ghost[s.id]} onClick={() => toggleGhost(s.id)}>See through</button>}
          <button onClick={() => toggleVisible(s.id)}>{visible[s.id] ? 'Hide' : 'Show'}</button>
        </div>
      )}
      {classroom && (
        <div className="actions">
          <button onClick={() => step(-1)}>Previous</button>
          <button onClick={() => step(1)}>Next</button>
        </div>
      )}
    </section>
  )
}
