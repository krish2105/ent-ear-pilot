import { Link } from 'react-router'
import { available, explanations, lessons, missing, photos, questions, sourceById, sources, whyMissing } from '../registry'

const PLANNED = ['Outer ear, marked as a different person']

export default function Sources() {
  return (
    <main className="sources">
      <p><Link to="/">Back to the ear</Link></p>
      <h1>Sources and limits</h1>
      <p className="warn">Educational prototype awaiting faculty validation. No faculty member has reviewed it yet. It gives no diagnosis and no treatment advice for a patient.</p>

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

      <h2>Lessons</h2>
      <p>The disease lessons use a healthy ear to show the place. The disease itself is shown only in photographs of real patients and in our own drawings, which are not to scale. Management steps give general principles for students.</p>
      <div className="wide"><table>
        <thead><tr><th>Lesson</th><th>NMC codes</th><th>Text from</th><th>Further reading</th><th>Review</th></tr></thead>
        <tbody>{lessons.map(l => (
          <tr key={l.id}><th scope="row">{l.title}</th><td>{l.nmc_codes.join(', ')}</td>
            <td>{[...new Set(l.steps.flatMap(s => s.source_ids))].map(id => sourceById[id]!.title).join('; ')}</td>
            <td>{l.further_reading}</td><td>Waiting</td></tr>
        ))}</tbody>
      </table></div>

      <h2>Quiz</h2>
      <p>{questions.length} questions of our own, each with four options, one right answer, an explanation and a source. All are drafts and wait for faculty review. The spotters use only parts with a model and a name that is not in doubt. Results stay in this browser. Practice only: a score does not certify a skill.</p>

      <h2>Photographs</h2>
      <p>From Wikimedia Commons, and one from an open access article. We cropped and resized them and changed nothing else. The SA licences also apply to our cropped copies.</p>
      <ul>{photos.map(p => <li key={p.id}>{p.title}: <a href={p.page}>{p.author}</a>, <a href={p.licence_url}>{p.licence}</a>.</li>)}</ul>

      <h2>Fonts and software</h2>
      <p>The fonts are Archivo and Literata, SIL Open Font License 1.1. <a href="./licences/software.txt">All licences of the fonts and the open source software</a> come with the app.</p>

      <h2>No model of their own</h2>
      <dl>{missing.map(s => <div key={s.id}><dt>{s.label}</dt><dd>{whyMissing(s)}</dd></div>)}</dl>

      <h2>All sources</h2>
      <ul>{sources.map(s => <li key={s.id}><a href={s.url}>{s.title}</a>. {s.licence}. Read so far: {s.read}.</li>)}</ul>

      <h2>Planned</h2>
      <ul>{PLANNED.map(p => <li key={p}>{p}</li>)}</ul>
    </main>
  )
}
