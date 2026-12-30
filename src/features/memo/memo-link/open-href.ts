import { APP_PATH } from '@shared/memo/constants/site'

const isWithinApp = (pathname: string) => pathname === APP_PATH || pathname.startsWith(`${APP_PATH}/`)

/** Changes the screen without a request to the server, since everything that it shows is on this device. Returns `false` for an address outside the app. */
export const openHref = (href: string, method: 'pushState' | 'replaceState' = 'pushState') => {
    const url = new URL(href, window.location.href)
    if (url.origin !== window.location.origin || !isWithinApp(url.pathname)) return false

    if (url.href !== window.location.href) {
        const hasNewHash = url.hash !== window.location.hash
        window.history[method](null, '', `${url.pathname}${url.search}${url.hash}`)
        if (hasNewHash) window.dispatchEvent(new Event('hashchange'))
        window.scrollTo({ top: 0, behavior: 'instant' })
    }
    return true
}
