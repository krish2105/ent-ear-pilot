import { useEffect, useRef, useState } from 'react'
import { available, missing, type Structure } from '../registry'
import { useEar } from '../state/store'

const REGIONS: [string, string][] = [
  ['external_ear', 'Outer ear'], ['middle_ear', 'Middle ear'], ['inner_ear', 'Inner ear'],
  ['nerves', 'Nerves'], ['vessels', 'Vessels'], ['surroundings', 'Around the ear'],
]

function Row({ s, plain }: { s: Structure; plain?: boolean }) {
  const { selected, visible, failed, loaded, select, toggleVisible } = useEar()
  const on = selected === s.id, shown = !!visible[s.id], broken = failed[s.id]
  const row = useRef<HTMLLIElement>(null)
  useEffect(() => { if (on && innerWidth >= 760) row.current?.scrollIntoView({ block: 'nearest' }) }, [on])
  return (
    <li ref={row} className={`row${on ? ' on' : ''}${shown || plain ? '' : ' off'}`}>
      <button className="pick" data-pick={s.id} aria-current={on || undefined} onClick={() => { select(s.id); if (innerWidth < 760) scrollTo({ top: 0 }) }}>{s.label}</button>
      {plain ? null : broken ? <small className="warn">File missing</small> : (
        <button className="see" data-see={s.id} aria-pressed={shown} aria-label={`${shown ? 'Hide' : 'Show'} ${s.label}`}
          onClick={() => toggleVisible(s.id)}>{shown ? loaded[s.id] ? 'Hide' : 'Loading' : 'Show'}</button>
      )}
    </li>
  )
}

export function Tree({ textOnly }: { textOnly?: boolean }) {
  const [query, setQuery] = useState('')
  const find = query.trim().toLowerCase()
  const match = (s: Structure) => s.label.toLowerCase().includes(find)
  const none = missing.filter(match)
  const first = [...available, ...missing].find(match)
  return (
    <nav className="list" data-area="list" aria-label="Structures">
      <h1>Ear explorer</h1>
      <form role="search" onSubmit={e => { e.preventDefault(); if (find && first) useEar.getState().select(first.id) }}>
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a structure"
          aria-label="Find a structure" />
      </form>
      <div className="scroll">
        {REGIONS.map(([key, name]) => {
          const items = available.filter(s => s.region === key && match(s))
          return items.length > 0 && (
            <section key={key}><h2>{name}</h2><ul>{items.map(s => <Row key={s.id} s={s} plain={textOnly} />)}</ul></section>
          )
        })}
        {none.length > 0 && (
          <details open={find !== '' || undefined}>
            <summary>No model of their own ({none.length})</summary>
            <ul>{none.map(s => <Row key={s.id} s={s} plain />)}</ul>
          </details>
        )}
        {!first && <p className="empty">No structure has “{query}” in its name.</p>}
      </div>
    </nav>
  )
}
