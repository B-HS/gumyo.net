'use client'

import { ArrowDown, ArrowUp, FileText, Folder, Pin, PinOff, Search, SquarePen, Table2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@sharpening/core/components/table'
import { cn } from '@sharpening/core/lib/cn'
import { isAscending, type LibraryRow, listLibrary } from '@entities/memo/page/library'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { getPageHref } from '@entities/memo/page/page-href'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { MemoTime } from '@features/memo/memo-time/memo-time'
import { PageIcon } from '@features/memo/page-icon/page-icon'
import { usePins } from '@features/memo/pins/use-pins'
import { useLoadMoreSentinel } from '@shared/hooks/use-load-more-sentinel'
import { useToday } from '@shared/hooks/use-today'
import { APP_PATH } from '@shared/memo/constants/site'
import { createLibraryHref, createPageHref, LIBRARY_KINDS, type MemoLibrary } from '@shared/memo/lib/memo-route'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { RowTable } from '@shared/ui/row-table'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { ConnectionStatus } from '@widgets/memo/list-pane/connection-status'

type LibraryPaneProps = { library: MemoLibrary }

const ROWS_STEP = 100
const COLUMNS = [
    { sort: 'title', label: 'library.name', className: 'w-auto' },
    { sort: 'folder', label: 'library.folder', className: 'w-44 max-md:hidden' },
    { sort: null, label: 'library.tags', className: 'w-48 max-lg:hidden' },
    { sort: 'createdAt', label: 'library.createdAt', className: 'w-32 max-lg:hidden' },
    { sort: 'editedAt', label: 'library.editedAt', className: 'w-28' },
] as const satisfies readonly { sort: MemoLibrary['sort'] | null; label: string; className: string }[]

const getFallbackIcon = ({ kind }: MemoPage) => {
    if (kind === 'page') return FileText
    return kind === 'database' ? Table2 : Folder
}

/** Everything as one table, worked out from what this device has. What it shows stands in the address, so that a view of it can be pinned. */
export const LibraryPane: FC<LibraryPaneProps> = ({ library }) => {
    const [limit, setLimit] = useState(ROWS_STEP)

    const t = useTranslations('memo')
    const { pages, status, connection } = useMemoState()
    const { createMemo } = useMemoCommands()
    const { isPinned, toggle } = usePins()
    const getName = usePageName()
    const today = useToday() ?? ''

    const rows = listLibrary(pages, library, getName)
    const hasMore = rows.length > limit
    const sentinelRef = useLoadMoreSentinel({ isEnabled: hasMore, onLoadMore: () => setLimit(limit + ROWS_STEP) })
    const href = createLibraryHref(library)
    const isAdded = isPinned(href)
    const direction = isAscending(library) ? 'ascending' : 'descending'
    const Arrow = direction === 'ascending' ? ArrowUp : ArrowDown

    const change = (changes: Partial<MemoLibrary>) => {
        setLimit(ROWS_STEP)
        openHref(createLibraryHref({ ...library, ...changes }), 'replaceState')
    }

    const chooseSort = (sort: MemoLibrary['sort']) => change({ sort, isReversed: sort === library.sort && !library.isReversed })

    const renderRow = ({ page, name, place, placeName }: LibraryRow) => (
        <TableRow key={page.id}>
            <TableCell className='max-w-0'>
                <span className='flex min-w-0 items-center gap-2'>
                    <PageIcon icon={page.icon} fallback={getFallbackIcon(page)} className='size-4 shrink-0 text-muted-foreground' />
                    <MemoLink
                        href={getPageHref(page)}
                        className='min-w-0 truncate text-xs leading-normal font-medium outline-none hover:underline hover:underline-offset-4 focus-visible:ring-1 focus-visible:ring-ring'>
                        {name}
                    </MemoLink>
                </span>
            </TableCell>
            <TableCell className='max-w-0 max-md:hidden'>
                {place === null ? null : (
                    <MemoLink
                        href={getPageHref(place)}
                        className='block truncate text-2xs leading-normal text-muted-foreground outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring'>
                        {placeName}
                    </MemoLink>
                )}
            </TableCell>
            <TableCell className='max-w-0 truncate text-2xs text-muted-foreground max-lg:hidden'>
                {page.tags.map((tag) => `#${tag}`).join(' ')}
            </TableCell>
            <TableCell className='max-lg:hidden'>
                <MemoTime value={page.createdAt} today={today} />
            </TableCell>
            <TableCell>
                <MemoTime value={page.updatedAt} today={today} />
            </TableCell>
        </TableRow>
    )

    const renderContent = () => {
        if (status === 'loading') return <ListSkeleton label={t('library.title')} />
        if (rows.length === 0) return <EmptyState title={t('library.emptyTitle')} description={t('library.emptyDescription')} icon={<FileText />} />
        return (
            <RowTable aria-label={t('library.title')} className='table-fixed'>
                <TableHeader>
                    <TableRow>
                        {COLUMNS.map(({ sort, label, className }) => {
                            const isSorted = sort === library.sort
                            return (
                                <TableHead key={label} aria-sort={isSorted ? direction : undefined} className={className}>
                                    {sort === null ? (
                                        t(label)
                                    ) : (
                                        <button
                                            type='button'
                                            onClick={() => chooseSort(sort)}
                                            className={cn(
                                                'flex h-full items-center gap-1 outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring',
                                                isSorted && 'text-foreground',
                                            )}>
                                            {t(label)}
                                            {isSorted ? <Arrow aria-hidden='true' className='size-3' /> : null}
                                        </button>
                                    )}
                                </TableHead>
                            )
                        })}
                    </TableRow>
                </TableHeader>
                <TableBody>{rows.slice(0, limit).map(renderRow)}</TableBody>
            </RowTable>
        )
    }

    return (
        <MemoPane
            label={t('library.title')}
            title={t('library.title')}
            lead={
                <div className='flex shrink-0 items-stretch md:hidden'>
                    <PageBarBack variant='icon' href={APP_PATH} label={t('backToFolders')} linkComponent={MemoLink} />
                </div>
            }
            end={
                <BarIconButton label={t(isAdded ? 'pinView.take' : 'pinView.put')} onClick={() => void toggle(href)}>
                    {isAdded ? <PinOff aria-hidden='true' /> : <Pin aria-hidden='true' />}
                </BarIconButton>
            }
            toolbar={
                <div className='flex shrink-0 items-stretch border-b border-border bg-card max-md:flex-col md:h-9'>
                    <SegmentedControl
                        variant='flush'
                        aria-label={t('library.kindLabel')}
                        options={LIBRARY_KINDS.map((kind) => ({ value: kind, label: t(`library.kind.${kind}`) }))}
                        value={library.kind}
                        onChange={(kind) => change({ kind })}
                        className='border-border max-md:h-9 max-md:border-b md:border-e'
                    />
                    <label className='relative flex min-w-0 flex-1 items-stretch max-md:h-9'>
                        <Search
                            aria-hidden='true'
                            className='pointer-events-none absolute inset-s-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground'
                        />
                        <Input
                            type='search'
                            aria-label={t('library.search')}
                            placeholder={t('library.search')}
                            value={library.words}
                            onChange={(event) => change({ words: event.target.value })}
                            className='h-full flex-1 rounded-none border-0 ps-9 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'
                        />
                    </label>
                </div>
            }
            status={
                connection === 'online' ? (
                    <span className='truncate text-2xs leading-normal text-muted-foreground tabular-nums'>
                        {t('countItem', { count: rows.length })}
                    </span>
                ) : (
                    <ConnectionStatus />
                )
            }
            actions={
                <BarButton
                    tone='primary'
                    line='none'
                    label={t('createMemo')}
                    icon={<SquarePen />}
                    className='max-md:min-w-28'
                    onClick={() => openHref(createPageHref(createMemo(null), { type: 'all' }))}
                />
            }>
            {renderContent()}
            {hasMore ? <div ref={sentinelRef} aria-hidden='true' className='h-14 shrink-0' /> : null}
        </MemoPane>
    )
}
