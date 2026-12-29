import { SHELL_CACHE_NAME } from '@shared/memo/constants/offline'

/** Deletes the page that the service worker keeps, because it names the user. */
export const forgetShell = async () => {
    if (!('caches' in window)) return
    await caches.delete(SHELL_CACHE_NAME)
}
