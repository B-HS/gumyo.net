'use client'

import { useQuery } from '@tanstack/react-query'
import {
    Archive,
    Bell,
    CalendarDays,
    FileText,
    Folder,
    FolderPlus,
    Globe,
    Hash,
    House,
    LayoutTemplate,
    LibraryBig,
    ListTodo,
    Paperclip,
    Pin,
    PinOff,
    Search,
    SlidersHorizontal,
    Sparkles,
    Star,
    Table2,
    Trash2,
    Users,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { canLeavePlace } from '@entities/memo/access/page-rights'
import { receivedInvitesQueryOptions } from '@entities/memo/access/access.query'
import { hasTasks, listTasks } from '@entities/memo/database/task-list'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@sharpening/core/components/tabs'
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
import { useMe } from '@features/memo/database/use-me'
import { FolderTree } from '@features/memo/folder-tree/folder-tree'
import { useOpenFolders } from '@features/memo/folder-tree/use-open-folders'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useAddressName } from '@features/memo/pins/use-address-name'
import { usePins } from '@features/memo/pins/use-pins'
import { useRecentPages } from '@features/memo/memo-store/use-recent-pages'
import { NavGroup } from '@features/memo/nav-group/nav-group'
import { PageIcon } from '@features/memo/page-icon/page-icon'
import { useUnreadCount } from '@features/memo/notification/use-unread-count'
import { useSmartCounts } from '@features/memo/smart-folder/use-smart-counts'
import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { NAV_TAB_KEY } from '@shared/memo/constants/device-key'
import { ASK_PATH, HOME_PATH, LIBRARY_PATH } from '@shared/memo/constants/site'
import { createListHref, createTagView, isSameView, type MemoListView, type MemoPagesView } from '@shared/memo/lib/memo-route'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ShortcutKbd } from '@shared/ui/shortcut-kbd'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'
import { usePageActions } from '@widgets/memo/memo-dialogs/use-page-actions'

type MemoNavProps = {
    /** `null` on the screen of a phone that shows only the folders. */
    view: MemoListView | null
    /** The database that is open, or the one of the row that is open. */
    databaseId: string | null
    /** The screen without a list that is open. */
    screen: 'start' | 'library' | 'asks' | null
    onDialogOpen: (dialog: MemoDialog) => void
}

const FILES_VIEW: MemoListView = { type: 'files', kind: null }
const CALENDAR_VIEW: MemoListView = { type: 'calendar', day: null, event: null }
const TASKS_VIEW: MemoListView = { type: 'tasks' }
const INBOX_VIEW: MemoListView = { type: 'inbox' }
const ALL_VIEW: MemoPagesView = { type: 'all' }
const ARCHIVE_VIEW: MemoPagesView = { type: 'archive' }
const PUBLICATIONS_VIEW: MemoPagesView = { type: 'publications' }
const SHARED_VIEW: MemoPagesView = { type: 'shared' }
const TRASH_VIEW: MemoPagesView = { type: 'trash' }
const ALL_TAGS_VIEW: MemoListView = { type: 'tags', names: [], excluded: [], isAny: false }
const TEMPLATES_VIEW: MemoPagesView = { type: 'templates' }
const TAG_LIMIT = 6
const TABS = ['places', 'shortcuts', 'recent'] as const
const RECENT_LIMIT = 20

export const MemoNav: FC<MemoNavProps> = ({ view, databaseId, screen, onDialogOpen }) => {
    const t = useTranslations('memo')
    const { isCollapsed } = useAppSidebar()
    const { pages, sources } = useMemoState()
    const me = useMe()
    const unreadCount = useUnreadCount()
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
    const recent = useRecentPages()
    const { pins, toggle: togglePinned } = usePins()
    const getAddressName = useAddressName()
    const storedTab = useStoredValue(NAV_TAB_KEY)
    /** The narrow sidebar has no room for the names of tabs. */
    const tab = isCollapsed ? 'places' : (TABS.find((name) => name === storedTab) ?? 'places')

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

    const renderHint = (hint: string) => <p className='px-3.5 py-3 text-2xs leading-normal text-muted-foreground'>{hint}</p>

    const renderPins = () =>
        shownPins.length > 0 ? (
            <NavGroup label={t('nav.pinned')} isLabelHidden={isCollapsed}>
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
        ) : null

    const renderFavorites = () =>
        favorites.length > 0 ? (
            <NavGroup label={t('favorites')} isLabelHidden={isCollapsed}>
                {favorites.map((page) => (
                    <SidebarNavLink
                        key={page.id}
                        href={getPageHref(page)}
                        label={getName(page)}
                        icon={<PageIcon icon={page.icon} fallback={Star} className='size-4' />}
                        linkComponent={MemoLink}
                    />
                ))}
            </NavGroup>
        ) : null

    const renderAllPlaces = () => (
        <>
            {renderPins()}
            {renderFavorites()}
            <NavGroup
                label={t('folders')}
                isLabelHidden={isCollapsed}
                end={
                    <>
                        <BarIconButton
                            label={t('database.create')}
                            line='none'
                            onClick={() => onDialogOpen({ type: 'create-database', parentId: null })}>
                            <Table2 aria-hidden='true' />
                        </BarIconButton>
                        <BarIconButton label={t('createFolder')} line='none' onClick={() => onDialogOpen({ type: 'create-folder', parentId: null })}>
                            <FolderPlus aria-hidden='true' />
                        </BarIconButton>
                    </>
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
        </>
    )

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
                    href={ASK_PATH}
                    label={t('ask')}
                    icon={<Sparkles />}
                    trailing={<ShortcutKbd shortcutKey='J' />}
                    isActive={screen === 'asks'}
                    linkComponent={MemoLink}
                />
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
                <SidebarNavLink
                    href={createListHref(CALENDAR_VIEW)}
                    label={t('calendar')}
                    icon={<CalendarDays />}
                    isActive={view?.type === 'calendar'}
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
                <SidebarNavLink
                    href={createListHref(INBOX_VIEW)}
                    label={t('inbox')}
                    icon={<Bell />}
                    trailing={unreadCount === 0 ? undefined : unreadCount}
                    isActive={isActive(INBOX_VIEW)}
                    linkComponent={MemoLink}
                />
                <SidebarNavLink
                    href={createListHref(FILES_VIEW)}
                    label={t('files')}
                    icon={<Paperclip />}
                    isActive={view?.type === 'files'}
                    linkComponent={MemoLink}
                />
            </NavGroup>
            {isCollapsed ? (
                renderAllPlaces()
            ) : (
                <Tabs value={tab} onValueChange={(next) => writeStoredValue(NAV_TAB_KEY, next)}>
                    <TabsList variant='fitted' aria-label={t('nav.tabs')} className='border-sidebar-border'>
                        {TABS.map((name) => (
                            <TabsTrigger key={name} value={name} className='px-2'>
                                {t(`nav.${name}`)}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                    <TabsContent value='places' className='outline-none'>
                        {renderAllPlaces()}
                    </TabsContent>
                    <TabsContent value='shortcuts' className='outline-none'>
                        {shownPins.length + favorites.length === 0 ? renderHint(t('nav.shortcutsEmpty')) : null}
                        {renderPins()}
                        {renderFavorites()}
                    </TabsContent>
                    <TabsContent value='recent' className='outline-none'>
                        {recent.length === 0 ? renderHint(t('nav.recentEmpty')) : null}
                        {recent.slice(0, RECENT_LIMIT).map((page) => (
                            <SidebarNavLink
                                key={page.id}
                                href={getPageHref(page)}
                                label={getName(page)}
                                icon={<PageIcon icon={page.icon} fallback={isDatabase(page) ? Table2 : FileText} className='size-4' />}
                                linkComponent={MemoLink}
                            />
                        ))}
                    </TabsContent>
                </Tabs>
            )}
        </nav>
    )
}
