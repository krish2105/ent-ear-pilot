import { Link } from 'react-router'
import { available, explanations, missing, sourceById, sources, whyMissing } from '../registry'

const PLANNED = ['Hearing journey and guided tour', 'Spotter quiz', 'Outer ear, marked as a different person']

export default function Sources() {
  return (
    <main className="sources">
      <p><Link to="/">Back to the ear</Link></p>
      <h1>Sources and limits</h1>
      <p className="warn">Educational prototype awaiting faculty validation. No faculty member has reviewed it yet. It gives no diagnosis or treatment advice.</p>

      <h2>The specimen</h2>
      <p>All ear structures come from one specimen, OpenEar Delta. It was scanned with cone beam CT and then photographed slice by slice. Where the data has colour, it is that of a prepared specimen, not of living tissue.</p>
      <p>3D anatomy adapted from “OpenEar color example from Visible Ear Simulator anatomy Delta” by D. M. Sieber, S. A. W. Andersen, M. S. Sørensen and P. T. Mikkelsen, <a href="https://doi.org/10.5281/zenodo.4362584">doi.org/10.5281/zenodo.4362584</a>, and from “The OpenEar library of 3D models of the human temporal bone based on computed tomography and micro-slicing” by D. M. Sieber et al., Scientific Data 2019, <a href="https://doi.org/10.1038/sdata.2018.297">doi.org/10.1038/sdata.2018.297</a>. Both <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. We converted, centred and simplified the meshes, and cropped the bone.</p>

      <h2>Not confirmed yet</h2>
      <ul>
        <li>Whether this is a left or a right ear, and which way is up. Up on the screen only follows the malleus.</li>
        <li>What the model named scala vestibuli includes.</li>
        <li>Every text in the app. All of it is a draft.</li>
      </ul>

      <h2>Each structure</h2>
      <div className="wide"><table>
        <thead><tr><th>Structure</th><th>Model from</th><th>Text from</th><th>What to know</th><th>Review</th></tr></thead>
        <tbody>{available.map(s => (
          <tr key={s.id}><th scope="row">{s.label}</th><td>{s.source_file}</td>
            <td>{explanations[s.id]!.source_ids.map(id => sourceById[id]!.title).join('; ')}</td>
            <td>{explanations[s.id]!.model_note ?? ''}</td><td>Waiting</td></tr>
        ))}</tbody>
      </table></div>

      <h2>No model of their own</h2>
      <dl>{missing.map(s => <div key={s.id}><dt>{s.label}</dt><dd>{whyMissing(s)}</dd></div>)}</dl>

      <h2>All sources</h2>
      <ul>{sources.map(s => <li key={s.id}><a href={s.url}>{s.title}</a>. {s.licence}. Read so far: {s.read}.</li>)}</ul>

      <h2>Planned</h2>
      <ul>{PLANNED.map(p => <li key={p}>{p}</li>)}</ul>
    </main>
  )
}
