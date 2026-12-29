import { lazy, Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Quiz } from '../assessment/Quiz'
import { isSpotter, useQuiz } from '../assessment/rounds'
import { Aside, LessonList, StepText } from '../lessons/Lessons'
import { lessonById, loadManifest, type Manifest } from '../registry'
import { hasModel, useEar } from '../state/store'
import { About } from './About'
import { Tools } from './Tools'
import { Tree } from './Tree'

const Stage = lazy(() => import('../engine/Stage'))
const Labels = lazy(() => import('./Labels').then(m => ({ default: m.Labels })))

function canDraw(): boolean {
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

function useKeys(on: boolean) {
  useEffect(() => {
    if (!on) return
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || (event.target as HTMLElement).matches('input, textarea, select')) return
      if (document.querySelector('dialog[open]')) return        // an enlarged photograph has the keyboard
      const s = useEar.getState(), id = s.selected
      if (event.key === 'Escape') {
        if (s.quiz) {                              // a round is left only with its own button, not by a slip of the hand
          if (s.panel) useEar.setState({ panel: null })
          else if (s.measuring) s.setMeasuring(false)
          else if (!useQuiz.getState().round) s.setQuiz(false)
        } else if (s.classroom) s.setClassroom(false)
        else if (s.panel) useEar.setState({ panel: null })
        else if (s.measuring) s.setMeasuring(false)
        else if (s.selected) s.select(null)
        else if (s.lesson) s.openLesson(null)
        else if (s.learning) s.setLearning(false)
      } else if (s.classroom && event.key === 'PageDown') s.step(1)
      else if (s.classroom && event.key === 'PageUp') s.step(-1)
      else if (s.lesson && event.key === 'PageDown') s.toStep(s.at + 1)
      else if (s.lesson && event.key === 'PageUp') s.toStep(s.at - 1)
      else if (event.key === 'r') s.reset()
      else if (s.quiz) return
      else if (!hasModel(id)) return
      else if (event.key === 'f') s.goTo({ kind: 'focus', id })
      else if (s.learning) return                 // a lesson decides what is on the stage
      else if (event.key === 'h') s.toggleVisible(id)
      else if (event.key === 'i') s.toggleIsolate(id)
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [on])
}

function Status({ drawing, manifest }: { drawing: boolean; manifest: Manifest | null }) {
  const { theme, exploded, classroom, setClassroom, learning, setLearning, lesson, quiz, setQuiz } = useEar()
  const open = lesson ? lessonById[lesson]! : null
  return (
    <header className="status" data-area="status">
      <div className="links">
        <button onClick={() => useEar.setState({ theme: theme === 'dark' ? 'light' : 'dark' })}>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
        <button aria-pressed={learning} onClick={() => setLearning(!learning)}>{learning ? 'Leave lessons' : 'Lessons'}</button>
        <button aria-pressed={quiz} onClick={() => { useQuiz.getState().leave(); setQuiz(!quiz) }}>{quiz ? 'Leave quiz' : 'Quiz'}</button>
        {drawing && <button aria-pressed={classroom} onClick={() => setClassroom(!classroom)}>{classroom ? 'Leave classroom' : 'Classroom'}</button>}
        <Link to="/sources">Sources</Link>
      </div>
      <p>Educational prototype awaiting faculty validation</p>
      {manifest?.orientation_verified !== true && <p>Left or right side not yet confirmed</p>}
      {drawing && open?.group === 'disease' && <p className="displaced">Healthy ear model. The disease is not shown on it.</p>}
      {open?.label && <p className="displaced">{open.label}</p>}
      {exploded && <p className="displaced" role="status">Displaced educational view</p>}
    </header>
  )
}

export function Explorer() {
  const [drawable] = useState(canDraw)
  const [manifest, setManifest] = useState<Manifest | null>(null)
  const [trouble, setTrouble] = useState(false)
  const classroom = useEar(s => s.classroom), learning = useEar(s => s.learning), quiz = useEar(s => s.quiz)
  const asking = useQuiz(s => !!s.round && !s.done && isSpotter(s.round.mode))
  const { visible, loaded, failed } = useEar()
  const drawing = drawable && !trouble
  useEffect(() => { if (drawable) loadManifest().then(setManifest, () => setTrouble(true)) }, [drawable])
  useKeys(drawing)
  const wanted = Object.keys(visible).filter(id => visible[id]), here = wanted.filter(id => loaded[id] || failed[id]).length

  return (
    <main className={`explorer${classroom ? ' classroom' : ''}${learning ? ' learning' : ''}${quiz ? ' quizzing' : ''}${drawing ? '' : ' text-only'}`}>
      {quiz ? <Quiz textOnly={!drawing} /> : learning ? <LessonList textOnly={!drawing} /> : !classroom && <Tree textOnly={!drawing} />}
      {drawing ? <>
        <div className="stage" data-stage tabIndex={0} role="application" aria-roledescription="3D model"
          aria-label="3D model of the ear. Arrow keys turn it, plus and minus zoom. The list and the text hold the same information.">
          {manifest && <Suspense fallback={null}><Stage manifest={manifest} /></Suspense>}
        </div>
        <Suspense fallback={null}><Labels /></Suspense>
        {here < wanted.length && <p className="loading" role="status">Loading the model, {here} of {wanted.length}</p>}
      </> : (
        <p className="no-stage" role="status">{trouble
          ? 'The model files could not be found on this machine. The list and the text still work.'
          : 'This browser cannot show 3D. The list and the text still work.'}</p>
      )}
      {drawing && !classroom && (!quiz || asking) && <Tools />}
      {quiz ? null : learning ? <StepText textOnly={!drawing} /> : <About textOnly={!drawing} />}
      {learning && <Aside />}
      <Status drawing={drawing} manifest={manifest} />
    </main>
  )
}
