import { z } from 'zod'
import { ApiError, toNetworkError } from '@shared/api/api-error'
import { sendBrowserRequest } from '@shared/api/client-fetch'
import { type ApiRequestInit, createRequestInit } from '@shared/api/create-request-init'
import { parseApiResponse } from '@shared/api/parse-api-response'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

export type StreamEvent = { event: string; data: string }

/** Code of the error for a stream that ends before the hub says that the answer is complete. */
export const STREAM_INTERRUPTED_CODE = 'AI_STREAM_INTERRUPTED'

const MEDIA_TYPE = 'text/event-stream'
const FRAME_SEPARATOR = /\r?\n\r?\n/
const LINE_SEPARATOR = /\r?\n/
const EVENT_FIELD = 'event:'
const DATA_FIELD = 'data:'
const DEFAULT_EVENT_NAME = 'message'

const errorSchema = z.object({ code: z.string(), message: z.string() })

const listFieldValues = (lines: readonly string[], field: string) =>
    lines.filter((line) => line.startsWith(field)).map((line) => line.slice(field.length).replace(/^ /, ''))

export const parseSseFrame = (frame: string): StreamEvent | null => {
    const lines = frame.split(LINE_SEPARATOR)
    const data = listFieldValues(lines, DATA_FIELD)
    if (data.length === 0) return null

    return { event: listFieldValues(lines, EVENT_FIELD).at(-1)?.trim() ?? DEFAULT_EVENT_NAME, data: data.join('\n') }
}

const readChunk = async (reader: ReadableStreamDefaultReader<Uint8Array>) => {
    try {
        return await reader.read()
    } catch (error) {
        throw toNetworkError(error)
    }
}

/** Reads the data of an event, and throws `ApiError('INVALID_RESPONSE')` when it is not as the schema says. */
export const parseEventData = <Schema extends z.ZodType>(data: string, schema: Schema) => {
    const payload = parseStoredJson(data, schema)
    if (payload === null) throw new ApiError('INVALID_RESPONSE')
    return payload
}

/** Gives the events of a body one by one. A cut connection is an error, and whatever ends the reading also closes the connection. */
export const readEvents = async function* (body: ReadableStream<Uint8Array>, signal: AbortSignal) {
    const reader = body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    try {
        while (true) {
            const { done, value } = await readChunk(reader)
            if (done) throw new ApiError(STREAM_INTERRUPTED_CODE, undefined, { status: HTTP_STATUS.NETWORK_FAILURE })

            buffer += decoder.decode(value, { stream: true })
            const frames = buffer.split(FRAME_SEPARATOR)
            buffer = frames.pop() ?? ''

            for (const event of frames.map(parseSseFrame)) {
                signal.throwIfAborted()
                if (event !== null) yield event
            }
        }
    } finally {
        reader.cancel().catch(() => undefined)
    }
}

/**
 * Sends a request to the hub and gives the events of the answer one by one. Leaving the loop closes the connection.
 * A failure before or during the answer is an `ApiError` with the hub code, a cut connection is an error too, and a cancelled request keeps its `AbortError`.
 */
export const streamHubEvents = async function* (url: string, init: ApiRequestInit & { signal: AbortSignal }) {
    const response = await sendBrowserRequest(url, createRequestInit({ ...init, headers: { Accept: MEDIA_TYPE } }))
    const isEventStream = response.headers.get('Content-Type')?.includes(MEDIA_TYPE)
    if (!response.ok || !isEventStream || response.body === null) {
        await parseApiResponse(response, z.never())
        return
    }

    for await (const event of readEvents(response.body, init.signal)) {
        if (event.event === 'error') {
            const { code, message } = parseEventData(event.data, errorSchema)
            throw new ApiError(code, message)
        }
        yield event
    }
}
