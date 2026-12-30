import { openHref } from '@features/memo/memo-link/open-href'
import { changePeek, type MemoPeek } from '@shared/memo/lib/memo-route'

/** Shows a memo over or beside what is open, or takes it away with `null`. */
export const openPeek = (peek: MemoPeek | null) => {
    const { pathname, search } = window.location
    openHref(changePeek(pathname, new URLSearchParams(search), peek), peek === null ? 'replaceState' : 'pushState')
}
