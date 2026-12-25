import 'server-only'
import type { Instrumentation } from 'next'

const readDigest = (error: unknown) => (typeof error === 'object' && error !== null && 'digest' in error ? error.digest : undefined)

export const logRequestError: Instrumentation.onRequestError = (error, { headers, method, path }, { routePath }) =>
    console.error(
        JSON.stringify({
            time: new Date().toISOString(),
            host: headers.host,
            method,
            path: path.split('?', 1)[0],
            route: routePath,
            digest: readDigest(error),
        }),
    )
