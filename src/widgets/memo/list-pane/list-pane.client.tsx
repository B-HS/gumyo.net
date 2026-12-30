'use client'

import {
    Archive,
    ChevronDown,
    Ellipsis,
    FileText,
    Globe,
    Hash,
    LayoutTemplate,
    ListChecks,
    Pin,
    PinOff,
    SlidersHorizontal,
    SquarePen,
    Trash2,
    Users,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { canEdit, canLeavePlace, canTakePages, getRole } from '@entities/memo/access/page-rights'
import { countExpired, groupPages, limitSections, listPages } from '@entities/memo/page/page-list'
import { getListOrder, getSortedTime, isGallery, sortPages } from '@entities/memo/page/page-order'
import { hasNews } from '@entities/memo/page/page-news'
import { useMe } from '@features/memo/database/use-me'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { getPageHref } from '@entities/memo/page/page-href'
import { isDatabase, isListed, isSmartFolder, isWithinFolder } from '@entities/memo/page/page-tree'
import { createTagsFilter } from '@entities/memo/tag/tag-filter'
import { listTags } from '@entities/memo/tag/tag-list'
import { ReceivedInvites } from '@features/memo/access/received-invites'
import { useAccessText } from '@features/memo/access/use-access-text'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { useMemoTemplates } from '@features/memo/memo-commands/use-memo-templates'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { MemoListCard } from '@features/memo/memo-list-row/memo-list-card'
import { MemoListRow } from '@features/memo/memo-list-row/memo-list-row'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { usePins } from '@features/memo/pins/use-pins'
import { useSmartPages } from '@features/memo/smart-folder/use-smart-pages'
import { TagFilter } from '@features/memo/tag-filter/tag-filter'
import { useTagsTitle } from '@features/memo/tag-filter/use-tags-title'
import { useLoadMoreSentinel } from '@shared/hooks/use-load-more-sentinel'
import { useToday } from '@shared/hooks/use-today'
import { countDaysBetweenDateOnly, toDateOnly } from '@shared/lib/date-only'
import { APP_PATH } from '@shared/memo/constants/site'
import { createListHref, createPageHref, type MemoPagesView } from '@shared/memo/lib/memo-route'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { SectionBar } from '@shared/ui/section-bar'
import { ChoiceBar } from '@widgets/memo/list-pane/choice-bar.client'
import { ConnectionStatus } from '@widgets/memo/list-pane/connection-status'
import { ListOrderMenu } from '@widgets/memo/list-pane/list-order-menu'
import { useRowChoice } from '@widgets/memo/list-pane/use-row-choice'
import { useSectionTitle } from '@widgets/memo/list-pane/use-section-title'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'
import { usePageActions } from '@widgets/memo/memo-dialogs/use-page-actions'

type ListPaneProps = { view: MemoPagesView; selectedId: string | null; onDialogOpen: (dialog: MemoDialog) => void }

const ROWS_STEP = 60
const SKELETON_COUNT = 8

/** The memos of a folder or a smart folder, of some tags, of all folders or of the trash. Give it the list as `key`, so that a new one starts at its top. */
export const ListPane: FC<ListPaneProps> = ({ view, selectedId, onDialogOpen }) => {
    const [limit, setLimit] = useState(ROWS_STEP)
    const [swipedId, setSwipedId] = useState<string | null>(null)

    const t = useTranslations('memo')
    const { status, isComplete, connection, pages, settings } = useMemoState()
    const store = useMemoStore()
    const { createMemo } = useMemoCommands()
    const {
        createPublishAction,
        listShareActions,
        listGoingActions,
        listDatabaseActions,
        listMemoActions,
        listFolderActions,
        listSmartFolderActions,
        listOpenActions,
        listRowMenuActions,
        listTemplateActions,
        listTrashActions,
        listArchiveActions,
    } = usePageActions(onDialogOpen)
    const { describeRole } = useAccessText()
    const { templates, createFrom, createTemplate } = useMemoTemplates()
    const { isPinned, toggle: togglePinned } = usePins()
    const getName = usePageName()
    const me = useMe()
    const getSectionTitle = useSectionTitle()
    const getTagsTitle = useTagsTitle()
    const today = useToday() ?? ''

    const isTrash = view.type === 'trash'
    const isArchive = view.type === 'archive'
    const isPublications = view.type === 'publications'
    const isShared = view.type === 'shared'
    const isTemplates = view.type === 'templates'
    /** Lists of what was put away, published or shared have no order to choose and nothing to write into. */
    const isAside = isTrash || isArchive || isPublications || isShared
    const found = view.type === 'folder' ? pages.get(view.folderId) : undefined
    const folder = found !== undefined && found.kind !== 'page' && !isDatabase(found) && isListed(found) ? found : null
    const isUnknownFolder = view.type === 'folder' && folder === null
    const isSmart = folder !== null && isSmartFolder(folder)
    const smart = useSmartPages(folder?.filter ?? null)
    const order = getListOrder(folder, settings)
    const memos = isAside ? listPages(pages, view) : sortPages(isSmart ? smart.pages : listPages(pages, view), order.sort, getName)
    const expiredCount = countExpired(pages)
    const sections = groupPages(memos, today, order)
    const { isChoosing, chosen, start, startRange, toggle, chooseAll, finish } = useRowChoice(sections.flatMap((section) => section.pages))
    const hasMore = memos.length > limit
    const sentinelRef = useLoadMoreSentinel({ isEnabled: hasMore, onLoadMore: () => setLimit(limit + ROWS_STEP) })
    const title = {
        all: t('allMemos'),
        archive: t('archive'),
        publications: t('publications'),
        shared: t('shared'),
        trash: t('trash'),
        templates: t('templates'),
        folder: folder ? getName(folder) : t('folders'),
        tags: view.type === 'tags' ? getTagsTitle(view) : '',
    }[view.type]

    const createHere = () =>
        isSmart ? openHref(createPageHref(createMemo(null), { type: 'all' })) : openHref(createPageHref(createMemo(folder?.id ?? null), view))

    const handleCreate = () => (isTemplates ? openHref(createPageHref(createTemplate(), view)) : createHere())

    const viewHref = createListHref(view)
    const pinAction = {
        key: 'pin-view',
        label: t(isPinned(viewHref) ? 'pinView.take' : 'pinView.put'),
        icon: isPinned(viewHref) ? <PinOff /> : <Pin />,
        onSelect: () => void togglePinned(viewHref),
    }

    const menuLabel = isSmart ? 'smartFolderActions' : 'folderActions'
    const chooseAction = { key: 'choose', label: t('choice.start'), icon: <ListChecks />, onSelect: start }

    const listOwnActions = () => {
        if (folder !== null) return isSmart ? listSmartFolderActions(folder) : listFolderActions(folder)
        if (view.type !== 'tags' || view.names.length + view.excluded.length === 0) return []
        return [
            {
                key: 'save',
                label: t('smartFolderSave'),
                icon: <SlidersHorizontal />,
                onSelect: () => onDialogOpen({ type: 'smart-folder', folder: null, draft: { name: title, filter: createTagsFilter(view) } }),
            },
        ]
    }

    const listActions = () => {
        if (isTemplates) return []
        return [...(memos.length === 0 ? [] : [chooseAction]), pinAction, ...listOwnActions()]
    }

    /** A row that is chosen takes the others along. */
    const listMovedIds = (page: MemoPage) => {
        if (isAside || !canLeavePlace(pages, page)) return []
        return chosen.includes(page) ? chosen.map(({ id }) => id) : [page.id]
    }

    const getPreview = (page: MemoPage) => {
        if (page.encryption !== null) return t('lock.preview')
        if (isShared)
            return page.share === null ? t('share.isShared') : `${t('share.isOf', { name: page.share.owner.name })} · ${describeRole(getRole(page))}`
        if (page.kind === 'page') return page.snippet || t('bodyEmpty')
        if (isSmartFolder(page)) return t('smartFolders')
        if (isPublications) return t('countMemo', { count: listPages(pages, { type: 'folder', folderId: page.id }).length })
        const isPutAwayWith = (other: MemoPage) =>
            isTrash ? other.trashRootId === page.id : other.archivedAt === page.archivedAt && isWithinFolder(pages, other, page.id)
        const count = [...pages.values()].filter((other) => other.kind === 'page' && isPutAwayWith(other)).length
        return isDatabase(page) ? t('database.rowCount', { count }) : t('countMemo', { count })
    }

    const getDescription = (page: MemoPage) => {
        if (!isTrash || page.expiresAt === null) return getPreview(page)
        const days = today === '' ? 0 : countDaysBetweenDateOnly(today, toDateOnly(new Date(page.expiresAt)))
        return `${t('trashDaysLeft', { count: days })} · ${getPreview(page)}`
    }

    const listRowActions = (page: MemoPage) => {
        if (isTrash) return listTrashActions(page)
        if (isPublications) return [createPublishAction(page)]
        if (isShared) return [...listShareActions(page), ...listGoingActions(page)]
        if (isTemplates) return listTemplateActions(page)
        return isArchive ? listArchiveActions(page) : listMemoActions(page)
    }

    const listMenuActions = (page: MemoPage) => {
        if (isTemplates) return listTemplateActions(page)
        if (!isAside) return [...listOpenActions(page), ...listRowMenuActions(page)]
        if (!isShared) return undefined
        if (page.kind === 'page') return [...listOpenActions(page), ...listRowMenuActions(page)]
        return isDatabase(page) ? listDatabaseActions(page) : listFolderActions(page)
    }

    /** What was put away with its content cannot be opened there. */
    const getRowHref = (page: MemoPage) => {
        if (page.kind === 'page') return createPageHref(page.id, view)
        return isTrash || isArchive ? null : getPageHref(page)
    }

    const createRowProps = (page: MemoPage) => ({
        page,
        href: getRowHref(page),
        title: getName(page),
        preview: getDescription(page),
        time: page.trashedAt ?? (isArchive ? page.archivedAt : null) ?? getSortedTime(page, order.sort),
        today,
        isSelected: page.id === selectedId,
        hasNews: page.id !== selectedId && hasNews(page, me),
        choice: isChoosing ? { isChosen: chosen.includes(page), onToggle: (isRange: boolean) => toggle(page.id, isRange) } : undefined,
        movedIds: listMovedIds(page),
    })

    const renderCard = (page: MemoPage) => <MemoListCard key={page.id} {...createRowProps(page)} menuActions={listMenuActions(page) ?? []} />

    const renderRow = (page: MemoPage) => (
        <MemoListRow
            key={page.id}
            {...createRowProps(page)}
            isSwipeOpen={page.id === swipedId}
            actions={listRowActions(page)}
            menuActions={listMenuActions(page)}
            onRangeStart={isAside ? undefined : () => startRange(selectedId, page.id)}
            onSwipeOpenChange={(isOpen) => setSwipedId(isOpen ? page.id : null)}
        />
    )

    const hasCards = !isAside && isGallery(folder, settings)
    const renderList = (shown: readonly MemoPage[]) =>
        hasCards ? <ul className='grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]'>{shown.map(renderCard)}</ul> : <ul>{shown.map(renderRow)}</ul>

    const renderContent = () => {
        if (status === 'loading' || (isUnknownFolder && !isComplete && status !== 'failed'))
            return <ListSkeleton label={t('listLabel')} variant='double' count={SKELETON_COUNT} />
        if (status === 'failed')
            return <LoadError title={t('loadFailedTitle')} description={t('loadFailedDescription')} retryLabel={t('retry')} onRetry={store.sync} />
        if (isUnknownFolder) return <EmptyState title={t('folderUnknownTitle')} description={t('folderUnknownDescription')} icon={<FileText />} />
        if (isSmart && smart.status === 'loading') return <ListSkeleton label={t('listLabel')} variant='double' count={SKELETON_COUNT} />
        if (isSmart && smart.status === 'failed')
            return <EmptyState title={t('smartFolderFailedTitle')} description={t('smartFolderFailedDescription')} icon={<SlidersHorizontal />} />
        if (memos.length === 0 && isSmart)
            return <EmptyState title={t('smartFolderEmptyTitle')} description={t('smartFolderEmptyDescription')} icon={<SlidersHorizontal />} />
        if (memos.length === 0 && isTrash)
            return <EmptyState title={t('trashEmptyTitle')} description={t('trashEmptyDescription')} icon={<Trash2 />} />
        if (memos.length === 0 && isArchive)
            return <EmptyState title={t('archiveEmptyTitle')} description={t('archiveEmptyDescription')} icon={<Archive />} />
        if (memos.length === 0 && isPublications)
            return <EmptyState title={t('publicationsEmptyTitle')} description={t('publicationsEmptyDescription')} icon={<Globe />} />
        if (memos.length === 0 && isShared)
            return <EmptyState title={t('share.emptyTitle')} description={t('share.emptyDescription')} icon={<Users />} />
        if (memos.length === 0 && isTemplates)
            return <EmptyState title={t('template.emptyTitle')} description={t('template.emptyDescription')} icon={<LayoutTemplate />} />
        if (memos.length === 0 && view.type === 'tags')
            return <EmptyState title={t('tagEmptyTitle')} description={t('tagEmptyDescription')} icon={<Hash />} />
        if (memos.length === 0) return <EmptyState title={t('emptyTitle')} description={t('emptyDescription')} icon={<FileText />} />
        if (isAside) return <ul>{memos.slice(0, limit).map(renderRow)}</ul>

        if (sections.length === 1 && sections[0]?.key === 'others') return renderList(memos.slice(0, limit))
        return limitSections(sections, limit).map(({ key, pages: shown }) => (
            <section key={key} aria-label={getSectionTitle(key)}>
                <SectionBar
                    title={getSectionTitle(key)}
                    headingTag='h3'
                    count={sections.find((section) => section.key === key)?.pages.length ?? shown.length}
                />
                {renderList(shown)}
            </section>
        ))
    }

    const renderBarAction = () => {
        if (isArchive || isPublications || isShared || isUnknownFolder || (folder !== null && !canTakePages(folder))) return null
        if (isTrash)
            return memos.length + expiredCount === 0 ? null : (
                <BarButton label={t('trashEmptying')} icon={<Trash2 />} onClick={() => onDialogOpen({ type: 'empty-trash' })} />
            )
        return (
            <>
                {isTemplates || isSmart ? null : (
                    <ActionMenu
                        side='top'
                        label={t('template.choose')}
                        trigger={
                            <BarIconButton label={t('template.choose')}>
                                <ChevronDown aria-hidden='true' className='rotate-180' />
                            </BarIconButton>
                        }
                        items={templates.map((template) => ({
                            key: template.id,
                            label: getName(template),
                            icon: <LayoutTemplate />,
                            onSelect: () => void createFrom(template, folder?.id ?? null, view),
                        }))}
                    />
                )}
                <BarButton
                    tone='primary'
                    line='none'
                    label={t(isTemplates ? 'template.create' : 'createMemo')}
                    icon={<SquarePen />}
                    className='max-md:min-w-28'
                    onClick={handleCreate}
                />
            </>
        )
    }

    const renderEnd = () => {
        if (isAside || isUnknownFolder) return null
        if (isChoosing) return <BarButton label={t('choice.finish')} onClick={finish} />
        return (
            <>
                {folder === null || canEdit(folder) ? <ListOrderMenu folder={folder} /> : null}
                <ActionMenu
                    trigger={
                        <BarIconButton label={t(menuLabel)}>
                            <Ellipsis aria-hidden='true' />
                        </BarIconButton>
                    }
                    items={listActions()}
                />
            </>
        )
    }

    const renderStatus = () => {
        if (isChoosing)
            return (
                <label className='flex min-w-0 cursor-pointer items-center gap-2'>
                    <Checkbox
                        aria-label={t('choice.all')}
                        checked={chosen.length > 0 && chosen.length < memos.length ? 'indeterminate' : chosen.length > 0}
                        onCheckedChange={(isOn) => chooseAll(isOn === true)}
                    />
                    <span role='status' className='truncate text-2xs leading-normal text-muted-foreground tabular-nums'>
                        {t('choice.chosen', { count: chosen.length })}
                    </span>
                </label>
            )
        if (connection !== 'online') return <ConnectionStatus />
        return (
            <span className='truncate text-2xs leading-normal text-muted-foreground tabular-nums'>
                {status === 'ready' ? t(isAside ? 'countItem' : 'countMemo', { count: memos.length }) : null}
            </span>
        )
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
            end={renderEnd()}
            status={renderStatus()}
            actions={isChoosing ? <ChoiceBar chosen={chosen} onDialogOpen={onDialogOpen} /> : renderBarAction()}>
            {view.type === 'tags' && status === 'ready' ? (
                <TagFilter view={view} tags={listTags(pages)} onChange={(next) => openHref(createListHref(next), 'replaceState')} />
            ) : null}
            {isTrash && expiredCount > 0 ? (
                <p className='border-b border-border bg-muted/30 px-3.5 py-2.5 text-2xs leading-4 text-muted-foreground'>
                    {t('trashExpired', { count: expiredCount })}
                </p>
            ) : null}
            {isShared ? <ReceivedInvites onOpen={(invite) => onDialogOpen({ type: 'accept-invite', invite })} /> : null}
            {renderContent()}
            {hasMore ? <div ref={sentinelRef} aria-hidden='true' className='h-14 shrink-0' /> : null}
        </MemoPane>
    )
}
