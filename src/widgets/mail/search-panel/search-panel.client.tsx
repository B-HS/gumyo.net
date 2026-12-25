'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Mail, Paperclip, Search, Star, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, type FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { ToggleGroup, ToggleGroupItem } from '@sharpening/core/components/toggle-group'
import { cn } from '@sharpening/core/lib/cn'
import { MessageRow } from '@features/mail/message-row/message-row'
import { MessageRowSkeleton } from '@features/mail/message-row/message-row-skeleton'
import {
    buildSearchQuery,
    parseSearchQuery,
    removeOperator,
    type ParsedSearchQuery,
    type SearchOperatorKey,
} from '@features/mail/search-query/parse-search-query'
import { SearchScopeMenu } from '@features/mail/search-scope-menu/search-scope-menu'
import { useStarMessages, useUnstarMessages } from '@entities/mailbox/mailbox-message.mutation'
import { mailboxSearchQueryOptions } from '@entities/mailbox/mailbox-message.query'
import type { MailboxMessage } from '@entities/mailbox/mailbox.schema'
import type { MailboxSearchParams } from '@entities/mailbox/mailbox.type'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { EmptyState } from '@shared/ui/empty-state'

const LIST_ITEM_ESTIMATED_HEIGHT = 77
const LIST_OVERSCAN = 8
const NEXT_PAGE_SKELETON_COUNT = 3
const SEARCH_SKELETON_COUNT = 20
const PANEL_FILL_CLASS = 'min-h-0 flex-1 overflow-hidden'
const LOCAL_DAY_START_TIME = 'T00:00:00'
const LOCAL_DAY_END_TIME = 'T23:59:59.999'
const EMPTY_CLASS = 'min-h-44'
const CHIP_REMOVE_CLASS = cn(
    'relative flex size-4 items-center justify-center rounded-[var(--sp-radius-control)] hover:bg-foreground/10 focus-visible:-outline-offset-1',
    COARSE_POINTER_TOUCH_TARGET,
)

export type SearchPanelProps = {
    accountId?: number
    onSelectMessage: (message: MailboxMessage) => void
    selectedMessageId?: number
    query?: string
    onQueryChange?: (query: string) => void
}

/** Results of a search with its filters. Every filter is an operator in `query`, so changing one reports a new query. */
export const SearchPanel: FC<SearchPanelProps> = ({ accountId, onSelectMessage, selectedMessageId, query, onQueryChange }) => {
    const scrollRef = useRef<HTMLDivElement>(null)

    const [editableQuery, setEditableQuery] = useState(query ?? '')
    const [prevQuery, setPrevQuery] = useState(query)
    if (query !== prevQuery) {
        setPrevQuery(query)
        setEditableQuery(query ?? '')
    }

    const t = useTranslations('mail')
    const parsed = parseSearchQuery(editableQuery)
    const searchParams: MailboxSearchParams = {
        q: parsed.q,
        accountId: parsed.allAccounts ? undefined : accountId,
        fromAddress: parsed.fromAddress,
        toAddress: parsed.toAddress,
        hasAttachment: parsed.hasAttachment,
        isRead: parsed.isRead,
        isStarred: parsed.isStarred,
        dateFrom: parsed.after ? new Date(`${parsed.after}${LOCAL_DAY_START_TIME}`).toISOString() : undefined,
        dateTo: parsed.before ? new Date(`${parsed.before}${LOCAL_DAY_END_TIME}`).toISOString() : undefined,
        excludeJunk: parsed.includeJunk ? false : undefined,
    }
    const hasCriteria =
        !!parsed.q ||
        !!parsed.fromAddress ||
        !!parsed.toAddress ||
        parsed.hasAttachment !== undefined ||
        parsed.isRead !== undefined ||
        parsed.isStarred !== undefined ||
        !!parsed.after ||
        !!parsed.before

    const { data, isLoading, isError, isRefetching, refetch, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } =
        useInfiniteQuery(mailboxSearchQueryOptions(searchParams))
    const starMutation = useStarMessages()
    const unstarMutation = useUnstarMessages()

    const messages = data?.pages.flatMap((page) => page.data) ?? []
    const totalResults = data?.pages[0]?.pagination.total ?? 0

    const virtualizer = useVirtualizer({
        count: messages.length,
        getScrollElement: () => scrollRef.current,
        estimateSize: () => LIST_ITEM_ESTIMATED_HEIGHT,
        overscan: LIST_OVERSCAN,
        getItemKey: (index) => messages[index].id,
    })
    const virtualItems = virtualizer.getVirtualItems()

    const filterToggles = [
        { key: 'hasAttachment', isActive: !!parsed.hasAttachment, icon: Paperclip, label: t('search.filterHasAttachment') },
        { key: 'isUnread', isActive: parsed.isRead === false, icon: Mail, label: t('search.filterUnread') },
        { key: 'isStarred', isActive: !!parsed.isStarred, icon: Star, label: t('search.filterStarred') },
    ] as const
    const activeFilterKeys = filterToggles.filter((toggle) => toggle.isActive).map((toggle) => toggle.key)

    const operatorChips: { key: SearchOperatorKey; label: string }[] = []
    if (parsed.fromAddress) operatorChips.push({ key: 'fromAddress', label: t('search.operatorFrom', { value: parsed.fromAddress }) })
    if (parsed.toAddress) operatorChips.push({ key: 'toAddress', label: t('search.operatorTo', { value: parsed.toAddress }) })
    if (parsed.isRead === true) operatorChips.push({ key: 'isRead', label: t('search.operatorRead') })
    if (parsed.after) operatorChips.push({ key: 'after', label: t('search.operatorAfter', { value: parsed.after }) })
    if (parsed.before) operatorChips.push({ key: 'before', label: t('search.operatorBefore', { value: parsed.before }) })

    const handleStar = (message: MailboxMessage) => {
        if (message.isStarred) {
            unstarMutation.mutate([message.id])
            return
        }
        starMutation.mutate([message.id])
    }

    const changeQuery = (next: ParsedSearchQuery) => {
        const nextQuery = buildSearchQuery(next)
        setEditableQuery(nextQuery)
        onQueryChange?.(nextQuery)
    }

    const handleToggleFilter = (key: (typeof filterToggles)[number]['key']) => {
        if (key === 'hasAttachment') {
            changeQuery(parsed.hasAttachment ? removeOperator(parsed, 'hasAttachment') : { ...parsed, hasAttachment: true })
            return
        }
        if (key === 'isStarred') {
            changeQuery(parsed.isStarred ? removeOperator(parsed, 'isStarred') : { ...parsed, isStarred: true })
            return
        }
        changeQuery(parsed.isRead === false ? removeOperator(parsed, 'isRead') : { ...parsed, isRead: false })
    }

    const handleFiltersChange = (nextKeys: string[]) => {
        const changedToggle = filterToggles.find((toggle) => nextKeys.includes(toggle.key) !== toggle.isActive)
        if (changedToggle) handleToggleFilter(changedToggle.key)
    }

    const handleRemoveOperator = (key: SearchOperatorKey) => {
        changeQuery(removeOperator(parsed, key))
    }

    const handleAllAccountsChange = (checked: boolean) => {
        changeQuery(checked ? { ...parsed, allAccounts: true } : removeOperator(parsed, 'allAccounts'))
    }

    const handleIncludeJunkChange = (checked: boolean) => {
        changeQuery(checked ? { ...parsed, includeJunk: true } : removeOperator(parsed, 'includeJunk'))
    }

    useEffect(() => {
        const lastItem = virtualItems[virtualItems.length - 1]
        if (!lastItem) return
        if (lastItem.index >= messages.length - 1 && hasNextPage && !isFetchingNextPage && !isFetchNextPageError) {
            fetchNextPage()
        }
    }, [virtualItems, messages.length, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage])

    const renderContent = () => {
        if (!hasCriteria) {
            return <EmptyState icon={<Search />} title={t('search.startTitle')} description={t('search.startHint')} className={EMPTY_CLASS} />
        }
        if (isLoading) return <MessageRowSkeleton count={SEARCH_SKELETON_COUNT} className={PANEL_FILL_CLASS} />
        if (isError && messages.length === 0) return <MailLoadError onRetry={() => refetch()} isRetrying={isRefetching} />
        if (messages.length === 0) {
            return (
                <EmptyState
                    icon={<Search />}
                    title={t('search.noResultsTitle', { query: editableQuery.trim() })}
                    description={t('search.noResultsHint')}
                    className={EMPTY_CLASS}
                />
            )
        }
        return (
            <>
                <div className='flex h-8 shrink-0 items-center border-b border-border bg-background px-3 text-2xs text-muted-foreground tabular-nums'>
                    {t('search.resultsCount', { count: totalResults })}
                </div>
                <div ref={scrollRef} className='relative min-h-0 flex-1 overflow-y-auto overscroll-y-contain'>
                    <div className='relative w-full' style={{ height: virtualizer.getTotalSize() }}>
                        {virtualItems.map((virtualItem) => {
                            const message = messages[virtualItem.index]
                            return (
                                <div
                                    key={virtualItem.key}
                                    data-index={virtualItem.index}
                                    ref={virtualizer.measureElement}
                                    className='absolute inset-s-0 top-0 w-full'
                                    style={{ transform: `translateY(${virtualItem.start}px)` }}>
                                    <MessageRow
                                        message={message}
                                        isSelected={selectedMessageId === message.id}
                                        onSelect={onSelectMessage}
                                        onStar={handleStar}
                                        highlightQuery={parsed.q}
                                        isLastRow={virtualItem.index === messages.length - 1 && !hasNextPage}
                                    />
                                </div>
                            )
                        })}
                    </div>
                    {isFetchingNextPage && !isFetchNextPageError && <MessageRowSkeleton count={NEXT_PAGE_SKELETON_COUNT} />}
                    {isFetchNextPageError && <MailLoadError onRetry={() => fetchNextPage()} isRetrying={isFetchingNextPage} />}
                </div>
            </>
        )
    }

    return (
        <section aria-label={t('search.title')} className='flex h-full min-h-0 flex-col bg-card'>
            <div className='@container flex h-sub-bar shrink-0 items-stretch justify-between border-b border-border bg-background'>
                <ToggleGroup
                    type='multiple'
                    variant='flush'
                    value={activeFilterKeys}
                    onValueChange={handleFiltersChange}
                    aria-label={t('search.filters')}
                    className='min-w-0 border-s-0'>
                    {filterToggles.map((toggle) => (
                        <ToggleGroupItem key={toggle.key} value={toggle.key} aria-label={toggle.label} className='last:border-e'>
                            <toggle.icon aria-hidden='true' />
                            <span className='hidden @sm:inline'>{toggle.label}</span>
                        </ToggleGroupItem>
                    ))}
                </ToggleGroup>
                <SearchScopeMenu
                    isAllAccounts={!!parsed.allAccounts}
                    isJunkIncluded={!!parsed.includeJunk}
                    onAllAccountsChange={handleAllAccountsChange}
                    onIncludeJunkChange={handleIncludeJunkChange}
                />
            </div>
            {operatorChips.length > 0 && (
                <div className='flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border bg-background px-3 py-2 pointer-coarse:gap-y-6'>
                    {operatorChips.map((chip) => (
                        <Badge key={chip.key} variant='secondary' className='max-w-full gap-1 pe-0.5'>
                            <span className='min-w-0 truncate leading-normal'>{chip.label}</span>
                            <button
                                type='button'
                                aria-label={t('search.removeFilter')}
                                onClick={() => handleRemoveOperator(chip.key)}
                                className={CHIP_REMOVE_CLASS}>
                                <X aria-hidden='true' />
                            </button>
                        </Badge>
                    ))}
                </div>
            )}
            {renderContent()}
        </section>
    )
}
