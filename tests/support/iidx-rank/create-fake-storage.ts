type FakeObject = { body: ArrayBuffer; contentType: string; cacheControl: string | null }

const NOT_FOUND = 404
const UNAVAILABLE = 500

/** Starts a local server that answers like the file storage. Pass `env` to `setFixedEnv` and call `close` in `afterAll`. */
export const createFakeStorage = () => {
    const objects = new Map<string, FakeObject>()
    const state = { isDown: false }
    const server = Bun.serve({
        port: 0,
        fetch: async (request) => {
            if (state.isDown) return new Response(null, { status: UNAVAILABLE })

            const key = new URL(request.url).pathname.replace('/bucket/', '')
            if (request.method === 'PUT') {
                objects.set(key, {
                    body: await request.arrayBuffer(),
                    contentType: request.headers.get('content-type') ?? '',
                    cacheControl: request.headers.get('cache-control'),
                })
                return new Response()
            }
            if (request.method === 'DELETE') return new Response(null, { status: objects.delete(key) ? 204 : NOT_FOUND })

            const stored = objects.get(key)
            return stored === undefined ? new Response('missing', { status: NOT_FOUND }) : new Response(stored.body)
        },
    })

    return {
        objects,
        state,
        env: { IIDX_R2_URL: `http://127.0.0.1:${server.port}/bucket`, IIDX_R2_ACCESS_KEY: 'key-id', IIDX_R2_SECRET_KEY: 'secret' },
        close: () => server.stop(true),
    }
}
