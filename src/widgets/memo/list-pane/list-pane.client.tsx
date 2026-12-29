'use client'

import { Ellipsis, FileText, Hash, SquarePen, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { groupPagesByDate, limitSections, listPages } from '@entities/memo/page/page-list'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isFolder, isListed } from '@entities/memo/page/page-tree'
import { listTags } from '@entities/memo/tag/tag-list'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { MemoListRow } from '@features/memo/memo-list-row/memo-list-row'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { TagFilter } from '@features/memo/tag-filter/tag-filter'
import { useTagsTitle } from '@features/memo/tag-filter/use-tags-title'
import { useLoadMoreSentinel } from '@shared/hooks/use-load-more-sentinel'
import { useToday } from '@shared/hooks/use-today'
import { APP_PATH } from '@shared/memo/constants/site'
import { createListHref, createPageHref, type MemoListView } from '@shared/memo/lib/memo-route'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { SectionBar } from '@shared/ui/section-bar'
import { ConnectionStatus } from '@widgets/memo/list-pane/connection-status'
import { useSectionTitle } from '@widgets/memo/list-pane/use-section-title'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'
import { usePageActions } from '@widgets/memo/memo-dialogs/use-page-actions'

type ListPaneProps = { view: MemoListView; selectedId: string | null; onDialogOpen: (dialog: MemoDialog) => void }

const ROWS_STEP = 60
const SKELETON_COUNT = 8

/** The memos of a folder, of all folders or of the trash. Give it the list as `key`, so that a new one starts at its top. */
export const ListPane: FC<ListPaneProps> = ({ view, selectedId, onDialogOpen }) => {
    const [limit, setLimit] = useState(ROWS_STEP)
    const [swipedId, setSwipedId] = useState<string | null>(null)

    const t = useTranslations('memo')
    const { status, isComplete, connection, pages } = useMemoState()
    const store = useMemoStore()
    const { createMemo } = useMemoCommands()
    const { listMemoActions, listFolderActions, listTrashActions } = usePageActions(onDialogOpen)
    const getName = usePageName()
    const getSectionTitle = useSectionTitle()
    const getTagsTitle = useTagsTitle()
    const today = useToday() ?? ''

    const isTrash = view.type === 'trash'
    const found = view.type === 'folder' ? pages.get(view.folderId) : undefined
    const folder = found !== undefined && isFolder(found) && isListed(found) ? found : null
    const isUnknownFolder = view.type === 'folder' && folder === null
    const memos = listPages(pages, view)
    const hasMore = memos.length > limit
    const sentinelRef = useLoadMoreSentinel({ isEnabled: hasMore, onLoadMore: () => setLimit(limit + ROWS_STEP) })
    const title = {
        all: t('allMemos'),
        trash: t('trash'),
        folder: folder ? getName(folder) : t('folders'),
        tags: view.type === 'tags' ? getTagsTitle(view) : '',
    }[view.type]

    const handleCreate = () => openHref(createPageHref(createMemo(folder?.id ?? null), view))

    const getPreview = (page: MemoPage) => {
        if (!isFolder(page)) return page.snippet || t('bodyEmpty')
        return t('countMemo', { count: [...pages.values()].filter(({ kind, trashRootId }) => kind === 'page' && trashRootId === page.id).length })
    }

    const renderRow = (page: MemoPage) => (
        <MemoListRow
            key={page.id}
            page={page}
            href={createPageHref(page.id, view)}
            title={getName(page)}
            preview={getPreview(page)}
            time={page.trashedAt ?? page.updatedAt}
            today={today}
            isSelected={page.id === selectedId}
            isSwipeOpen={page.id === swipedId}
            actions={isTrash ? listTrashActions(page) : listMemoActions(page)}
            onSwipeOpenChange={(isOpen) => setSwipedId(isOpen ? page.id : null)}
        />
    )

    const renderContent = () => {
        if (status === 'loading' || (isUnknownFolder && !isComplete && status !== 'failed'))
            return <ListSkeleton label={t('listLabel')} variant='double' count={SKELETON_COUNT} />
        if (status === 'failed')
            return <LoadError title={t('loadFailedTitle')} description={t('loadFailedDescription')} retryLabel={t('retry')} onRetry={store.sync} />
        if (isUnknownFolder) return <EmptyState title={t('folderUnknownTitle')} description={t('folderUnknownDescription')} icon={<FileText />} />
        if (memos.length === 0 && isTrash)
            return <EmptyState title={t('trashEmptyTitle')} description={t('trashEmptyDescription')} icon={<Trash2 />} />
        if (memos.length === 0 && view.type === 'tags')
            return <EmptyState title={t('tagEmptyTitle')} description={t('tagEmptyDescription')} icon={<Hash />} />
        if (memos.length === 0) return <EmptyState title={t('emptyTitle')} description={t('emptyDescription')} icon={<FileText />} />
        if (isTrash) return <ul>{memos.slice(0, limit).map(renderRow)}</ul>

        const sections = groupPagesByDate(memos, today)
        return limitSections(sections, limit).map(({ key, pages: shown }) => (
            <section key={key} aria-label={getSectionTitle(key)}>
                <SectionBar
                    title={getSectionTitle(key)}
                    headingTag='h3'
                    count={sections.find((section) => section.key === key)?.pages.length ?? shown.length}
                />
                <ul>{shown.map(renderRow)}</ul>
            </section>
        ))
    }

    return (
        <MemoPane
            label={t('listLabel')}
            title={title}
            lead={
                <div className='flex shrink-0 items-stretch md:hidden'>
                    <PageBarBack variant='icon' href={APP_PATH} label={t('backToFolders')} linkComponent={MemoLink} />
                </div>
            }
            end={
                folder ? (
                    <ActionMenu
                        trigger={
                            <BarIconButton label={t('folderActions')}>
                                <Ellipsis aria-hidden='true' />
                            </BarIconButton>
                        }
                        items={listFolderActions(folder)}
                    />
                ) : null
            }
            status={
                connection === 'online' ? (
                    <span className='truncate text-2xs leading-normal text-muted-foreground tabular-nums'>
                        {status === 'ready' ? t(isTrash ? 'countItem' : 'countMemo', { count: memos.length }) : null}
                    </span>
                ) : (
                    <ConnectionStatus />
                )
            }
            actions={
                isTrash || isUnknownFolder ? null : (
                    <BarButton
                        tone='primary'
                        line='none'
                        label={t('createMemo')}
                        icon={<SquarePen />}
                        className='max-md:min-w-28'
                        onClick={handleCreate}
                    />
                )
            }>
            {view.type === 'tags' && status === 'ready' ? (
                <TagFilter view={view} tags={listTags(pages)} onChange={(next) => openHref(createListHref(next), 'replaceState')} />
            ) : null}
            {renderContent()}
            {hasMore ? <div ref={sentinelRef} aria-hidden='true' className='h-14 shrink-0' /> : null}
        </MemoPane>
    )
}
