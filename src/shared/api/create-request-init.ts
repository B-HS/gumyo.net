export type ApiRequestInit = {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
    body?: unknown
    headers?: HeadersInit
    signal?: AbortSignal
    /** Lets the browser finish the request after the page is gone. The body may then have 64 KB at most. */
    keepalive?: boolean
}

const JSON_MEDIA_TYPE = 'application/json'

export const createRequestInit = ({ method = 'GET', body, headers: extraHeaders, signal, keepalive }: ApiRequestInit = {}) => {
    const headers = new Headers(extraHeaders)
    if (!headers.has('Accept')) headers.set('Accept', JSON_MEDIA_TYPE)

    const init = { method, headers, ...(signal === undefined ? {} : { signal }), ...(keepalive === undefined ? {} : { keepalive }) }
    if (body === undefined) return init
    if (body instanceof FormData) return { ...init, body }

    if (!headers.has('Content-Type')) headers.set('Content-Type', JSON_MEDIA_TYPE)
    return { ...init, body: JSON.stringify(body) }
}
