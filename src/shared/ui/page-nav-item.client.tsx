'use client'

import type { FC, PropsWithChildren } from 'react'
import { PaginationItem } from '@sharpening/core/components/pagination'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type PageNavItemProps = PropsWithChildren<{ hasLink: boolean; className?: string }>

/**
 * Cell of the page bar. At the first and last page its link turns into a button that cannot be pressed, and the keyboard focus moves over to it.
 */
export const PageNavItem: FC<PageNavItemProps> = ({ hasLink, className, children }) => {
    const handoffRef = useFocusHandoff(
        ({ parentElement }) =>
            () =>
                parentElement?.querySelector<HTMLElement>('a, button'),
    )

    return (
        <PaginationItem className={className}>
            <span key={String(hasLink)} ref={handoffRef} className='contents'>
                {children}
            </span>
        </PaginationItem>
    )
}
