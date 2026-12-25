import { type RenderInput, renderResultSchema } from '@entities/keyboard-studio/pcb/render.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import type { RenderArtifactName } from '@shared/keyboard-studio/constants/render-artifact'

const RENDER_ENDPOINT = '/api/kicad/render'
const ARTIFACT_ENDPOINT = '/api/kicad/artifact'

const renderResponseSchema = createApiDataSchema(renderResultSchema)

export const renderKicad = (input: RenderInput) => clientFetch(RENDER_ENDPOINT, renderResponseSchema, { method: 'POST', body: input })

export const createArtifactUrl = (id: string, name: RenderArtifactName) => `${ARTIFACT_ENDPOINT}/${id}/${name}`
