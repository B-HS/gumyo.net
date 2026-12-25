import 'server-only'
import { unstable_cache } from 'next/cache'

type CachedQueryOptions<Args extends readonly unknown[]> = { revalidate: number; tags?: (...args: Args) => string[] }

const CACHE_KEY_PREFIX = 'iidx-rank'

/**
 * Wraps a database read in the Next data cache. Every argument becomes a part of the key, so pass the user id and the revision even when `load` ignores them.
 * The result is stored as JSON. Do not return a `Date` or a `Map`, do not read the session inside `load`, and do not call another cached query there.
 * @param name - unique name of the query in this site
 * @param load - reads the value when the cache has none
 * @param options - `revalidate` in seconds, and `tags` that receives the same arguments
 */
export const createCachedQuery =
    <Args extends readonly (string | number)[], Data>(
        name: string,
        load: (...args: Args) => Promise<Data>,
        { revalidate, tags }: CachedQueryOptions<Args>,
    ) =>
    (...args: Args) =>
        unstable_cache(() => load(...args), [CACHE_KEY_PREFIX, name, ...args.map(String)], { revalidate, tags: tags?.(...args) })()
