'use client'

import { ChevronDown, LogOut } from 'lucide-react'
import { Children, useState, type FC, type PropsWithChildren, type ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { Spinner } from '@sharpening/core/components/spinner'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import { AccountSummary, type AccountSummaryProps } from '@features/account-menu/account-summary'
import { SIDEBAR_CELL_CLASS, SIDEBAR_CELL_STATE_CLASS } from '@features/app-shell/sidebar-cell-class.constant'
import { SITE_TRACK } from '@shared/constants/site-track'
import { BAR_CELL_STATE_CLASS } from '@shared/ui/bar-cell-class.constant'
import { UserAvatar } from '@shared/ui/user-avatar'

export type AccountMenuUser = Omit<AccountSummaryProps, 'badge'>

export type AccountMenuProps = PropsWithChildren<{
    user: AccountMenuUser
    labels: { trigger: string; signOut: string }
    variant: 'header' | 'sidebar'
    badge?: ReactNode
    isCollapsed?: boolean
    isSigningOut?: boolean
    onSignOut: () => void
    onOpenChange?: (isOpen: boolean) => void
}>

const TRIGGER_AVATAR_SIZE = 24

const getTriggerClass = (isSidebar: boolean, isCollapsed: boolean) => {
    if (!isSidebar) return cn('border-s border-border px-0', SITE_TRACK.TEXT, BAR_CELL_STATE_CLASS.IDLE)
    return cn(
        SIDEBAR_CELL_STATE_CLASS.IDLE,
        isCollapsed ? ['px-0', SIDEBAR_CELL_CLASS.COLLAPSED] : ['min-w-0 flex-1 shrink gap-2', SIDEBAR_CELL_CLASS.EXPANDED],
    )
}

/**
 * Account cell and its menu. `labels.trigger` takes `{name}`. Pass menu items as `children` without separators around them.
 */
export const AccountMenu: FC<AccountMenuProps> = ({
    user,
    labels,
    variant,
    badge,
    isCollapsed = false,
    isSigningOut = false,
    onSignOut,
    onOpenChange,
    children,
}) => {
    const [isOpen, setIsOpen] = useState(false)

    const isSidebar = variant === 'sidebar'
    const isIconOnly = isSidebar && isCollapsed
    const hasItems = Children.toArray(children).length > 0

    const handleOpenChange = (nextOpen: boolean) => {
        if (nextOpen && isSigningOut) return

        setIsOpen(nextOpen)
        onOpenChange?.(nextOpen)
    }

    return (
        <DropdownMenu open={isOpen} onOpenChange={handleOpenChange}>
            <DropdownMenuTrigger asChild>
                <Button
                    data-slot='account-menu'
                    type='button'
                    variant='ghost'
                    size='bar-sm'
                    aria-label={formatLabel(labels.trigger, { name: user.name })}
                    aria-busy={isSigningOut || undefined}
                    aria-disabled={isSigningOut || undefined}
                    className={cn('group/account', getTriggerClass(isSidebar, isCollapsed), isSigningOut && 'cursor-progress *:opacity-40')}>
                    {isSigningOut ? (
                        <span aria-hidden='true' className='flex size-6 shrink-0 items-center justify-center'>
                            <Spinner className='size-3.5 text-current' />
                        </span>
                    ) : (
                        <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size={TRIGGER_AVATAR_SIZE} />
                    )}
                    {isSidebar && !isCollapsed ? <span className='min-w-0 flex-1 truncate text-start leading-normal'>{user.name}</span> : null}
                    {isIconOnly ? null : (
                        <span aria-hidden='true' className={cn('flex', !isSidebar && 'max-sm:hidden')}>
                            <ChevronDown className='size-3 transition-transform duration-180 group-data-[state=open]/account:rotate-180' />
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' side={isSidebar ? 'top' : 'bottom'} className='w-64'>
                <AccountSummary {...user} badge={badge} />
                <DropdownMenuSeparator />
                {children}
                {hasItems ? <DropdownMenuSeparator /> : null}
                <DropdownMenuItem onSelect={onSignOut}>
                    <LogOut aria-hidden='true' className='text-muted-foreground' />
                    {labels.signOut}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
