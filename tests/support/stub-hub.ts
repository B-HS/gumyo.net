import { spyOn } from 'bun:test'

export type HubCall = { method: string; path: string; body: unknown; headers: Headers; init: RequestInit }

const PAGE_ORIGIN = 'http://page.test'

const readBody = (body: RequestInit['body']): unknown => (typeof body === 'string' ? JSON.parse(body) : undefined)

/** Answers every `fetch` of the test, also those of paths on the page itself, and records what was sent. Call `mock.restore()` after each test. */
export const stubHub = (respond: (call: HubCall) => Response | Promise<Response>) => {
    const calls: HubCall[] = []
    const answer = async (input: RequestInfo | URL, init: RequestInit = {}) => {
        const { pathname, search } = new URL(input instanceof Request ? input.url : input, PAGE_ORIGIN)
        const call = {
            method: init.method ?? 'GET',
            path: `${pathname}${search}`,
            body: readBody(init.body),
            headers: new Headers(init.headers),
            init,
        }
        calls.push(call)
        return respond(call)
    }
    spyOn(globalThis, 'fetch').mockImplementation(Object.assign(answer, { preconnect: () => undefined }))

    return calls
}

export const createDataResponse = (data: unknown) => Response.json({ success: true, data })

export const createErrorResponse = (status: number, code: string, message: string) =>
    Response.json({ success: false, error: { code, message } }, { status })
