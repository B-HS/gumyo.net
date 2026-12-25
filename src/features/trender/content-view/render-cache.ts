import 'server-only'
import { createHash } from 'node:crypto'

type RenderSource = { type: 'article' | 'report'; id: number; content: string }
type CacheEntry<Result> = { result: Result; byteLength: number; expiresAt: number }

const LIFETIME_MS = 10 * 60 * 1000
const MAX_TOTAL_BYTES = 2 * 1024 * 1024

const createCacheKey = ({ type, id, content }: RenderSource) => [type, id, createHash('sha256').update(content).digest('hex')].join(':')

/**
 * Keeps rendered bodies for ten minutes, because every request draws the page again and a long body holds the server.
 * The originals of the kept bodies add up to 2MiB at most, and the body that was read longest ago leaves first.
 */
export const createRenderCache = <Result>() => {
    const entries = new Map<string, CacheEntry<Result>>()
    let totalBytes = 0

    const remove = (key: string) => {
        totalBytes -= entries.get(key)?.byteLength ?? 0
        entries.delete(key)
    }

    return {
        read: (source: RenderSource, render: () => Result) => {
            const key = createCacheKey(source)
            const saved = entries.get(key)
            if (saved && saved.expiresAt > Date.now()) {
                entries.delete(key)
                entries.set(key, saved)
                return saved.result
            }

            remove(key)
            const result = render()
            const byteLength = Buffer.byteLength(source.content)
            if (byteLength > MAX_TOTAL_BYTES) return result

            entries.set(key, { result, byteLength, expiresAt: Date.now() + LIFETIME_MS })
            totalBytes += byteLength
            for (const oldestKey of entries.keys()) {
                if (totalBytes <= MAX_TOTAL_BYTES) break
                remove(oldestKey)
            }

            return result
        },
    }
}
