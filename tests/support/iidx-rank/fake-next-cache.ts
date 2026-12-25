import { mock } from 'bun:test'

type CacheOptions = { revalidate: number; tags?: string[] }
type CacheEntry = { value: string; tags: string[] }

/** Creates an in-memory `next/cache` that stores JSON by key and expires by tag. Pass `module` to `mock.module('next/cache', ...)`. */
export const createFakeNextCache = () => {
    const entries = new Map<string, CacheEntry>()
    const revalidateTag = mock((tag: string, profile: { expire: number }) => {
        if (profile.expire !== 0) return
        Array.from(entries)
            .filter(([, { tags }]) => tags.includes(tag))
            .forEach(([key]) => entries.delete(key))
    })
    const unstable_cache = (load: () => Promise<unknown>, keyParts: string[], options: CacheOptions) => async () => {
        const key = JSON.stringify(keyParts)
        const value = entries.get(key)?.value ?? JSON.stringify(await load())
        entries.set(key, { value, tags: options.tags ?? [] })
        const cached: unknown = JSON.parse(value)
        return cached
    }

    return { entries, revalidateTag, module: { revalidateTag, unstable_cache } }
}
