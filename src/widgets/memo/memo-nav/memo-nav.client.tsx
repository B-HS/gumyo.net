'use client'

import { useQuery } from '@tanstack/react-query'
import {
    Archive,
    FileText,
    Folder,
    Globe,
    Hash,
    House,
    LayoutTemplate,
    LibraryBig,
    ListTodo,
    Pin,
    PinOff,
    Search,
    SlidersHorizontal,
    Star,
    StarOff,
    Table2,
    Trash2,
    Users,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { canLeavePlace } from '@entities/memo/access/page-rights'
import { receivedInvitesQueryOptions } from '@entities/memo/access/access.query'
import { hasTasks, listTasks } from '@entities/memo/database/task-list'
import { listFavorites, listPages } from '@entities/memo/page/page-list'
import { getPageHref } from '@entities/memo/page/page-href'
import {
    countPagesByFolder,
    createFolderRows,
    groupPlacesByParent,
    groupReceivedPlaces,
    isDatabase,
    isNotesFolder,
    listSmartFolders,
    type MemoFolderRow,
} from '@entities/memo/page/page-tree'
import { countTaggedPages, listTags } from '@entities/memo/tag/tag-list'
import { SidebarNavLink } from '@features/app-shell/sidebar-nav-link'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { CreatePlaceMenu } from '@features/memo/create-place-menu/create-place-menu'
import { useMe } from '@features/memo/database/use-me'
import { FolderTree } from '@features/memo/folder-tree/folder-tree'
import { useOpenFolders } from '@features/memo/folder-tree/use-open-folders'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useAddressName } from '@features/memo/pins/use-address-name'
import { usePins } from '@features/memo/pins/use-pins'
import { NavGroup } from '@features/memo/nav-group/nav-group'
import { PageIcon } from '@features/memo/page-icon/page-icon'
import { useSmartCounts } from '@features/memo/smart-folder/use-smart-counts'
import { HOME_PATH, LIBRARY_PATH } from '@shared/memo/constants/site'
import { createListHref, createTagView, isSameView, type MemoListView, type MemoPagesView } from '@shared/memo/lib/memo-route'
import { ShortcutKbd } from '@shared/ui/shortcut-kbd'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'
import { usePageActions } from '@widgets/memo/memo-dialogs/use-page-actions'

type MemoNavProps = {
    /** `null` on the screen of a phone that shows only the folders. */
    view: MemoListView | null
    /** The database that is open, or the one of the row that is open. */
    databaseId: string | null
    /** The screen without a list that is open. */
    screen: 'start' | 'library' | null
    onDialogOpen: (dialog: MemoDialog) => void
}

const TASKS_VIEW: MemoListView = { type: 'tasks' }
const ALL_VIEW: MemoPagesView = { type: 'all' }
const ARCHIVE_VIEW: MemoPagesView = { type: 'archive' }
const PUBLICATIONS_VIEW: MemoPagesView = { type: 'publications' }
const SHARED_VIEW: MemoPagesView = { type: 'shared' }
const TRASH_VIEW: MemoPagesView = { type: 'trash' }
const ALL_TAGS_VIEW: MemoListView = { type: 'tags', names: [], excluded: [], isAny: false }
const TEMPLATES_VIEW: MemoPagesView = { type: 'templates' }
const TAG_LIMIT = 6

export const MemoNav: FC<MemoNavProps> = ({ view, databaseId, screen, onDialogOpen }) => {
    const t = useTranslations('memo')
    const { isCollapsed } = useAppSidebar()
    const { pages, sources } = useMemoState()
    const me = useMe()
    const { isOpen, toggle } = useOpenFolders()
    const { listFolderActions, listDatabaseActions, listSmartFolderActions, listTagActions } = usePageActions(onDialogOpen)
    const getName = usePageName()

    const tags = listTags(pages)
    const smartFolders = listSmartFolders(pages)
    const smartCounts = useSmartCounts(smartFolders)
    const favorites = listFavorites(pages)
    const rows = createFolderRows(groupPlacesByParent(pages), (folderId) => !isCollapsed && isOpen(folderId))
    const archivedCount = listPages(pages, ARCHIVE_VIEW).length
    const receivedRows = createFolderRows(groupReceivedPlaces(pages), (folderId) => !isCollapsed && isOpen(folderId))
    const sharedCount = listPages(pages, SHARED_VIEW).length
    const { data: invites = [] } = useQuery(receivedInvitesQueryOptions())
    const publishedCount = listPages(pages, PUBLICATIONS_VIEW).length
    const isActive = (other: MemoListView) => view !== null && isSameView(view, other)

    const placeCounts = countPagesByFolder(pages)
    const templateCount = listPages(pages, TEMPLATES_VIEW).length
    const { pins, toggle: togglePinned } = usePins()
    const { toggleFavorite } = useMemoCommands()
    const getAddressName = useAddressName()

    /** The narrow sidebar has no room for the arrows of a tree. */
    const renderPlaces = (label: string, places: readonly MemoFolderRow[]) =>
        isCollapsed ? (
            places.map(({ folder }) => (
                <SidebarNavLink
                    key={folder.id}
                    href={getPageHref(folder)}
                    label={getName(folder)}
                    icon={<PageIcon icon={folder.icon} fallback={isDatabase(folder) ? Table2 : Folder} className='size-4' />}
                    isActive={folder.id === databaseId || (databaseId === null && isActive({ type: 'folder', folderId: folder.id }))}
                    linkComponent={MemoLink}
                />
            ))
        ) : (
            <FolderTree
                label={label}
                rows={places}
                counts={placeCounts}
                selectedId={databaseId ?? (view?.type === 'folder' ? view.folderId : null)}
                getName={getName}
                getHref={getPageHref}
                renderMenu={(place, row) => (
                    <ActionContextMenu actions={isDatabase(place) ? listDatabaseActions(place) : listFolderActions(place)}>{row}</ActionContextMenu>
                )}
                canMove={(place) => !isNotesFolder(place) && canLeavePlace(pages, place)}
                onToggle={toggle}
            />
        )

    const shownPins = pins.flatMap((href) => {
        const label = getAddressName(href)
        return label === null ? [] : [{ href, label }]
    })

    return (
        <nav aria-label={t('menuLabel')} data-slot='memo-nav' className='flex shrink-0 grow flex-col'>
            <NavGroup>
                <SidebarNavLink
                    onPress={() => onDialogOpen({ type: 'search' })}
                    label={t('search')}
                    icon={<Search />}
                    trailing={<ShortcutKbd shortcutKey='K' />}
                />
                <SidebarNavLink href={HOME_PATH} label={t('home.title')} icon={<House />} isActive={screen === 'start'} linkComponent={MemoLink} />
                <SidebarNavLink
                    href={createListHref(ALL_VIEW)}
                    label={t('allMemos')}
                    icon={<FileText />}
                    trailing={listPages(pages, ALL_VIEW).length}
                    isActive={isActive(ALL_VIEW)}
                    linkComponent={MemoLink}
                />
                <SidebarNavLink
                    href={LIBRARY_PATH}
                    label={t('library.title')}
                    icon={<LibraryBig />}
                    isActive={screen === 'library'}
                    linkComponent={MemoLink}
                />
                {hasTasks(pages, sources) ? (
                    <SidebarNavLink
                        href={createListHref(TASKS_VIEW)}
                        label={t('tasks')}
                        icon={<ListTodo />}
                        trailing={listTasks(pages, sources, me).length}
                        isActive={isActive(TASKS_VIEW)}
                        linkComponent={MemoLink}
                    />
                ) : null}
            </NavGroup>
            {favorites.length + shownPins.length > 0 ? (
                <NavGroup label={t('favorites')} isLabelHidden={isCollapsed}>
                    {favorites.map((page) => (
                        <ActionContextMenu
                            key={page.id}
                            actions={[{ key: 'favorite', label: t('favoriteRemove'), icon: <StarOff />, onSelect: () => toggleFavorite(page) }]}>
                            <div>
                                <SidebarNavLink
                                    href={getPageHref(page)}
                                    label={getName(page)}
                                    icon={<PageIcon icon={page.icon} fallback={Star} className='size-4' />}
                                    linkComponent={MemoLink}
                                />
                            </div>
                        </ActionContextMenu>
                    ))}
                    {shownPins.map(({ href, label }) => (
                        <ActionContextMenu
                            key={href}
                            actions={[{ key: 'unpin', label: t('pinView.take'), icon: <PinOff />, onSelect: () => void togglePinned(href) }]}>
                            <div>
                                <SidebarNavLink href={href} label={label} icon={<Pin />} linkComponent={MemoLink} />
                            </div>
                        </ActionContextMenu>
                    ))}
                </NavGroup>
            ) : null}
            <NavGroup
                label={t('folders')}
                isLabelHidden={isCollapsed}
                end={
                    <CreatePlaceMenu
                        onFolderCreate={() => onDialogOpen({ type: 'create-folder', parentId: null })}
                        onDatabaseCreate={() => onDialogOpen({ type: 'create-database', parentId: null })}
                    />
                }>
                {renderPlaces(t('folders'), rows)}
            </NavGroup>
            {smartFolders.length > 0 ? (
                <NavGroup label={t('smartFolders')} isLabelHidden={isCollapsed}>
                    {smartFolders.map((folder, index) => (
                        <ActionContextMenu key={folder.id} actions={listSmartFolderActions(folder)}>
                            <div>
                                <SidebarNavLink
                                    href={getPageHref(folder)}
                                    label={getName(folder)}
                                    icon={<PageIcon icon={folder.icon} fallback={SlidersHorizontal} className='size-4' />}
                                    trailing={smartCounts[index]}
                                    isActive={isActive({ type: 'folder', folderId: folder.id })}
                                    linkComponent={MemoLink}
                                />
                            </div>
                        </ActionContextMenu>
                    ))}
                </NavGroup>
            ) : null}
            {tags.length > 0 ? (
                <NavGroup label={t('tags')} isLabelHidden={isCollapsed}>
                    {tags.slice(0, TAG_LIMIT).map(({ name, count }) => (
                        <ActionContextMenu key={name} actions={listTagActions(name)}>
                            <div>
                                <SidebarNavLink
                                    href={createListHref(createTagView(name))}
                                    label={name}
                                    icon={<Hash />}
                                    trailing={count}
                                    isActive={isActive(createTagView(name))}
                                    linkComponent={MemoLink}
                                />
                            </div>
                        </ActionContextMenu>
                    ))}
                    <SidebarNavLink
                        href={createListHref(ALL_TAGS_VIEW)}
                        label={t('allTags')}
                        icon={<Hash />}
                        trailing={countTaggedPages(pages)}
                        isActive={isActive(ALL_TAGS_VIEW)}
                        linkComponent={MemoLink}
                    />
                </NavGroup>
            ) : null}
            {sharedCount + invites.length > 0 ? (
                <NavGroup label={t('share.nav')} isLabelHidden={isCollapsed}>
                    <SidebarNavLink
                        href={createListHref(SHARED_VIEW)}
                        label={t('shared')}
                        icon={<Users />}
                        trailing={sharedCount + invites.length}
                        isActive={isActive(SHARED_VIEW)}
                        linkComponent={MemoLink}
                    />
                    {receivedRows.length > 0 ? renderPlaces(t('share.receivedFolders'), receivedRows) : null}
                </NavGroup>
            ) : null}
            <NavGroup>
                {templateCount > 0 ? (
                    <SidebarNavLink
                        href={createListHref(TEMPLATES_VIEW)}
                        label={t('templates')}
                        icon={<LayoutTemplate />}
                        trailing={templateCount}
                        isActive={isActive(TEMPLATES_VIEW)}
                        linkComponent={MemoLink}
                    />
                ) : null}
                {publishedCount > 0 ? (
                    <SidebarNavLink
                        href={createListHref(PUBLICATIONS_VIEW)}
                        label={t('publications')}
                        icon={<Globe />}
                        trailing={publishedCount}
                        isActive={isActive(PUBLICATIONS_VIEW)}
                        linkComponent={MemoLink}
                    />
                ) : null}
                {archivedCount > 0 ? (
                    <SidebarNavLink
                        href={createListHref(ARCHIVE_VIEW)}
                        label={t('archive')}
                        icon={<Archive />}
                        trailing={archivedCount}
                        isActive={isActive(ARCHIVE_VIEW)}
                        linkComponent={MemoLink}
                    />
                ) : null}
                <SidebarNavLink
                    href={createListHref(TRASH_VIEW)}
                    label={t('trash')}
                    icon={<Trash2 />}
                    trailing={listPages(pages, TRASH_VIEW).length}
                    isActive={isActive(TRASH_VIEW)}
                    linkComponent={MemoLink}
                />
            </NavGroup>
        </nav>
    )
}
