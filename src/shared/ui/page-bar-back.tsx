'use client'

import type { FC, MouseEvent } from 'react'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { SITE_TRACK } from '@shared/constants/site-track'
import { isPlainLeftClick } from '@shared/lib/is-plain-left-click'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import type { LinkComponentType } from '@shared/ui/link-component.type'

export type PageBarBackProps = { href: string; label: string; variant?: 'rail' | 'icon'; linkComponent?: LinkComponentType }

type NavigationApiWindow = Window & {
    navigation?: { currentEntry: Pick<NavigationHistoryEntry, 'index'> | null; entries: () => Pick<NavigationHistoryEntry, 'url'>[] }
}

const isPreviousPathname = (pathname: string) => {
    const { navigation }: NavigationApiWindow = window
    const currentIndex = navigation?.currentEntry?.index ?? 0
    const previousUrl = navigation?.entries()[currentIndex - 1]?.url

    return previousUrl ? new URL(previousUrl).pathname === pathname : false
}

export const PageBarBack: FC<PageBarBackProps> = ({ href, label, variant = 'rail', linkComponent: LinkComponent = Link }) => {
    const handleClick = (event: MouseEvent<HTMLAnchorElement & HTMLButtonElement>) => {
        if (event.defaultPrevented || !isPlainLeftClick(event) || !isPreviousPathname(event.currentTarget.pathname)) return

        event.preventDefault()
        window.history.back()
    }

    if (variant === 'icon')
        return (
            <BarIconButton data-slot='page-bar-back' line='end' label={label} href={href} linkComponent={LinkComponent} onClick={handleClick}>
                <ArrowLeft aria-hidden='true' />
            </BarIconButton>
        )

    return (
        <Button
            asChild
            variant='ghost'
            size='bar-sm'
            className={cn('justify-start gap-2 border-e border-border px-3.5 text-muted-foreground hover:text-foreground', SITE_TRACK.RAIL)}>
            <LinkComponent href={href} data-slot='page-bar-back' onClick={handleClick}>
                <ArrowLeft aria-hidden='true' />
                <span className='min-w-0 truncate leading-normal'>{label}</span>
            </LinkComponent>
        </Button>
    )
}
