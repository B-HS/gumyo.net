import { KICAD_UNAVAILABLE_CODE, renderInputSchema, type RenderResult } from '@entities/keyboard-studio/pcb/render.schema'
import { ApiError } from '@shared/api/api-error'
import { BYTES_PER_MEGABYTE } from '@shared/constants/file-size'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { createRenderJob, resolveKicadCli } from '@shared/keyboard-studio/server/kicad'
import { readJsonBody } from '@shared/server/read-json-body'
import { createRouteErrorHandler, errorResponse, successResponse } from '@shared/server/route-handler'

const MAX_BODY_BYTES = 20 * BYTES_PER_MEGABYTE
const MAX_SOURCE_BYTES = 8 * BYTES_PER_MEGABYTE
const UNAVAILABLE_MESSAGE = 'KiCad is not available on this server.'
const UNAVAILABLE_LOG = '[kicad] kicad-cli was not found. Set KEYBOARD_KICAD_CLI to enable rendering.'

let hasLoggedUnavailable = false

const handleErrors = createRouteErrorHandler({
    messages: {
        MALFORMED_JSON: 'Request body must be valid JSON.',
        PAYLOAD_TOO_LARGE: 'Payload exceeds the 8MB limit.',
        INTERNAL_ERROR: 'The server could not finish the render.',
    },
})

const logUnavailableOnce = () => {
    if (hasLoggedUnavailable) return
    hasLoggedUnavailable = true
    console.warn(UNAVAILABLE_LOG)
}

export const POST = handleErrors(async (request: Request) => {
    const cli = await resolveKicadCli()
    if (cli === null) {
        logUnavailableOnce()
        return errorResponse(KICAD_UNAVAILABLE_CODE, UNAVAILABLE_MESSAGE, HTTP_STATUS.SERVICE_UNAVAILABLE)
    }

    const input = renderInputSchema.parse(await readJsonBody(request, MAX_BODY_BYTES))
    const sourceBytes = [input.pcb, input.sch, input.pro].reduce((total, source = '') => total + Buffer.byteLength(source), 0)
    if (sourceBytes > MAX_SOURCE_BYTES) throw new ApiError('PAYLOAD_TOO_LARGE')

    return successResponse<RenderResult>(await createRenderJob({ ...input, cli }))
})
