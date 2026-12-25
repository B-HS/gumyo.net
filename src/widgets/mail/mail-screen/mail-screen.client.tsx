'use client'

import { useTranslations } from 'next-intl'
import { type FC, useEffect, useState } from 'react'
import { AiPanel } from '@widgets/mail/ai-panel/ai-panel.client'
import { AiSheet } from '@widgets/mail/ai-panel/ai-sheet.client'
import { ComposeDialog } from '@widgets/mail/compose-dialog/compose-dialog.client'
import { DetailPane } from '@widgets/mail/mail-screen/detail-pane.client'
import { MailPanels } from '@widgets/mail/mail-screen/mail-panels.client'
import { useMailLocation } from '@widgets/mail/mail-screen/use-mail-location'
import { useViewSettings } from '@widgets/mail/mail-screen/use-view-settings'
import { MessageList } from '@widgets/mail/message-list/message-list.client'
import type { ReplyState } from '@widgets/mail/reply-section/reply-section.client'
import { SearchPanel } from '@widgets/mail/search-panel/search-panel.client'
import { Sidebar } from '@widgets/mail/sidebar/sidebar.client'
import { SiteHeader } from '@widgets/mail/site-header/site-header.client'
import { useSyncControl } from '@widgets/mail/sync-control/use-sync-control'
import { countUnread } from '@features/mail/folder-label/folder-label'
import { SyncBanner } from '@features/mail/sync-banner/sync-banner'
import { useViewer } from '@entities/auth/session.query'
import type { MailboxFolder, MailboxMessage } from '@entities/mailbox/mailbox.schema'
import { SITES } from '@shared/constants/site'
import { useRouter } from '@shared/mail/i18n/navigation'

const SETTINGS_PATH = '/mail/settings'

type OpenedReply = { openedMessageId: number; value: ReplyState }

export const MailScreen: FC = () => {
    const [isComposeOpen, setIsComposeOpen] = useState(false)
    const [draftMessageId, setDraftMessageId] = useState<number>()
    const [isAiOpen, setIsAiOpen] = useState(false)
    const [hasOpenedAi, setHasOpenedAi] = useState(false)
    const [openedReply, setOpenedReply] = useState<OpenedReply | null>(null)
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)

    const t = useTranslations('mail')
    const router = useRouter()
    const { user } = useViewer()
    const location = useMailLocation()
    const { accounts, account, accountId, folderId, messageId, isStarredView, searchQuery } = location
    const { syncingAccountIds, syncAccount, syncAll, historicalSync, isSyncNeeded } = useSyncControl({ accounts, selectedAccountId: accountId })
    const { viewMode, setViewMode, isCompact, isSinglePane, isSidebarCollapsed, toggleSidebar } = useViewSettings()

    const unreadCount = countUnread(Object.values(location.foldersByAccount).flat())
    const isReplyShown = openedReply !== null && openedReply.openedMessageId === messageId
    const hasDetail = !isSinglePane || messageId !== undefined

    const leaveMessage = () => {
        setOpenedReply(null)
        setIsMobileSidebarOpen(false)
    }

    const handleReplyStateChange = (value: ReplyState | null) =>
        setOpenedReply(value && messageId !== undefined ? { openedMessageId: messageId, value } : null)

    const handleFolderSelect = (folder: MailboxFolder) => {
        leaveMessage()
        location.openFolder(folder)
    }

    const handleStarredSelect = (starredAccountId: number) => {
        leaveMessage()
        location.openStarred(starredAccountId)
    }

    const handleAccountSelect = (nextAccountId: number) => {
        leaveMessage()
        location.openAccount(nextAccountId)
    }

    const handleCompose = () => {
        setDraftMessageId(undefined)
        setIsComposeOpen(true)
    }

    const handleComposeOpenChange = (open: boolean) => {
        setIsComposeOpen(open)
        if (!open) setDraftMessageId(undefined)
    }

    const handleMessageSelect = ({ id, isDraft }: MailboxMessage) => {
        if (isDraft) {
            setDraftMessageId(id)
            setIsComposeOpen(true)
            return
        }
        setOpenedReply(null)
        location.openMessage(id)
    }

    const handleRowReply = ({ id }: MailboxMessage) => {
        setOpenedReply({ openedMessageId: id, value: { mode: 'reply', messageId: id } })
        location.openMessage(id)
    }

    const handleMessageClose = () => {
        setOpenedReply(null)
        location.closeMessage()
    }

    const handleAiToggle = () => {
        setIsAiOpen(!isAiOpen)
        setHasOpenedAi(true)
    }

    useEffect(() => {
        document.title = unreadCount > 0 ? `(${unreadCount}) ${SITES.mail.name}` : SITES.mail.name
    }, [unreadCount])

    if (isCompact === undefined) return <div className='h-dvh w-full bg-background' />

    const list = searchQuery ? (
        <SearchPanel
            accountId={accountId}
            query={searchQuery}
            selectedMessageId={messageId}
            onSelectMessage={handleMessageSelect}
            onQueryChange={location.search}
        />
    ) : (
        <MessageList
            banner={
                <SyncBanner
                    state={historicalSync.state}
                    progress={historicalSync.progress}
                    error={historicalSync.error}
                    isSyncNeeded={isSyncNeeded}
                    onStart={() => void historicalSync.start()}
                />
            }
            params={location.listParams}
            selectedMessageId={messageId}
            onSelectMessage={handleMessageSelect}
            onReply={handleRowReply}
            onSelectedMessageDeleted={handleMessageClose}
            isPreparing={location.isListPreparing}
        />
    )

    const detail = (
        <DetailPane
            messageId={messageId}
            isSinglePane={isSinglePane}
            onBack={isSinglePane ? handleMessageClose : undefined}
            replyState={isReplyShown ? openedReply.value : null}
            heldReply={openedReply && !isReplyShown ? openedReply.value : null}
            onReplyStateChange={handleReplyStateChange}
            onCompose={accountId === undefined ? undefined : handleCompose}
            onDeleted={handleMessageClose}
        />
    )

    const aiContext = { accountId, folderId, folderName: location.folderName, messageId, isStarredView }

    return (
        <div className='flex h-dvh flex-col overflow-hidden bg-background text-foreground'>
            <h1 className='sr-only'>{t('pageTitle')}</h1>
            <SiteHeader
                user={{ name: user?.name ?? '', email: user?.email ?? '', image: user?.image ?? null }}
                accounts={accounts}
                selectedAccountId={accountId}
                lastSyncAt={account?.lastSyncAt ?? null}
                lastSyncStatus={account?.lastSyncStatus ?? null}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                onSelectAccount={handleAccountSelect}
                onAddAccount={() => router.push(SETTINGS_PATH)}
                onCompose={handleCompose}
                onSearch={location.search}
                onSyncAll={() => void syncAll()}
                onToggleAiChat={handleAiToggle}
                isAiChatOpen={isAiOpen}
                isSyncing={syncingAccountIds.size > 0}
                searchQuery={searchQuery}
                isSidebarCollapsed={isSidebarCollapsed}
                onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
            />

            <div className='flex min-h-0 flex-1'>
                <Sidebar
                    isCollapsed={isSidebarCollapsed}
                    onToggle={toggleSidebar}
                    isMobileOpen={isCompact && isMobileSidebarOpen}
                    onMobileOpenChange={setIsMobileSidebarOpen}
                    selectedAccountId={accountId}
                    onAccountSwitch={handleAccountSelect}
                    selectedFolderId={isStarredView ? undefined : folderId}
                    starredAccountId={isStarredView ? accountId : undefined}
                    onFolderSelect={handleFolderSelect}
                    onStarredSelect={handleStarredSelect}
                    onSync={(targetId) => void syncAccount(targetId)}
                    onHistoricalSync={(targetId) => void historicalSync.startAccount(targetId)}
                    syncingAccountIds={new Set(syncingAccountIds)}
                />

                <main className='flex min-w-0 flex-1 flex-col overflow-hidden bg-card'>
                    {isSinglePane && messageId === undefined && list}
                    {isSinglePane && (hasDetail || openedReply) && <div className={hasDetail ? 'contents' : 'hidden'}>{detail}</div>}
                    {!isSinglePane && (
                        <MailPanels
                            list={list}
                            detail={detail}
                            aiPanel={hasOpenedAi && <AiPanel open={isAiOpen} onClose={() => setIsAiOpen(false)} {...aiContext} />}
                            isAiOpen={isAiOpen}
                            onAiClose={() => setIsAiOpen(false)}
                            isDetailBelow={viewMode === 'bottom'}
                        />
                    )}
                </main>
            </div>

            {accountId !== undefined && (
                <ComposeDialog
                    open={isComposeOpen}
                    onOpenChange={handleComposeOpenChange}
                    defaultAccountId={accountId}
                    draftMessageId={draftMessageId}
                />
            )}

            {isSinglePane && <AiSheet open={isAiOpen} onOpenChange={setIsAiOpen} {...aiContext} />}
        </div>
    )
}
