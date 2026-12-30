'use client'

import { useQuery } from '@tanstack/react-query'
import type { Editor } from '@tiptap/core'
import { SquarePen } from 'lucide-react'
import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { useSearchParams } from 'next/navigation'
import { type FC, useEffect, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { sessionQueryOptions } from '@entities/auth/session.query'
import type { SessionUser } from '@entities/auth/session.schema'
import { useReloadOnViewerChange } from '@entities/auth/use-reload-on-viewer-change'
import type { AskSource } from '@entities/memo/ask/ask.schema'
import type { ThreadPlace } from '@entities/memo/comment/comment.schema'
import { findNewlyShared } from '@entities/memo/access/page-rights'
import { isOwn } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isDatabase } from '@entities/memo/page/page-tree'
import { AppShell } from '@features/app-shell/app-shell'
import type { QuotedPart } from '@features/memo/ask/quoted-part'
import { useOpenThreads } from '@features/memo/comment/use-threads'
import { useEventNews } from '@features/memo/calendar/use-event-news'
import { useIdleLock } from '@features/memo/lock/use-idle-lock'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { openPeek } from '@features/memo/memo-link/open-peek'
import { useStartPage } from '@features/memo/memo-link/use-start-page'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { useOfflineCopy } from '@features/memo/memo-store/use-offline-copy'
import { PageDragArea } from '@features/memo/page-drag/page-drag-area'
import { useNotedOpening } from '@features/memo/memo-store/use-recent-pages'
import { useNotedVisits } from '@features/memo/memo-store/use-page-state'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useImportNews } from '@features/memo/transfer/use-import-news'
import { useNotificationNews } from '@features/memo/notification/use-notification-news'
import { usePushUpkeep } from '@features/memo/push/use-push-upkeep'
import { SIDE_PANE_MEDIA_QUERY } from '@features/memo/side-pane/side-pane'
import { useTagsTitle } from '@features/memo/tag-filter/use-tags-title'
import { SITES } from '@shared/constants/site'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import { useIsMobile, useMediaQuery } from '@shared/hooks/use-media-query'
import { removeStoredValue, useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { NAV_WIDTH_KEY } from '@shared/memo/constants/device-key'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { useUnsavedChangesWarning } from '@shared/hooks/use-unsaved-changes-warning'
import { SETTINGS_SECTIONS } from '@shared/memo/constants/settings-section'
import { APP_PATH, ASK_PATH, INBOX_PATH, INVITE_PATH, SIDEBAR_COOKIE_NAME } from '@shared/memo/constants/site'
import { readInviteToken } from '@shared/memo/lib/invite-address'
import { EMPTY_NOTE, readSharedNote } from '@shared/memo/lib/quick-note-address'
import {
    changePeek,
    createAskHref,
    createDatabaseHref,
    createListHref,
    createPageHref,
    getOpenedFileId,
    getOpenedThreadId,
    HISTORY_NOW,
    type MemoRoute,
    parseMemoRoute,
    readPeek,
} from '@shared/memo/lib/memo-route'
import { BarButton } from '@shared/ui/bar-button'
import { BrandLink } from '@shared/ui/brand-link'
import { PageBar } from '@shared/ui/page-bar'
import { PeekDialog } from '@widgets/memo/memo-app/peek-dialog.client'
import { AskPane } from '@widgets/memo/ask-pane/ask-pane.client'
import { AsksPane } from '@widgets/memo/ask-pane/asks-pane.client'
import { SideAsk } from '@widgets/memo/ask-pane/side-ask.client'
import { BodyPane, type PageTalk } from '@widgets/memo/body-pane/body-pane.client'
import { PeopleProvider } from '@features/memo/people/people-context'
import { DatabasePane } from '@widgets/memo/database-pane/database-pane.client'
import { AgendaPane } from '@widgets/memo/calendar-pane/agenda-pane.client'
import { EventPane } from '@widgets/memo/calendar-pane/event-pane.client'
import { FilesPane } from '@widgets/memo/files-pane/files-pane.client'
import { HistoryPane } from '@widgets/memo/history-pane/history-pane.client'
import { ListPane } from '@widgets/memo/list-pane/list-pane.client'
import { MemoFooter } from '@widgets/memo/memo-app/memo-footer.client'
import { resolveView } from '@widgets/memo/memo-app/resolve-view'
import { AcceptLinkDialog } from '@widgets/memo/memo-dialogs/access-dialogs.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'
import { MemoDialogs } from '@widgets/memo/memo-dialogs/memo-dialogs.client'
import { HeaderTools } from '@widgets/memo/memo-header/header-tools.client'
import { PhoneTools } from '@widgets/memo/memo-header/phone-tools.client'
import { MemoNav } from '@widgets/memo/memo-nav/memo-nav.client'
import { SettingsList } from '@widgets/memo/settings-pane/settings-list.client'
import { TasksPane } from '@widgets/memo/tasks-pane/tasks-pane.client'
import { WebhookPane } from '@widgets/memo/webhooks-pane/webhook-pane.client'
import { WebhooksPane } from '@widgets/memo/webhooks-pane/webhooks-pane.client'
import { VersionPane } from '@widgets/memo/version-pane/version-pane.client'

type TalkState = { address: string | null; isOpen: boolean; threadId: string | null; draft: ThreadPlace | null }

type MemoShellProps = { user: SessionUser; renderedAddress: string; defaultCollapsed: boolean }

const MonthPane = dynamic(() => import('@widgets/memo/calendar-pane/month-pane.client').then((module) => module.MonthPane))
const SettingsPane = dynamic(() => import('@widgets/memo/settings-pane/settings-pane.client').then((module) => module.SettingsPane))
const LibraryPane = dynamic(() => import('@widgets/memo/library-pane/library-pane.client').then((module) => module.LibraryPane))
const StartPane = dynamic(() => import('@widgets/memo/start-pane/start-pane.client').then((module) => module.StartPane))
const CommentsPane = dynamic(() => import('@widgets/memo/comments-pane/comments-pane.client').then((module) => module.CommentsPane))

const TIGHT_MEDIA_QUERY = '(min-width: 48rem) and (max-width: 65.99rem)'
/** Beside the side pane the sidebar shows only its icons, unless the window is wide. */
const NARROW_MEDIA_QUERY = '(min-width: 48rem) and (max-width: 89.99rem)'
const SEARCH_KEY = 'k'
const ASK_KEY = 'j'
const NEW_KEY = 'n'
const { name: SITE_NAME } = SITES.memo

/** Sidebar, list and memo side by side, and a pane at the end for questions. From 53rem all of them are there, from 48rem either the list or the memo, and below that one of the three. */
export const MemoShell: FC<MemoShellProps> = ({ user, renderedAddress, defaultCollapsed }) => {
    const [dialog, setDialog] = useState<MemoDialog | null>(null)
    /** The conversation beside the memo. */
    const [sideAskId, setSideAskId] = useState<string | null>(null)
    /** What stands beside the memo, and for which address. A link to a comment opens it by itself. */
    const [talkState, setTalkState] = useState<TalkState>({ address: null, isOpen: false, threadId: null, draft: null })
    const [bodyEditor, setBodyEditor] = useState<Editor | null>(null)
    /** The conversation that the list of them begins with. It has no address of its own until something is asked. */
    const [draftAskId, setDraftAskId] = useState(() => crypto.randomUUID())
    const [quotedPart, setQuotedPart] = useState<QuotedPart | null>(null)
    const [isInboxChosen, setIsInboxChosen] = useState(false)

    const t = useTranslations('memo')
    const isHydrated = useIsHydrated()
    const pathname = useSitePathname()
    const searchParams = useSearchParams()
    const isMobile = useIsMobile()
    const isTight = useMediaQuery(TIGHT_MEDIA_QUERY)
    const isNarrow = useMediaQuery(NARROW_MEDIA_QUERY)
    const hasSidePane = useMediaQuery(SIDE_PANE_MEDIA_QUERY)
    const storedWidth = useStoredValue(NAV_WIDTH_KEY)
    const { pages, connection, waitingCount } = useMemoState()
    const { createMemo, moveMany, place } = useMemoCommands()
    const getName = usePageName()
    const getTagsTitle = useTagsTitle()

    const [renderedPathname = '', renderedSearch] = renderedAddress.split('?')
    const route = (isHydrated ? parseMemoRoute(pathname, searchParams) : parseMemoRoute(renderedPathname, new URLSearchParams(renderedSearch))) ?? {
        type: 'home',
    }
    const view = resolveView(route, pages)
    const openedFileId = isHydrated ? getOpenedFileId(searchParams) : null
    const pageId = route.type === 'page' ? route.pageId : null
    const page = pageId === null ? undefined : pages.get(pageId)
    const settings = route.type === 'settings' ? route : null
    const askId = route.type === 'asks' ? route.askId : null
    const folderPage = view.type === 'folder' && route.type === 'list' ? pages.get(view.folderId) : undefined
    const opened = page ?? folderPage
    /** Databases take the place of the list as well, because tables are wide. */
    const database = opened !== undefined && isDatabase(opened) ? opened : null
    const row = database === null || route.type !== 'page' || route.rowId === null ? undefined : pages.get(route.rowId)
    const isRowBeside = row !== undefined && hasSidePane
    /** A row that was opened by itself. From a list it is like any other memo. */
    const rowDatabaseId =
        page !== undefined && page.sourceId !== null && page.trashedAt === null && route.type === 'page' && route.view === null ? page.parentId : null
    const viewId = route.type === 'page' ? route.viewId : null
    /** Another memo over what is open, or beside it where there is room. */
    const peek = isHydrated ? readPeek(searchParams) : null
    const peekedPage = peek === null || peek.pageId === pageId ? undefined : pages.get(peek.pageId)
    const peeked = peekedPage?.kind === 'page' ? peekedPage : undefined
    const isPeekBeside = peeked !== undefined && peek?.place === 'side' && hasSidePane
    /** Screens that need the room of the list too. */
    const isWholeScreen = route.type === 'start' || route.type === 'library'
    /** The month stands beside the list of the day. Where there is room for one of them it is the month, and on a phone the list. */
    const calendar = route.type === 'list' && route.view.type === 'calendar' ? route.view : null
    const isEvent = calendar?.event != null
    const isBody = isWholeScreen || database !== null || route.type === 'page' || settings?.section != null || askId !== null
    const isList = route.type !== 'home' && !isBody
    const talkedPage = database === null ? page : row
    const linkedThreadId = isHydrated ? getOpenedThreadId(searchParams) : null
    const talkAddress = `${talkedPage?.id}:${linkedThreadId}`
    const isTalkHere = talkState.address === talkAddress
    const isTalkOpen = talkedPage !== undefined && !isPeekBeside && (isTalkHere || linkedThreadId === null ? talkState.isOpen : true)
    const activeThreadId = isTalkHere ? talkState.threadId : linkedThreadId
    const threadDraft = isTalkHere ? talkState.draft : null
    /** What is asked beside a memo is about it, so it has to be one that may be read to answer. */
    const canAskBeside = page !== undefined && database === null && page.encryption === null && isOwn(page)
    const isAskOpen = sideAskId !== null && database === null && page !== undefined && !isTalkOpen && !isPeekBeside
    const isSideOpen = isAskOpen || isTalkOpen || isPeekBeside
    const history = route.type === 'page' ? route.history : null
    /** The history takes the place of the list. What is in the trash has to come back first. */
    const historyPage =
        history !== null && page !== undefined && database === null && page.trashedAt === null && page.encryption === null ? page : null
    const isHistoryList = historyPage !== null && history === ''
    const versionId = history === null || history === '' || history === HISTORY_NOW ? null : history
    const listFolder = view.type === 'folder' ? pages.get(view.folderId) : undefined
    const getListTitle = () => {
        if (settings !== null) return settings.section === null ? t('settings') : t(`settingsPage.name.${settings.section}`)
        if (route.type === 'start') return t('home.title')
        if (route.type === 'library') return t('library.title')
        if (route.type === 'asks') return t('ask')
        if (view.type === 'tags') return getTagsTitle(view)
        if (view.type !== 'folder' && view.type !== 'all') return t(view.type)
        return listFolder ? getName(listFolder) : t('allMemos')
    }
    const documentTitle = `${opened ? getName(row ?? opened) : getListTitle()} | ${SITE_NAME}`

    /** The box has an address too, which notifications of the browser open. */
    const isInboxAddress = isHydrated && pathname === INBOX_PATH
    const isInboxOpen = isInboxChosen || isInboxAddress
    const isInvite = isHydrated && pathname === INVITE_PATH
    const sharedNote = isHydrated ? readSharedNote(pathname, searchParams) : null

    /** Whoever has accepted is at the memo by then. */
    const handleInviteLeave = (isOpen: boolean) => {
        if (!isOpen && window.location.pathname === INVITE_PATH) openHref(APP_PATH, 'replaceState')
    }

    const handleInboxOpenChange = (isOpen: boolean) => {
        setIsInboxChosen(isOpen)
        if (!isOpen && window.location.pathname === INBOX_PATH) openHref(APP_PATH, 'replaceState')
    }

    const handleDialogChange = (next: MemoDialog | null) => {
        setDialog(next)
        if (sharedNote !== null) openHref(APP_PATH, 'replaceState')
    }

    const handleCreate = () => openHref(createPageHref(createMemo(null), { type: 'all' }))

    const handleFolderDrop = (moved: readonly MemoPage[], folder: MemoPage) => {
        const shared = moved.map((dropped) => findNewlyShared(pages, dropped, folder.id)).find((found) => found !== null)
        if (shared === undefined) moveMany(moved, folder.id)
        else setDialog({ type: 'move-into-shared', pages: moved, folder: shared })
    }

    const closePeek = () => {
        if (peek !== null) openPeek(null)
    }

    /** What stands beside the memo gives way to what is asked for last. */
    const changeTalk = (changes: Partial<Omit<TalkState, 'address'>>) => {
        closePeek()
        setTalkState({ address: talkAddress, isOpen: isTalkOpen, threadId: activeThreadId, draft: threadDraft, ...changes })
    }

    const toggleSideAsk = () => {
        setSideAskId(isAskOpen ? null : crypto.randomUUID())
        changeTalk({ isOpen: false, threadId: null, draft: null })
    }

    const handleAskStart = () => {
        if (askId !== null) return
        openHref(createAskHref(draftAskId), 'replaceState')
        setDraftAskId(crypto.randomUUID())
    }

    /** Opens the memo at the part, and keeps the conversation beside it where there is room. */
    const handleSourceOpen = (fromAskId: string, { pageId: sourcePageId, blockId, quote }: AskSource) => {
        setQuotedPart({ pageId: sourcePageId, blockId, quote })
        setSideAskId(hasSidePane ? fromAskId : null)
        setTalkState({ address: null, isOpen: false, threadId: null, draft: null })
        if (sourcePageId !== pageId) openHref(createPageHref(sourcePageId, { type: 'all' }))
    }

    useKeyboardShortcut([
        {
            key: ASK_KEY,
            hasModifier: true,
            isAllowedInEditable: true,
            isIgnoredInOverlay: true,
            onTrigger: () => (canAskBeside ? toggleSideAsk() : void openHref(ASK_PATH)),
        },
        { key: SEARCH_KEY, hasModifier: true, isAllowedInEditable: true, isIgnoredInOverlay: true, onTrigger: () => setDialog({ type: 'search' }) },
        { key: NEW_KEY, hasAlt: true, isAllowedInEditable: true, isIgnoredInOverlay: true, onTrigger: () => handleCreate() },
        {
            key: NEW_KEY,
            hasAlt: true,
            hasShift: true,
            isAllowedInEditable: true,
            isIgnoredInOverlay: true,
            onTrigger: () => setDialog({ type: 'quick-note', note: EMPTY_NOTE }),
        },
    ])
    const threads = useOpenThreads(talkedPage)
    useNotedVisits(talkedPage)
    useNotedOpening(row?.id ?? pageId)
    useStartPage()
    useQuery(sessionQueryOptions())
    useReloadOnViewerChange(user.id)
    useOfflineCopy()
    useNotificationNews()
    useEventNews()
    useImportNews({ isShown: dialog?.type === 'import', onOpen: () => setDialog({ type: 'import' }) })
    usePushUpkeep()
    useIdleLock()
    useUnsavedChangesWarning(connection !== 'online' && waitingCount > 0)

    useEffect(() => {
        document.title = documentTitle
    }, [documentTitle])

    const talk: PageTalk = {
        threads,
        activeId: isTalkOpen ? activeThreadId : null,
        draft: isTalkOpen ? threadDraft : null,
        isOpen: isTalkOpen,
        onToggle: () => changeTalk({ isOpen: !isTalkOpen, threadId: null, draft: null }),
        onOpen: (threadId) => changeTalk({ isOpen: true, threadId, draft: null }),
        onStart: (draft) => changeTalk({ isOpen: true, threadId: null, draft }),
        onEditorChange: setBodyEditor,
    }

    const renderListColumn = () => {
        if (settings !== null) return <SettingsList section={settings.section} />
        if (isWholeScreen) return null
        if (route.type === 'asks') return <AsksPane selectedId={askId} onDialogOpen={setDialog} />
        if (historyPage !== null)
            return <HistoryPane key={historyPage.id} page={historyPage} view={view} selected={history ?? ''} onDialogOpen={setDialog} />
        if (view.type === 'files')
            return <FilesPane key={createListHref(view)} view={view} selectedId={pageId === null ? null : openedFileId} onDialogOpen={setDialog} />
        if (view.type === 'tasks') return <TasksPane selectedId={pageId} />
        if (view.type === 'calendar')
            return view.event === null ? (
                <AgendaPane view={view} selectedPageId={pageId} onDialogOpen={setDialog} />
            ) : (
                <EventPane key={`${view.event.uid}:${view.event.date}`} place={view.event} onDialogOpen={setDialog} />
            )
        return <ListPane key={createListHref(view)} view={view} selectedId={pageId} onDialogOpen={setDialog} />
    }

    const renderSettings = ({ section, webhookId }: Extract<MemoRoute, { type: 'settings' }>) => {
        if (section !== 'webhooks') return <SettingsPane key={section} section={section ?? SETTINGS_SECTIONS[0]} onDialogOpen={setDialog} />
        if (webhookId === null) return <WebhooksPane onDialogOpen={setDialog} />
        return <WebhookPane key={webhookId} webhookId={webhookId} onDialogOpen={setDialog} />
    }

    const renderBodyColumn = () => {
        if (settings !== null) return renderSettings(settings)
        if (route.type === 'asks')
            return (
                <AskPane
                    askId={askId ?? draftAskId}
                    onStart={handleAskStart}
                    onSourceOpen={(source) => handleSourceOpen(askId ?? draftAskId, source)}
                    onDialogOpen={setDialog}
                />
            )
        if (route.type === 'start') return <StartPane onDialogOpen={setDialog} />
        if (route.type === 'library') return <LibraryPane library={route.library} />
        if (calendar !== null) return <MonthPane view={calendar} onDialogOpen={setDialog} />
        if (database !== null)
            return (
                <>
                    {row === undefined || isRowBeside ? (
                        <PeopleProvider key={database.id} page={database}>
                            <div className={cn('flex min-w-0 flex-1 md:min-h-0', isTalkOpen && 'max-2xl:hidden')}>
                                <DatabasePane database={database} viewId={viewId} rowId={row?.id ?? null} onDialogOpen={setDialog} />
                            </div>
                        </PeopleProvider>
                    ) : null}
                    {row === undefined ? null : (
                        <div
                            data-slot='row-column'
                            className={cn(
                                'flex min-w-0 flex-1 md:min-h-0',
                                isRowBeside && 'max-w-xl border-s border-border',
                                isTalkOpen && 'max-2xl:max-w-none max-2xl:border-s-0',
                            )}>
                            <BodyPane
                                key={row.id}
                                view={view}
                                pageId={row.id}
                                openedFileId={null}
                                quotedPart={null}
                                rowPlace={{ databaseHref: createDatabaseHref(database.id, viewId), isBeside: isRowBeside }}
                                talk={talk}
                                isAsking={false}
                                onAskToggle={isMobile ? () => void openHref(ASK_PATH) : null}
                                onDialogOpen={setDialog}
                            />
                        </div>
                    )}
                </>
            )
        if (historyPage === null || versionId === null)
            return (
                <BodyPane
                    view={view}
                    pageId={pageId}
                    openedFileId={openedFileId}
                    quotedPart={quotedPart}
                    rowPlace={rowDatabaseId === null ? null : { databaseHref: createDatabaseHref(rowDatabaseId), isBeside: false }}
                    talk={talk}
                    isAsking={isAskOpen}
                    onAskToggle={isMobile ? toggleSideAsk : null}
                    onDialogOpen={setDialog}
                />
            )
        return <VersionPane key={versionId} page={historyPage} view={view} versionId={versionId} onDialogOpen={setDialog} />
    }

    const shownView = settings !== null || route.type === 'asks' || isWholeScreen ? null : view

    const getScreen = () => {
        return route.type === 'start' || route.type === 'library' ? route.type : null
    }

    const renderPeek = (shown: MemoPage) => (
        <BodyPane
            key={shown.id}
            view={{ type: 'all' }}
            pageId={shown.id}
            openedFileId={null}
            quotedPart={null}
            rowPlace={{ databaseHref: changePeek(pathname, searchParams, null), isBeside: true }}
            talk={null}
            isAsking={false}
            onAskToggle={null}
            onDialogOpen={setDialog}
        />
    )

    return (
        <PageDragArea onFolderDrop={handleFolderDrop} onPlace={place}>
            <AppShell
                brand={<BrandLink variant='sidebar' name={SITE_NAME} href={APP_PATH} linkComponent={MemoLink} />}
                nav={<MemoNav view={shownView} databaseId={database?.id ?? rowDatabaseId} screen={getScreen()} onDialogOpen={setDialog} />}
                footer={<MemoFooter user={user} />}
                labels={{
                    navigation: t('menuLabel'),
                    description: t('menuDescription'),
                    open: t('menuOpen'),
                    close: t('menuClose'),
                    expand: t('menuExpand'),
                    collapse: t('menuCollapse'),
                }}
                cookieName={SIDEBAR_COOKIE_NAME}
                defaultCollapsed={defaultCollapsed}
                isTight={isTight || (isSideOpen && isNarrow)}
                resize={{
                    label: t('nav.width'),
                    width: storedWidth === null ? null : Number(storedWidth),
                    onWidthChange: (width) =>
                        width === null ? removeStoredValue(NAV_WIDTH_KEY) : void writeStoredValue(NAV_WIDTH_KEY, String(width)),
                }}>
                {isMobile ? null : (
                    <nav
                        aria-label={t('header.label')}
                        data-slot='memo-header'
                        className='hidden h-sub-bar shrink-0 items-stretch justify-end border-b border-border bg-card md:flex print:hidden'>
                        <HeaderTools
                            view={shownView}
                            selectedId={pageId}
                            isAskScreen={route.type === 'asks'}
                            isAskBeside={isAskOpen}
                            onAskToggle={canAskBeside ? toggleSideAsk : null}
                            isInboxOpen={isInboxOpen}
                            onInboxOpenChange={handleInboxOpenChange}
                            onDialogOpen={setDialog}
                        />
                    </nav>
                )}
                <div className='flex min-w-0 flex-1 md:min-h-0'>
                    <section
                        aria-label={t('folders')}
                        data-slot='folder-screen'
                        className={cn(
                            'min-w-0 flex-1 flex-col bg-sidebar text-sidebar-foreground md:hidden',
                            route.type === 'home' ? 'flex' : 'hidden',
                        )}>
                        <PageBar
                            title={SITE_NAME}
                            isSticky
                            end={
                                isMobile ? (
                                    <PhoneTools isInboxOpen={isInboxOpen} onInboxOpenChange={handleInboxOpenChange} onDialogOpen={setDialog} />
                                ) : null
                            }
                        />
                        <MemoNav view={null} databaseId={null} screen={null} onDialogOpen={setDialog} />
                        <div className='sticky bottom-0 z-20 flex h-sub-bar shrink-0 items-stretch border-t border-sidebar-border bg-sidebar'>
                            <MemoFooter user={user} />
                            <BarButton
                                tone='primary'
                                line='none'
                                label={t('createMemo')}
                                icon={<SquarePen />}
                                className='min-w-28'
                                onClick={handleCreate}
                            />
                        </div>
                    </section>
                    <div
                        data-slot='list-column'
                        className={cn(
                            'min-w-0 flex-1 border-border md:min-h-0 print:hidden min-[53rem]:flex min-[53rem]:w-context-panel min-[53rem]:flex-none min-[53rem]:border-e',
                            isList && 'flex',
                            calendar !== null && !isEvent && 'md:max-[53rem]:hidden',
                            route.type === 'home' && 'hidden md:flex',
                            isBody && (isHistoryList ? 'flex' : 'hidden'),
                            isSideOpen && 'min-[53rem]:max-xl:hidden',
                            (isWholeScreen || database !== null || (rowDatabaseId !== null && historyPage === null)) && 'min-[53rem]:hidden',
                        )}>
                        {renderListColumn()}
                    </div>
                    <div
                        data-slot='body-column'
                        className={cn(
                            'min-w-0 flex-1 md:min-h-0 min-[53rem]:flex',
                            isBody && !isHistoryList ? 'flex' : 'hidden',
                            calendar !== null && !isEvent && 'md:flex',
                        )}>
                        {renderBodyColumn()}
                    </div>
                    {isPeekBeside ? (
                        <div data-slot='peek-column' className='flex min-w-0 max-w-xl flex-1 border-s border-border md:min-h-0'>
                            {renderPeek(peeked)}
                        </div>
                    ) : null}
                    {isTalkOpen ? (
                        <CommentsPane
                            key={talkedPage.id}
                            page={talkedPage}
                            editor={bodyEditor}
                            activeId={activeThreadId}
                            draft={threadDraft}
                            onActiveChange={(threadId) => changeTalk({ threadId, draft: null })}
                            onDraftEnd={() => changeTalk({ draft: null })}
                            onClose={() => changeTalk({ isOpen: false, threadId: null, draft: null })}
                        />
                    ) : null}
                    {isAskOpen ? (
                        <SideAsk
                            askId={sideAskId}
                            page={page}
                            onRenew={() => setSideAskId(crypto.randomUUID())}
                            onClose={() => setSideAskId(null)}
                            onSourceOpen={(source) => handleSourceOpen(sideAskId, source)}
                            onDialogOpen={setDialog}
                        />
                    ) : null}
                </div>
                {peeked === undefined || isPeekBeside ? null : (
                    <PeekDialog name={getName(peeked)} onClose={closePeek}>
                        {renderPeek(peeked)}
                    </PeekDialog>
                )}
                <MemoDialogs
                    dialog={dialog ?? (sharedNote === null ? null : { type: 'quick-note', note: sharedNote })}
                    onDialogChange={handleDialogChange}
                />
                {isInvite ? <AcceptLinkDialog token={readInviteToken()} onOpenChange={handleInviteLeave} /> : null}
            </AppShell>
        </PageDragArea>
    )
}
