'use client'

import type { ComponentProps, FC, MouseEvent } from 'react'
import { openHref } from '@features/memo/memo-link/open-href'
import { isPlainLeftClick } from '@shared/lib/is-plain-left-click'

type MemoLinkProps = Omit<ComponentProps<'a'>, 'href'> & { href: string }

/** A real link to a screen of the app that opens on this device. Pass it as the `linkComponent` of the shared components. */
export const MemoLink: FC<MemoLinkProps> = ({ onClick, ...props }) => {
    const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event)
        if (event.defaultPrevented || !isPlainLeftClick(event)) return
        if (openHref(event.currentTarget.href)) event.preventDefault()
    }

    return <a {...props} onClick={handleClick} />
}
