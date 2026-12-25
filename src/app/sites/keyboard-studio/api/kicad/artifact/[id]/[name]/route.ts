import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { RENDER_ARTIFACT_CONTENT_TYPE, RENDER_ARTIFACT_NAMES } from '@shared/keyboard-studio/constants/render-artifact'
import { getArtifactPath } from '@shared/keyboard-studio/server/kicad'

type ArtifactRouteContext = { params: Promise<{ id: string; name: string }> }

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' }
const SVG_HEADERS = { 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" }

const paramsSchema = z.object({ id: z.uuidv4(), name: z.enum(RENDER_ARTIFACT_NAMES) })

const createNotFound = () => new Response('Artifact not found', { status: HTTP_STATUS.NOT_FOUND, headers: NO_STORE_HEADERS })

export const GET = async (_request: Request, { params }: ArtifactRouteContext) => {
    const parsed = paramsSchema.safeParse(await params)
    if (!parsed.success) return createNotFound()

    const { id, name } = parsed.data
    const data = await readFile(getArtifactPath(id, name)).catch(() => null)
    if (data === null) return createNotFound()

    return new Response(new Uint8Array(data), {
        headers: {
            ...NO_STORE_HEADERS,
            ...(name.endsWith('.svg') ? SVG_HEADERS : {}),
            'Content-Type': RENDER_ARTIFACT_CONTENT_TYPE[name],
        },
    })
}
