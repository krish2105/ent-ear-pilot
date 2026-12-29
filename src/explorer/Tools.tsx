import { useEar, type Axis, type Look } from '../state/store'

const LOOKS: [Look, string][] = [['specimen', 'Specimen'], ['study', 'Study']]

function CutPanel() {
  const { clip, bounds, setClip } = useEar()
  return (
    <div className="panel" role="group" aria-label="Cut">
      {(['x', 'y', 'z'] as Axis[]).map((axis, i) => {
        const min = bounds.min[i]!, max = bounds.max[i]!, c = clip[axis]
        return (
          <div className="cut" key={axis}>
            <label><input type="checkbox" checked={c.on} onChange={e => setClip(axis, { on: e.target.checked, at: (min + max) / 2 })} /> {axis.toUpperCase()}</label>
            <input type="range" aria-label={`Position of cut ${axis.toUpperCase()}`} min={min} max={max} step="0.1" disabled={!c.on}
              value={Math.min(max, Math.max(min, c.at))} onChange={e => setClip(axis, { at: Number(e.target.value) })} />
            <button disabled={!c.on} aria-pressed={c.flip} aria-label={`Other side of cut ${axis.toUpperCase()}`} onClick={() => setClip(axis, { flip: !c.flip })}>Flip</button>
          </div>
        )
      })}
      <p className="fine">X, Y and Z are scan directions. They get anatomical names once faculty confirms the orientation.</p>
    </div>
  )
}

function ViewsPanel() {
  const goTo = useEar(s => s.goTo)
  return (
    <div className="panel" role="group" aria-label="Views">
      <div className="views">
        {[0, 1, 2, 3, 4, 5].map(view => <button key={view} onClick={() => goTo({ kind: 'view', view })}>View {view + 1}</button>)}
      </div>
      <p className="fine">Numbered, because the orientation is not confirmed yet.</p>
    </div>
  )
}

export function Tools() {
  const s = useEar()
  const cutting = Object.values(s.clip).some(c => c.on)
  const open = (panel: 'cut' | 'views') => useEar.setState({ panel: s.panel === panel ? null : panel })
  return (
    <div className="tools" data-area="tools">
      {s.panel === 'cut' && <CutPanel />}
      {s.panel === 'views' && <ViewsPanel />}
      {s.measuring && <div className="panel"><p>{s.points.length === 0 ? 'Pick the first point on the model.' : s.points.length === 1 ? 'Pick the second point.' : 'Pick again to start a new line.'}</p>
        <p className="fine">Straight line between two surface points on this specimen. The scan has 0.125 mm voxels.</p></div>}
      <p className="credit">OpenEar Delta, CC BY 4.0. {s.look === 'specimen' ? 'Colour from a prepared specimen, illustrative lighting' : 'Teaching colours'}</p>
      <div className="bar" role="toolbar" aria-label="Tools">
        {LOOKS.map(([look, name]) => (
          <button key={look} aria-pressed={s.look === look} onClick={() => useEar.setState({ look })}>{name}</button>
        ))}
        <button aria-expanded={s.panel === 'views'} onClick={() => open('views')}>Views</button>
        <button aria-expanded={s.panel === 'cut'} className={cutting ? 'busy' : ''} onClick={() => open('cut')}>Cut</button>
        <button aria-pressed={s.measuring} onClick={() => s.setMeasuring(!s.measuring)}>Measure</button>
        <button aria-pressed={s.exploded} onClick={() => { s.setExploded(!s.exploded); s.goTo({ kind: 'start' }) }}>Spread apart</button>
        {!s.quiz && <button aria-pressed={s.labels} onClick={() => useEar.setState({ labels: !s.labels })}>Labels</button>}
        <button onClick={s.reset}>Reset</button>
      </div>
    </div>
  )
}
