import { removeStoredValue } from '@shared/hooks/use-stored-value'
import { PWA_CACHE_PREFIX } from '@shared/mail/constants/pwa'

export const RECENT_SEARCHES_STORAGE_KEY = 'mail-recent-searches'

const clearPwaCaches = async () => {
    if (typeof caches === 'undefined') return
    try {
        const cacheNames = await caches.keys()
        await Promise.all(cacheNames.filter((name) => name.startsWith(PWA_CACHE_PREFIX)).map((name) => caches.delete(name)))
    } catch {
        return
    }
}

export const clearSessionData = async () => {
    removeStoredValue(RECENT_SEARCHES_STORAGE_KEY)
    await clearPwaCaches()
}
