import 'server-only'
import { unstable_cache } from 'next/cache'

const FALLBACK_LIFETIME_SECONDS = 30

const readNothing = unstable_cache(async () => null, ['page-lifetime', String(FALLBACK_LIFETIME_SECONDS)], { revalidate: FALLBACK_LIFETIME_SECONDS })

/**
 * Keeps a page that was drawn with stand-in data for 30 seconds only. Next saves a page for the shortest `revalidate` among the reads that drew it.
 * Call it where a failed read is replaced by a default, so that the default does not stay after the hub returns.
 */
export const limitPageLifetime = async () => {
    await readNothing()
}
