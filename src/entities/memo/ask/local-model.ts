import { z } from 'zod'
import { ApiError, isApiError, toNetworkError } from '@shared/api/api-error'
import { readEvents } from '@shared/api/event-stream'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

/** A model that runs on this computer and speaks the way of OpenAI. Neither the address nor the key ever leaves this browser. */
const localModelSchema = z.object({ address: z.string(), key: z.string(), modelId: z.string() })

export type LocalModel = z.infer<typeof localModelSchema>

type LocalMessage = { role: 'system' | 'user' | 'assistant'; content: string }

export const LOCAL_MODEL_KEY = 'memo-local-model'
/** Where Ollama listens. */
export const LOCAL_ADDRESS_EXAMPLE = 'http://localhost:11434'

/** Codes of the errors of a model on this computer. */
export const LOCAL_UNREACHABLE_CODE = 'LOCAL_MODEL_UNREACHABLE'
export const LOCAL_REFUSED_CODE = 'LOCAL_MODEL_REFUSED'

const LOCAL_HOSTS: readonly string[] = ['localhost', '127.0.0.1']
const API_PATH = '/v1'
const TIMEOUT_MS = 10_000
const END = '[DONE]'

const modelListSchema = z.object({ data: z.array(z.object({ id: z.string() })) })
const chunkSchema = z.object({ choices: z.array(z.object({ delta: z.object({ content: z.string().nullish() }) })) })

export const readLocalModel = (stored: string | null) => parseStoredJson(stored, localModelSchema)

/** Returns the address without what comes after the port, or `null` for one that a web page may not reach. */
export const toLocalAddress = (text: string) => {
    const address = text.trim()
    if (!URL.canParse(address)) return null
    const { protocol, hostname, origin } = new URL(address)
    return protocol === 'http:' && LOCAL_HOSTS.includes(hostname) ? origin : null
}

const send = async ({ address, key }: Pick<LocalModel, 'address' | 'key'>, path: string, init: RequestInit) => {
    const headers = new Headers({ 'Content-Type': 'application/json' })
    if (key !== '') headers.set('Authorization', `Bearer ${key}`)

    try {
        const response = await fetch(`${address}${API_PATH}${path}`, { ...init, headers })
        if (!response.ok) throw new ApiError(LOCAL_REFUSED_CODE, undefined, { status: response.status })
        return response
    } catch (error) {
        const failure = error instanceof ApiError ? error : toNetworkError(error)
        throw isApiError(failure) && failure.code === 'NETWORK' ? new ApiError(LOCAL_UNREACHABLE_CODE) : failure
    }
}

/** Lists the models of a server on this computer, which also shows that it can be reached. */
export const listLocalModels = async (server: Pick<LocalModel, 'address' | 'key'>) => {
    const response = await send(server, '/models', { signal: AbortSignal.timeout(TIMEOUT_MS) })
    const parsed = modelListSchema.safeParse(await response.json().catch(() => null))
    if (!parsed.success) throw new ApiError('INVALID_RESPONSE')
    return parsed.data.data.map(({ id }) => id)
}

/** Asks a model on this computer and passes the answer on piece by piece. Resolves to all of it. */
export const askLocalModel = async (
    model: LocalModel,
    messages: readonly LocalMessage[],
    { signal, onDelta }: { signal: AbortSignal; onDelta: (text: string) => void },
) => {
    const response = await send(model, '/chat/completions', {
        method: 'POST',
        body: JSON.stringify({ model: model.modelId, messages, stream: true }),
        signal,
    })
    if (response.body === null) throw new ApiError('INVALID_RESPONSE')

    let answer = ''
    for await (const { data } of readEvents(response.body, signal)) {
        if (data === END) return answer
        const text = parseStoredJson(data, chunkSchema)?.choices[0]?.delta.content ?? ''
        if (text === '') continue
        answer += text
        onDelta(text)
    }
    return answer
}
