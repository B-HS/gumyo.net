import 'server-only'
import { ApiError, isApiError } from '@shared/api/api-error'

const readBytes = async (body: ReadableStream<Uint8Array>, maxBytes: number) => {
    const reader = body.getReader()
    const chunks: Uint8Array[] = []
    let size = 0

    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
        size += chunk.value.byteLength
        if (size > maxBytes) {
            await reader.cancel().catch(() => undefined)
            throw new ApiError('PAYLOAD_TOO_LARGE')
        }
        chunks.push(chunk.value)
    }

    return Buffer.concat(chunks)
}

export const readJsonBody = async (request: Request, maxBytes: number) => {
    if (Number(request.headers.get('content-length')) > maxBytes) throw new ApiError('PAYLOAD_TOO_LARGE')
    if (request.body === null) throw new ApiError('MALFORMED_JSON')

    try {
        const bytes = await readBytes(request.body, maxBytes)
        const payload: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
        return payload
    } catch (error) {
        throw isApiError(error) ? error : new ApiError('MALFORMED_JSON')
    }
}
