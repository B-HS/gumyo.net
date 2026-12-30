import { isButtonLink } from '@entities/memo/automation/button-link'
import { isMentionLink } from '@entities/memo/comment/mention-text'
import { isSafeLinkUrl } from '@shared/lib/is-safe-link-url'
import { PAGE_PATH } from '@shared/memo/constants/site'

const LOOKS_LIKE_HOST = /^[^\s/?#:@]+\.[^\s/?#:@.]{2,}(?:[/?#:].*)?$/

export const isMemoLink = (href: string) => href.startsWith(PAGE_PATH)

/** Tells whether a body may hold a link. Others, such as scripts, are neither stored nor opened. */
export const isBodyLink = (href: string) => isMemoLink(href) || isMentionLink(href) || isButtonLink(href) || isSafeLinkUrl(href)

/** Makes a link of what the user has typed, or returns `null`. The address of a memo of this site becomes a path, by which the hub finds what points to it. */
export const toBodyLink = (text: string, origin: string) => {
    const href = LOOKS_LIKE_HOST.test(text) ? `https://${text}` : text
    if (!isBodyLink(href)) return null
    const memoAddress = `${origin}${PAGE_PATH}`
    return href.startsWith(memoAddress) ? href.slice(origin.length) : href
}
