import { LogIn } from 'lucide-react'
import Link from 'next/link'
import type { FC, MouseEvent } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { SIDEBAR_CELL_CLASS, SIDEBAR_CELL_STATE_CLASS } from '@features/app-shell/sidebar-cell-class.constant'
import { SITE_TRACK } from '@shared/constants/site-track'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { LoadingRegion } from '@shared/ui/loading-region'

export type LoginCellProps = {
    label: string
    variant?: 'header' | 'sidebar'
    isCollapsed?: boolean
    isPending?: boolean
    pendingLabel?: string
    isCurrent?: boolean
    linkComponent?: LinkComponentType
} & ({ href: string; onClick?: (event: MouseEvent<HTMLAnchorElement>) => void } | { href?: undefined; onClick: () => void })

const getPendingClass = (isSidebar: boolean, isCollapsed: boolean) => {
    if (!isSidebar) return cn('h-full shrink-0 border-s border-border', SITE_TRACK.TEXT)
    return cn('pointer-events-none', isCollapsed ? SIDEBAR_CELL_CLASS.COLLAPSED : ['flex-1', SIDEBAR_CELL_CLASS.EXPANDED])
}

/**
 * Sign-in cell as wide as `AccountMenu`. `href` leads to a sign-in page, and `onClick` without it opens a sign-in dialog.
 * With both, `onClick` gets the event of the link and can replace the address, for example with the one the reader is on now. `pendingLabel` names the empty cell shown while the session loads.
 */
export const LoginCell: FC<LoginCellProps> = ({
    label,
    variant = 'header',
    isCollapsed = false,
    isPending = false,
    pendingLabel,
    isCurrent = false,
    linkComponent,
    ...action
}) => {
    const isSidebar = variant === 'sidebar'
    const { href, onClick } = action
    const LinkComponent = linkComponent ?? Link
    const handleClick = onClick && ((event: MouseEvent<HTMLAnchorElement & HTMLButtonElement>) => onClick(event))
    const stateProps = {
        'data-slot': 'login-cell',
        'onClick': handleClick,
        'aria-haspopup': href === undefined ? 'dialog' : undefined,
        'aria-current': isCurrent ? 'page' : undefined,
    } as const

    if (isPending) {
        const pendingClass = getPendingClass(isSidebar, isCollapsed)
        if (pendingLabel) return <LoadingRegion label={pendingLabel} className={pendingClass} />
        return <div data-slot='login-cell' aria-hidden='true' className={pendingClass} />
    }

    if (!isSidebar)
        return (
            <BarButton
                {...stateProps}
                isCollapsible
                isActive={isCurrent}
                label={label}
                icon={<LogIn />}
                href={href}
                linkComponent={linkComponent}
                className='sm:*:px-2'
            />
        )

    const stateClass = isCurrent ? SIDEBAR_CELL_STATE_CLASS.CURRENT : SIDEBAR_CELL_STATE_CLASS.IDLE

    if (isCollapsed)
        return (
            <BarIconButton
                {...stateProps}
                label={label}
                href={href}
                linkComponent={linkComponent}
                line='none'
                tooltipSide='right'
                className={cn(SIDEBAR_CELL_CLASS.COLLAPSED, stateClass)}>
                <LogIn aria-hidden='true' />
            </BarIconButton>
        )

    const content = (
        <>
            <LogIn aria-hidden='true' />
            <span className='min-w-0 flex-1 truncate text-start leading-normal'>{label}</span>
        </>
    )

    return (
        <Button
            {...stateProps}
            asChild={href !== undefined}
            type={href === undefined ? 'button' : undefined}
            variant='ghost'
            size='bar-sm'
            aria-label={label}
            className={cn('min-w-0 flex-1 shrink gap-2', SIDEBAR_CELL_CLASS.EXPANDED, stateClass)}>
            {href === undefined ? content : <LinkComponent href={href}>{content}</LinkComponent>}
        </Button>
    )
}
