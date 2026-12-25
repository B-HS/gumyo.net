'use client'

import { useQuery } from '@tanstack/react-query'
import { BotMessageSquare, Menu, PanelsTopLeft, RotateCw, SquarePen } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { Spinner } from '@sharpening/core/components/spinner'
import { Toggle } from '@sharpening/core/components/toggle'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { cn } from '@sharpening/core/lib/cn'
import { UserMenu } from '@widgets/mail/user-menu/user-menu.client'
import { AccountSwitcher } from '@features/mail/account-switcher/account-switcher'
import { SearchBox } from '@features/mail/search-box/search-box'
import { useRecentSearches } from '@features/mail/search-box/use-recent-searches'
import { ThemeCell } from '@features/mail/theme-cell/theme-cell'
import { aiProvidersQueryOptions } from '@entities/ai/ai.query-options'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { formatRelativeTime } from '@shared/mail/lib/format-date'

const VIEW_MODES = ['right', 'bottom', 'list'] as const

export type ViewMode = (typeof VIEW_MODES)[number]

/** Checks a value read from the menu or from storage. */
export const isViewMode = (value: string | null): value is ViewMode => VIEW_MODES.some((mode) => mode === value)

export type SiteHeaderProps = {
    user: { name: string; email: string; image: string | null }
    accounts: MailboxAccount[]
    selectedAccountId: number | undefined
    lastSyncAt: string | null
    lastSyncStatus?: MailboxAccount['lastSyncStatus']
    viewMode: ViewMode
    onViewModeChange: (mode: ViewMode) => void
    onSelectAccount: (accountId: number) => void
    onAddAccount: () => void
    onCompose: () => void
    onSearch: (query: string, options?: { replace?: boolean }) => void
    onSyncAll: () => void
    onToggleAiChat: () => void
    isAiChatOpen: boolean
    isSyncing: boolean
    searchQuery?: string
    isSidebarCollapsed?: boolean
    onOpenMobileSidebar?: () => void
}

/** Header of the mail screen. It must stand inside a `TooltipProvider`. */
export const SiteHeader: FC<SiteHeaderProps> = ({
    user,
    accounts,
    selectedAccountId,
    lastSyncAt,
    lastSyncStatus = null,
    viewMode,
    onViewModeChange,
    onSelectAccount,
    onAddAccount,
    onCompose,
    onSearch,
    onSyncAll,
    onToggleAiChat,
    isAiChatOpen,
    isSyncing,
    searchQuery,
    isSidebarCollapsed = false,
    onOpenMobileSidebar,
}) => {
    const t = useTranslations()
    const locale = useLocale()
    const { data: aiProviders } = useQuery(aiProvidersQueryOptions())
    const { recentSearches, add: addRecentSearch, remove: removeRecentSearch, clear: clearRecentSearches } = useRecentSearches()

    const isAiAvailable = (aiProviders ?? []).some((connection) => connection.status === 'active')
    const canCompose = selectedAccountId !== undefined
    const canSyncAll = accounts.length > 0 && !isSyncing

    const getLastSyncLabel = () => {
        if (lastSyncStatus === 'error') return t('sync.failed')
        if (lastSyncStatus === 'running') return t('sync.syncing')
        if (!lastSyncAt) return null
        return t('sync.updatedAgo', { time: formatRelativeTime(lastSyncAt, locale) })
    }
    const lastSyncLabel = getLastSyncLabel()

    const handleViewModeChange = (value: string) => {
        if (isViewMode(value)) onViewModeChange(value)
    }

    return (
        <header data-sticky-chrome='header' className='sticky top-0 z-30 shrink-0 bg-sidebar pt-[env(safe-area-inset-top)]'>
            <div className='flex h-header-mobile items-stretch border-b border-border md:h-header'>
                {onOpenMobileSidebar && (
                    <Button
                        type='button'
                        variant='ghost'
                        size='bar-icon'
                        aria-label={t('mail.openSidebar')}
                        onClick={onOpenMobileSidebar}
                        className='border-e border-border lg:hidden'>
                        <Menu aria-hidden='true' />
                    </Button>
                )}
                <AccountSwitcher
                    accounts={accounts}
                    selectedAccountId={selectedAccountId}
                    onSelectAccount={onSelectAccount}
                    onAddAccount={onAddAccount}
                    isCollapsed={isSidebarCollapsed}
                    className={cn(
                        'hidden shrink-0 border-e border-border transition-[width] duration-180 ease-standard lg:flex',
                        isSidebarCollapsed ? 'w-12' : 'w-64',
                    )}
                />
                <SearchBox
                    searchQuery={searchQuery}
                    onSearch={onSearch}
                    recentSearches={recentSearches}
                    onRecentSearchAdd={addRecentSearch}
                    onRecentSearchRemove={removeRecentSearch}
                    onRecentSearchesClear={clearRecentSearches}
                    className='flex-1 px-2 md:px-3'
                />
                <div className='flex h-full shrink-0 items-stretch'>
                    <Button
                        type='button'
                        variant='signal'
                        size='bar'
                        aria-label={t('mail.newMail')}
                        onClick={onCompose}
                        disabled={!canCompose}
                        className='border-s border-border max-sm:w-10 max-sm:px-0'>
                        <SquarePen aria-hidden='true' />
                        <span className='hidden sm:inline'>{t('mail.newMail')}</span>
                    </Button>
                    {lastSyncLabel && (
                        <span className='hidden items-center border-s border-border px-3 text-2xs whitespace-nowrap text-muted-foreground tabular-nums xl:flex'>
                            {lastSyncLabel}
                        </span>
                    )}
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                type='button'
                                variant='ghost'
                                size='bar-icon'
                                aria-label={t('mail.syncAllTooltip')}
                                onClick={onSyncAll}
                                disabled={!canSyncAll}
                                className='hidden border-s border-border md:inline-flex'>
                                {isSyncing ? <Spinner className='size-3.5' label={t('common.loading')} /> : <RotateCw aria-hidden='true' />}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <span>{t('mail.syncAllTooltip')}</span>
                            {lastSyncLabel && <span className='text-muted-foreground tabular-nums xl:hidden'>{lastSyncLabel}</span>}
                        </TooltipContent>
                    </Tooltip>
                    <DropdownMenu>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        type='button'
                                        variant='ghost'
                                        size='bar-icon'
                                        aria-label={t('mail.viewMode.title')}
                                        className='hidden border-s border-border lg:inline-flex'>
                                        <PanelsTopLeft aria-hidden='true' />
                                    </Button>
                                </DropdownMenuTrigger>
                            </TooltipTrigger>
                            <TooltipContent>{t('mail.viewMode.title')}</TooltipContent>
                        </Tooltip>
                        <DropdownMenuContent align='end'>
                            <DropdownMenuLabel>{t('mail.viewMode.title')}</DropdownMenuLabel>
                            <DropdownMenuRadioGroup value={viewMode} onValueChange={handleViewModeChange}>
                                {VIEW_MODES.map((mode) => (
                                    <DropdownMenuRadioItem key={mode} value={mode}>
                                        {t(`mail.viewMode.${mode}`)}
                                    </DropdownMenuRadioItem>
                                ))}
                            </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    {isAiAvailable && (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Toggle
                                    size='bar'
                                    pressed={isAiChatOpen}
                                    onPressedChange={() => onToggleAiChat()}
                                    aria-label={t('mail.ai.toggle')}
                                    className={cn(
                                        'w-10 border-s border-border px-0 text-foreground',
                                        isAiChatOpen && 'bg-foreground text-background hover:bg-foreground/90 hover:text-background',
                                    )}>
                                    <BotMessageSquare aria-hidden='true' />
                                </Toggle>
                            </TooltipTrigger>
                            <TooltipContent>{t('mail.ai.toggle')}</TooltipContent>
                        </Tooltip>
                    )}
                    <ThemeCell className='hidden border-s border-border md:inline-flex' />
                    <UserMenu
                        user={user}
                        accounts={accounts}
                        selectedAccountId={selectedAccountId}
                        onSelectAccount={onSelectAccount}
                        onAddAccount={onAddAccount}
                        onSyncAll={onSyncAll}
                        isSyncing={isSyncing}
                        lastSyncLabel={lastSyncLabel}
                        className='border-s border-border'
                    />
                </div>
            </div>
        </header>
    )
}
