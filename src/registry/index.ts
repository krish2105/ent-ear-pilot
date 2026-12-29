// Loads and checks the data files. Bad data stops the app at start-up, not in class.
import { z } from 'zod'
import explanationsFile from '../../data/explanations.draft.json'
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
}).refine(s => (s.status === 'available') === !!(s.source_file && s.study_colour), {
  message: 'an available structure needs a file and a colour, and no other may have a file',
})
const explanation = z.object({
  text: z.string(),
  source_ids: z.array(z.string()).min(1),
  model_note: z.string().optional(),
  review_status: z.enum(['draft_needs_faculty_review', 'changes_requested', 'approved']),
})
const source = z.object({ id: z.string(), title: z.string(), url: z.url(), licence: z.string(), read: z.string() })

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
export type Manifest = z.infer<typeof manifestShape>

export const structures = z.array(structure).parse(structuresFile.structures)
export const explanations = z.record(z.string(), explanation).parse(explanationsFile.explanations)
export const sources = z.array(source).parse(sourcesFile.sources)
export const byId = Object.fromEntries(structures.map(s => [s.id, s])) as Record<string, Structure>
export const sourceById = Object.fromEntries(sources.map(s => [s.id, s]))
export const available = structures.filter(s => s.status === 'available')
export const missing = structures.filter(s => s.status !== 'available')

for (const s of available) {
  if (!explanations[s.id]) throw new Error(`No explanation for ${s.id}`)
  for (const id of explanations[s.id]!.source_ids) if (!sourceById[id]) throw new Error(`Unknown source ${id}`)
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
