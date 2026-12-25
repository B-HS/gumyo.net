export type ApiRequestInit = {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
    body?: unknown
    headers?: HeadersInit
    signal?: AbortSignal
}

const JSON_MEDIA_TYPE = 'application/json'

export const createRequestInit = ({ method = 'GET', body, headers: extraHeaders, signal }: ApiRequestInit = {}) => {
    const headers = new Headers(extraHeaders)
    if (!headers.has('Accept')) headers.set('Accept', JSON_MEDIA_TYPE)

    const init = { method, headers, ...(signal === undefined ? {} : { signal }) }
    if (body === undefined) return init
    if (body instanceof FormData) return { ...init, body }

    if (!headers.has('Content-Type')) headers.set('Content-Type', JSON_MEDIA_TYPE)
    return { ...init, body: JSON.stringify(body) }
}
