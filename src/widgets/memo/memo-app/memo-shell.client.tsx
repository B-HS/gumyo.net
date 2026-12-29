'use client'

import { useQuery } from '@tanstack/react-query'
import { SquarePen } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { type FC, useEffect, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { sessionQueryOptions } from '@entities/auth/session.query'
import type { SessionUser } from '@entities/auth/session.schema'
import { useReloadOnViewerChange } from '@entities/auth/use-reload-on-viewer-change'
import { AppShell } from '@features/app-shell/app-shell'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { useOfflineCopy } from '@features/memo/memo-store/use-offline-copy'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useTagsTitle } from '@features/memo/tag-filter/use-tags-title'
import { SITES } from '@shared/constants/site'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import { useMediaQuery } from '@shared/hooks/use-media-query'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { useUnsavedChangesWarning } from '@shared/hooks/use-unsaved-changes-warning'
import { APP_PATH, SIDEBAR_COOKIE_NAME } from '@shared/memo/constants/site'
import { EMPTY_NOTE, readSharedNote } from '@shared/memo/lib/quick-note-address'
import { createListHref, createPageHref, getOpenedFileId, HISTORY_NOW, parseMemoRoute } from '@shared/memo/lib/memo-route'
import { BarButton } from '@shared/ui/bar-button'
import { BrandLink } from '@shared/ui/brand-link'
import { PageBar } from '@shared/ui/page-bar'
import { BodyPane } from '@widgets/memo/body-pane/body-pane.client'
import { FilesPane } from '@widgets/memo/files-pane/files-pane.client'
import { HistoryPane } from '@widgets/memo/history-pane/history-pane.client'
import { ListPane } from '@widgets/memo/list-pane/list-pane.client'
import { MemoFooter } from '@widgets/memo/memo-app/memo-footer.client'
import { resolveView } from '@widgets/memo/memo-app/resolve-view'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'
import { MemoDialogs } from '@widgets/memo/memo-dialogs/memo-dialogs.client'
import { MemoNav } from '@widgets/memo/memo-nav/memo-nav.client'
import { WebhookPane } from '@widgets/memo/webhooks-pane/webhook-pane.client'
import { WebhooksPane } from '@widgets/memo/webhooks-pane/webhooks-pane.client'
import { VersionPane } from '@widgets/memo/version-pane/version-pane.client'

type MemoShellProps = { user: SessionUser; renderedAddress: string; defaultCollapsed: boolean }

const TIGHT_MEDIA_QUERY = '(min-width: 48rem) and (max-width: 65.99rem)'
const SEARCH_KEY = 'k'
const NEW_KEY = 'n'
const { name: SITE_NAME } = SITES.memo

/** Sidebar, list and memo side by side. From 53rem all of them are there, from 48rem either the list or the memo, and below that one of the three. */
export const MemoShell: FC<MemoShellProps> = ({ user, renderedAddress, defaultCollapsed }) => {
    const [dialog, setDialog] = useState<MemoDialog | null>(null)

    const t = useTranslations('memo')
    const isHydrated = useIsHydrated()
    const pathname = useSitePathname()
    const searchParams = useSearchParams()
    const isTight = useMediaQuery(TIGHT_MEDIA_QUERY)
    const { pages, connection, waitingCount } = useMemoState()
    const { createMemo } = useMemoCommands()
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
    const webhookId = route.type === 'webhooks' ? route.webhookId : null
    const isList = route.type === 'list' || (route.type === 'webhooks' && webhookId === null)
    const isBody = route.type === 'page' || webhookId !== null
    const history = route.type === 'page' ? route.history : null
    /** The history takes the place of the list. What is in the trash has to come back first. */
    const historyPage = history !== null && page !== undefined && page.trashedAt === null ? page : null
    const isHistoryList = historyPage !== null && history === ''
    const versionId = history === null || history === '' || history === HISTORY_NOW ? null : history
    const listFolder = view.type === 'folder' ? pages.get(view.folderId) : undefined
    const getListTitle = () => {
        if (route.type === 'webhooks') return t('webhooks')
        if (view.type === 'tags') return getTagsTitle(view)
        if (view.type === 'publications' || view.type === 'archive' || view.type === 'trash' || view.type === 'files') return t(view.type)
        return listFolder ? getName(listFolder) : t('allMemos')
    }
    const documentTitle = `${page ? getName(page) : getListTitle()} | ${SITE_NAME}`

    const sharedNote = isHydrated ? readSharedNote(pathname, searchParams) : null

    const handleDialogChange = (next: MemoDialog | null) => {
        setDialog(next)
        if (sharedNote !== null) openHref(APP_PATH, 'replaceState')
    }

    const handleCreate = () => openHref(createPageHref(createMemo(null), { type: 'all' }))

    useKeyboardShortcut([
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
    useQuery(sessionQueryOptions())
    useReloadOnViewerChange(user.id)
    useOfflineCopy()
    useUnsavedChangesWarning(connection !== 'online' && waitingCount > 0)

    useEffect(() => {
        document.title = documentTitle
    }, [documentTitle])

    const renderListColumn = () => {
        if (route.type === 'webhooks') return <WebhooksPane selectedId={webhookId} onDialogOpen={setDialog} />
        if (historyPage !== null)
            return <HistoryPane key={historyPage.id} page={historyPage} view={view} selected={history ?? ''} onDialogOpen={setDialog} />
        if (view.type === 'files')
            return <FilesPane key={createListHref(view)} view={view} selectedId={pageId === null ? null : openedFileId} onDialogOpen={setDialog} />
        return <ListPane key={createListHref(view)} view={view} selectedId={pageId} onDialogOpen={setDialog} />
    }

    const renderBodyColumn = () => {
        if (route.type === 'webhooks') return <WebhookPane key={webhookId} webhookId={webhookId} onDialogOpen={setDialog} />
        if (historyPage === null || versionId === null)
            return <BodyPane view={view} pageId={pageId} openedFileId={openedFileId} onDialogOpen={setDialog} />
        return <VersionPane key={versionId} page={historyPage} view={view} versionId={versionId} onDialogOpen={setDialog} />
    }

    return (
        <AppShell
            brand={<BrandLink variant='sidebar' name={SITE_NAME} href={APP_PATH} linkComponent={MemoLink} />}
            nav={<MemoNav view={route.type === 'webhooks' ? null : view} onDialogOpen={setDialog} />}
            footer={<MemoFooter user={user} onDialogOpen={setDialog} />}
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
            isTight={isTight}>
            <div className='flex min-w-0 flex-1 md:min-h-0'>
                <section
                    aria-label={t('folders')}
                    data-slot='folder-screen'
                    className={cn('min-w-0 flex-1 flex-col bg-sidebar text-sidebar-foreground md:hidden', route.type === 'home' ? 'flex' : 'hidden')}>
                    <PageBar title={SITE_NAME} isSticky />
                    <MemoNav view={null} onDialogOpen={setDialog} />
                    <div className='sticky bottom-0 z-20 flex h-sub-bar shrink-0 items-stretch border-t border-sidebar-border bg-sidebar'>
                        <MemoFooter user={user} onDialogOpen={setDialog} />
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
                        route.type === 'home' && 'hidden md:flex',
                        isBody && (isHistoryList ? 'flex' : 'hidden'),
                    )}>
                    {renderListColumn()}
                </div>
                <div
                    data-slot='body-column'
                    className={cn('min-w-0 flex-1 md:min-h-0 min-[53rem]:flex', isBody && !isHistoryList ? 'flex' : 'hidden')}>
                    {renderBodyColumn()}
                </div>
            </div>
            <MemoDialogs
                dialog={dialog ?? (sharedNote === null ? null : { type: 'quick-note', note: sharedNote })}
                onDialogChange={handleDialogChange}
            />
        </AppShell>
    )
}
