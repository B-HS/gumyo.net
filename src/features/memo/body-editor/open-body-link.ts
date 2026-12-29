import { isMentionLink } from '@entities/memo/comment/mention-text'
import { isBodyLink, isMemoLink } from '@features/memo/body-schema/body-link'
import { openHref } from '@features/memo/memo-link/open-href'

/** Opens a link of a body: another memo here, and everything else in a new tab. Somebody who is mentioned has no page. */
export const openBodyLink = (href: string) => {
    if (!isBodyLink(href) || isMentionLink(href)) return
    if (isMemoLink(href)) openHref(href)
    else window.open(href, '_blank', 'noopener,noreferrer')
}
