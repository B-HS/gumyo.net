import { toBodyLink, isMemoLink } from '@features/memo/body-schema/body-link'
import { openHref } from '@features/memo/memo-link/open-href'

const WEB_ADDRESS = /^https?:/i

/**
 * Opens what a button leads to: a memo here, a page of the web in a new tab, and mail or a phone call in the app for it.
 * Answers `wrong` for what is not an address, and `held` when the browser has not let the tab open.
 */
export const openAddress = (address: string) => {
    const href = toBodyLink(address.trim(), window.location.origin)
    if (href === null) return 'wrong'
    if (isMemoLink(href)) return openHref(href) ? 'opened' : 'wrong'
    if (!WEB_ADDRESS.test(href)) {
        window.location.assign(href)
        return 'opened'
    }
    /** With `noopener` nobody could tell whether the browser has opened it. */
    const opened = window.open('', '_blank')
    if (opened === null) return 'held'
    opened.opener = null
    opened.location.replace(href)
    return 'opened'
}
