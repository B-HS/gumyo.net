'use client'

import type { ComponentProps, FC, MouseEvent } from 'react'
import { openHref } from '@features/memo/memo-link/open-href'
import { openPeek } from '@features/memo/memo-link/open-peek'
import { isPlainLeftClick } from '@shared/lib/is-plain-left-click'
import { parseMemoRoute } from '@shared/memo/lib/memo-route'

type MemoLinkProps = Omit<ComponentProps<'a'>, 'href'> & { href: string }

const findLinkedPageId = (href: string) => {
    const { origin, pathname, searchParams } = new URL(href)
    const route = origin === window.location.origin ? parseMemoRoute(pathname, searchParams) : null
    return route?.type === 'page' ? route.pageId : null
}

/** A real link to a screen of the app that opens on this device. With the Alt key a memo opens beside what is there. Pass it as the `linkComponent` of the shared components. */
export const MemoLink: FC<MemoLinkProps> = ({ onClick, ...props }) => {
    const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        const { altKey, metaKey, ctrlKey, shiftKey, currentTarget } = event
        const besideId = altKey && !metaKey && !ctrlKey && !shiftKey ? findLinkedPageId(currentTarget.href) : null
        if (besideId !== null) {
            event.preventDefault()
            return openPeek({ pageId: besideId, place: 'side' })
        }
        if (!isPlainLeftClick(event)) return
        if (openHref(event.currentTarget.href)) event.preventDefault()
    }

    return <a {...props} onClick={handleClick} />
}
