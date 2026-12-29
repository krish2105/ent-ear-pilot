// Loads and checks the data files. Bad data stops the app at start-up, not in class.
import { z } from 'zod'
import explanationsFile from '../../data/explanations.draft.json'
import lessonsFile from '../../data/lessons.draft.json'
import questionsFile from '../../data/questions.draft.json'
import photosFile from '../../data/photos.json'
import sourcesFile from '../../data/sources.json'
import structuresFile from '../../data/structures.json'

const structure = z.object({
  id: z.string(),
  label: z.string(),
  region: z.string(),
  status: z.enum(['available', 'inside_other_mesh', 'separate_specimen', 'unavailable']),
  inside: z.string().optional(),
  source_file: z.string().nullable(),
  source_set: z.string().optional(),
  source_id: z.string().nullable(),
  study_colour: z.string().nullable(),
  review: z.string(),
  no_spotter: z.literal(true).optional(),            // its name is not confirmed, so no quiz may ask for it
}).refine(s => (s.status === 'available') === !!(s.source_file && s.study_colour), {
  message: 'an available structure needs a file and a colour, and no other may have a file',
})
const review = z.enum(['draft_needs_faculty_review', 'changes_requested', 'approved'])
const explanation = z.object({
  text: z.string(),
  source_ids: z.array(z.string()).min(1),
  model_note: z.string().optional(),
  review_status: review,
})
const source = z.object({ id: z.string(), title: z.string(), url: z.url(), licence: z.string(), read: z.string() })

const photo = z.object({
  id: z.string(), file: z.string(), title: z.string(), caption: z.string(), shape: z.enum(['round', 'plain']),
  author: z.string().min(1), licence: z.string().regex(/^CC BY/), licence_url: z.url(), page: z.url(), changes: z.string(),
})
const DRAWINGS = ['externa', 'aom', 'ome', 'csom', 'chole', 'oto', 'wax', 'fungal', 'hydrops', 'canal', 'cochlea', 'cochlea_pitch', 'haircell'] as const
const lessonStep = z.object({
  title: z.string(),
  structures: z.array(z.string()).min(1),
  see_through: z.array(z.string()).optional(),       // of the structures above, drawn see-through
  photos: z.array(z.string()).max(2).optional(),
  drawing: z.enum(DRAWINGS).optional(),
  motion: z.literal(true).optional(),
  source_ids: z.array(z.string()).min(1),
  text: z.string(),
}).refine(s => !(s.photos && s.drawing), { message: 'a step shows photographs or a drawing, not both' })
const lesson = z.object({
  id: z.string(),
  group: z.enum(['disease', 'hearing', 'anatomy']),
  title: z.string(),
  objective: z.string().min(1),
  nmc_codes: z.array(z.string()).min(1),
  further_reading: z.string(),
  review_status: review,
  label: z.string().optional(),
  steps: z.array(lessonStep).min(1),
}).refine(l => l.label || !l.steps.some(s => s.motion), { message: 'a lesson with motion needs its label' })

const question = z.object({
  id: z.string(),
  topic: z.enum(['disease', 'basics']),
  nmc_codes: z.array(z.string()).min(1),
  source_ids: z.array(z.string()).min(1),
  review_status: review,
  lesson: z.object({ id: z.string(), step: z.number() }).optional(),   // where the answer is taught
  photo: z.string().optional(),
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  answer: z.int().min(0).max(3),
  explanation: z.string().min(1),
}).refine(q => new Set(q.options.map(o => o.trim().toLowerCase())).size === 4, { message: 'two options of a question are the same' })

const lod = z.object({ file: z.string(), triangles: z.number(), bytes: z.number() })
const manifestShape = z.object({
  scene_unit: z.literal('millimetre'),
  orientation_verified: z.boolean(),
  laterality: z.string(),
  structures: z.record(z.string(), z.object({
    source_file: z.string(), source_triangles: z.number(),
    lods: z.object({ high: lod, medium: lod, low: lod }),
  })),
})

export type Structure = z.infer<typeof structure>
export type Lesson = z.infer<typeof lesson>
export type Step = Lesson['steps'][number]
export type Photo = z.infer<typeof photo>
export type Drawing = typeof DRAWINGS[number]
export type Manifest = z.infer<typeof manifestShape>

export const structures = z.array(structure).parse(structuresFile.structures)
export const explanations = z.record(z.string(), explanation).parse(explanationsFile.explanations)
export const sources = z.array(source).parse(sourcesFile.sources)
export const lessons = z.array(lesson).parse(lessonsFile.lessons)
export const photos = z.array(photo).parse(photosFile.photos)
export const questions = z.array(question).parse(questionsFile.questions)
export const byId = Object.fromEntries(structures.map(s => [s.id, s])) as Record<string, Structure>
export const sourceById = Object.fromEntries(sources.map(s => [s.id, s]))
export const photoById = Object.fromEntries(photos.map(p => [p.id, p]))
export const lessonById = Object.fromEntries(lessons.map(l => [l.id, l]))
export const available = structures.filter(s => s.status === 'available')
/** Structures a quiz may ask for: there is a model, and its name is not in doubt. */
export const spottable = available.filter(s => !s.no_spotter)
export const missing = structures.filter(s => s.status !== 'available')

for (const s of available) {
  if (!explanations[s.id]) throw new Error(`No explanation for ${s.id}`)
  for (const id of explanations[s.id]!.source_ids) if (!sourceById[id]) throw new Error(`Unknown source ${id}`)
}

for (const l of lessons) for (const s of l.steps) {
  const at = `lesson ${l.id}, "${s.title}"`
  for (const id of s.structures) if (byId[id]?.status !== 'available') throw new Error(`${at}: no model for ${id}`)
  for (const id of s.see_through ?? []) if (!s.structures.includes(id)) throw new Error(`${at}: ${id} is not in the step`)
  for (const id of s.source_ids) if (!sourceById[id]) throw new Error(`${at}: unknown source ${id}`)
  for (const id of s.photos ?? []) if (!photoById[id]) throw new Error(`${at}: unknown photograph ${id}`)
}

for (const q of questions) {
  for (const id of q.source_ids) if (!sourceById[id]) throw new Error(`question ${q.id}: unknown source ${id}`)
  if (q.photo && !photoById[q.photo]) throw new Error(`question ${q.id}: unknown photograph ${q.photo}`)
  if (q.lesson && !lessonById[q.lesson.id]?.steps[q.lesson.step - 1]) throw new Error(`question ${q.id}: no such lesson step`)
}

/** Large structures that would cover the small ones. Shown only on request. */
export const HIDDEN_AT_START = ['temporal_bone', 'external_auditory_canal', 'dura', 'carotid_artery', 'cochlear_nerve']

/** Why a structure has no model of its own, in words for the user. */
export function whyMissing(s: Structure): string {
  if (s.status === 'inside_other_mesh') {
    return `It seems to be part of the model "${byId[s.inside!]!.label}". The data does not separate the two, and faculty must confirm it.`
  }
  if (s.status === 'separate_specimen') {
    return 'Not in the app yet. The model we could use comes from a different person than the rest of this ear.'
  }
  return 'There is no scan of this structure in the OpenEar data. We do not draw anatomy by hand.'
}

export async function loadManifest(): Promise<Manifest> {
  const reply = await fetch(`${import.meta.env.BASE_URL}models/manifest.json`)
  if (!reply.ok) throw new Error(`manifest.json: ${reply.status}`)
  return manifestShape.parse(await reply.json())
}
