'use client'

import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import type { FC } from 'react'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { findNewlyShared } from '@entities/memo/access/page-rights'
import { isDatabase, isFolder } from '@entities/memo/page/page-tree'
import { PeopleProvider } from '@features/memo/people/people-context'
import { AutomationDialog } from '@features/memo/automation/automation-dialog'
import { FolderPicker } from '@features/folder-picker/folder-picker'
import { useOpenFolders } from '@features/memo/folder-tree/use-open-folders'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { TITLE_MAX_LENGTH } from '@shared/memo/constants/site'
import { createListHref } from '@shared/memo/lib/memo-route'
import { AcceptInviteDialog, LeavePageDialog, MoveIntoSharedDialog, RequestAccessDialog } from '@widgets/memo/memo-dialogs/access-dialogs.client'
import {
    ConnectAiDialog,
    DisconnectAiDialog,
    IndexDialog,
    LocalAiDialog,
    RemoveAskDialog,
    RenameAskDialog,
} from '@widgets/memo/memo-dialogs/ask-dialogs.client'
import { AutomationsDialog } from '@widgets/memo/memo-dialogs/automations-dialog.client'
import { AddWidgetDialog } from '@widgets/memo/memo-dialogs/add-widget-dialog.client'
import { ChartStyleDialog } from '@widgets/memo/memo-dialogs/chart-style-dialog.client'
import { ConvertFolderDialog, CreateDatabaseDialog, RenameViewDialog, SourcesDialog } from '@widgets/memo/memo-dialogs/database-dialogs.client'
import { FinishSprintDialog } from '@widgets/memo/memo-dialogs/finish-sprint-dialog.client'
import { NewSprintDialog } from '@widgets/memo/memo-dialogs/new-sprint-dialog.client'
import { KeptPagesDialog } from '@widgets/memo/memo-dialogs/kept-pages-dialog.client'
import { PageCheckDialog } from '@widgets/memo/memo-dialogs/page-check-dialog.client'
import { PageIconDialog } from '@widgets/memo/memo-dialogs/page-icon-dialog.client'
import { PageLayoutDialog } from '@widgets/memo/memo-dialogs/page-layout-dialog.client'
import { RowLinksDialog } from '@widgets/memo/memo-dialogs/row-links-dialog.client'
import { CsvDialog } from '@widgets/memo/memo-dialogs/csv-dialog.client'
import { createMoveItems } from '@widgets/memo/memo-dialogs/create-move-items'
import { ConnectDialog, ConnectMemoDialog, MoveBlocksDialog } from '@widgets/memo/memo-dialogs/connection-dialogs.client'
import { RemoveFileDialog, RenameFileDialog } from '@widgets/memo/memo-dialogs/file-dialogs.client'
import { ViewColorsDialog } from '@widgets/memo/memo-dialogs/view-colors-dialog.client'
import {
    ChangeLockPasswordDialog,
    LockDialog,
    LockSettingsDialog,
    RemoveLockDialog,
    RemoveLockedDialog,
    ResetLockDialog,
} from '@widgets/memo/memo-dialogs/lock-dialogs.client'
import { NotificationsDialog } from '@widgets/memo/memo-dialogs/notifications-dialog.client'
import { PropertyDialog } from '@widgets/memo/memo-dialogs/property-dialog.client'
import { QuickNoteDialog } from '@widgets/memo/memo-dialogs/quick-note-dialog.client'
import { SettingsDialog } from '@widgets/memo/memo-dialogs/settings-dialog.client'
import { ShareDialog } from '@widgets/memo/memo-dialogs/share-dialog.client'
import { SmartFolderDialog } from '@widgets/memo/memo-dialogs/smart-folder-dialog.client'
import { RemoveTagDialog, RenameTagDialog } from '@widgets/memo/memo-dialogs/tag-dialogs.client'
import { TemplateRepeatDialog } from '@widgets/memo/memo-dialogs/template-repeat-dialog.client'
import { TemplatesDialog } from '@widgets/memo/memo-dialogs/templates-dialog.client'
import { ExportDialog, ImportDialog } from '@widgets/memo/memo-dialogs/transfer-dialogs.client'
import { EmptyTrashDialog, RemoveForGoodDialog } from '@widgets/memo/memo-dialogs/trash-dialogs.client'
import { KeepVersionDialog, RemoveVersionDialog, RenameVersionDialog } from '@widgets/memo/memo-dialogs/version-dialogs.client'
import { RemoveWebhookDialog, RenewWebhookSecretDialog, WebhookDialog } from '@widgets/memo/memo-dialogs/webhook-dialogs.client'
import { MemoSearch } from '@widgets/memo/memo-search/memo-search.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

const loadEventDialogs = () => import('@widgets/memo/memo-dialogs/event-dialogs.client')
const NewEventDialog = dynamic(() => loadEventDialogs().then((module) => module.NewEventDialog))
const EventDialog = dynamic(() => loadEventDialogs().then((module) => module.EventDialog))
const MoveEventDialog = dynamic(() => loadEventDialogs().then((module) => module.MoveEventDialog))
const RemoveEventDialog = dynamic(() => loadEventDialogs().then((module) => module.RemoveEventDialog))
const StoredFileDialog = dynamic(async () => (await import('@widgets/memo/memo-dialogs/stored-file-dialog.client')).StoredFileDialog)
const BlogDraftDialog = dynamic(async () => (await import('@widgets/memo/memo-dialogs/blog-draft-dialog.client')).BlogDraftDialog)
const PresentDialog = dynamic(async () => (await import('@widgets/memo/memo-dialogs/present-dialog.client')).PresentDialog)

const getMoveTitleKey = (page: MemoPage) => {
    if (isDatabase(page)) return 'database.moveTitle' as const
    return isFolder(page) ? ('moveFolderTitle' as const) : ('moveMemoTitle' as const)
}

type MemoDialogsProps = { dialog: MemoDialog | null; onDialogChange: (dialog: MemoDialog | null) => void }

export const MemoDialogs: FC<MemoDialogsProps> = ({ dialog, onDialogChange }) => {
    const t = useTranslations('memo')
    const { pages, sources } = useMemoState()
    const { createFolder, rename, moveMany } = useMemoCommands()
    const { open } = useOpenFolders()
    const getName = usePageName()

    if (dialog === null) return null

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) onDialogChange(null)
    }

    if (dialog.type === 'search') return <MemoSearch isOpen onOpenChange={handleOpenChange} onDialogOpen={onDialogChange} />
    if (dialog.type === 'rename-tag') return <RenameTagDialog name={dialog.name} onOpenChange={handleOpenChange} />
    if (dialog.type === 'remove-tag') return <RemoveTagDialog name={dialog.name} onOpenChange={handleOpenChange} />

    if (dialog.type === 'smart-folder') return <SmartFolderDialog folder={dialog.folder} draft={dialog.draft} onOpenChange={handleOpenChange} />
    if (dialog.type === 'settings') return <SettingsDialog onOpenChange={handleOpenChange} onDialogOpen={onDialogChange} />
    if (dialog.type === 'notifications') return <NotificationsDialog onOpenChange={handleOpenChange} />

    if (dialog.type === 'move-blocks') return <MoveBlocksDialog page={dialog.page} blockIds={dialog.blockIds} onOpenChange={handleOpenChange} />
    if (dialog.type === 'new-event') return <NewEventDialog day={dialog.day} page={dialog.page} onOpenChange={handleOpenChange} />
    if (dialog.type === 'event') return <EventDialog event={dialog.event} onOpenChange={handleOpenChange} />
    if (dialog.type === 'move-event') return <MoveEventDialog event={dialog.event} changes={dialog.changes} onOpenChange={handleOpenChange} />
    if (dialog.type === 'remove-event') return <RemoveEventDialog event={dialog.event} onOpenChange={handleOpenChange} />
    if (dialog.type === 'connect-memo') return <ConnectMemoDialog event={dialog.event} onOpenChange={handleOpenChange} />
    if (dialog.type === 'connect') return <ConnectDialog page={dialog.page} onOpenChange={handleOpenChange} onDialogOpen={onDialogChange} />
    if (dialog.type === 'stored-file') return <StoredFileDialog file={dialog.file} onOpenChange={handleOpenChange} />
    if (dialog.type === 'blog-draft') return <BlogDraftDialog page={dialog.page} onOpenChange={handleOpenChange} />
    if (dialog.type === 'page-icon') return <PageIconDialog page={dialog.page} onOpenChange={handleOpenChange} />
    if (dialog.type === 'page-check') return <PageCheckDialog page={pages.get(dialog.page.id) ?? dialog.page} onOpenChange={handleOpenChange} />
    if (dialog.type === 'kept-pages') return <KeptPagesDialog onOpenChange={handleOpenChange} />
    if (dialog.type === 'present') return <PresentDialog page={dialog.page} onOpenChange={handleOpenChange} />

    if (dialog.type === 'lock') return <LockDialog page={dialog.page} onOpenChange={handleOpenChange} />
    if (dialog.type === 'remove-lock') return <RemoveLockDialog page={dialog.page} onOpenChange={handleOpenChange} />
    if (dialog.type === 'remove-locked') return <RemoveLockedDialog chosen={dialog.pages} onOpenChange={handleOpenChange} />
    if (dialog.type === 'lock-settings') return <LockSettingsDialog onOpenChange={handleOpenChange} onDialogOpen={onDialogChange} />
    if (dialog.type === 'change-lock-password') return <ChangeLockPasswordDialog onOpenChange={handleOpenChange} />
    if (dialog.type === 'reset-lock') return <ResetLockDialog onOpenChange={handleOpenChange} />

    if (dialog.type === 'share')
        return <ShareDialog page={pages.get(dialog.page.id) ?? dialog.page} tab={dialog.tab} onOpenChange={handleOpenChange} />
    if (dialog.type === 'accept-invite') return <AcceptInviteDialog invite={dialog.invite} onOpenChange={handleOpenChange} />
    if (dialog.type === 'request-access') return <RequestAccessDialog pageId={dialog.pageId} onOpenChange={handleOpenChange} />
    if (dialog.type === 'leave-page') return <LeavePageDialog page={dialog.page} onOpenChange={handleOpenChange} />
    if (dialog.type === 'move-into-shared')
        return <MoveIntoSharedDialog pages={dialog.pages} folder={dialog.folder} onOpenChange={handleOpenChange} />

    if (dialog.type === 'webhook') return <WebhookDialog webhook={dialog.webhook} onOpenChange={handleOpenChange} />
    if (dialog.type === 'renew-webhook-secret') return <RenewWebhookSecretDialog webhook={dialog.webhook} onOpenChange={handleOpenChange} />
    if (dialog.type === 'remove-webhook') return <RemoveWebhookDialog webhook={dialog.webhook} onOpenChange={handleOpenChange} />

    if (dialog.type === 'connect-ai') return <ConnectAiDialog provider={dialog.provider} onOpenChange={handleOpenChange} />
    if (dialog.type === 'disconnect-ai') return <DisconnectAiDialog connection={dialog.connection} onOpenChange={handleOpenChange} />
    if (dialog.type === 'local-ai') return <LocalAiDialog onOpenChange={handleOpenChange} />
    if (dialog.type === 'start-index' || dialog.type === 'stop-index')
        return <IndexDialog isStart={dialog.type === 'start-index'} onOpenChange={handleOpenChange} />
    if (dialog.type === 'rename-ask') return <RenameAskDialog ask={dialog.ask} onOpenChange={handleOpenChange} />
    if (dialog.type === 'remove-ask') return <RemoveAskDialog ask={dialog.ask} isOpen={dialog.isOpen} onOpenChange={handleOpenChange} />

    if (dialog.type === 'keep-version') return <KeepVersionDialog pageId={dialog.pageId} onOpenChange={handleOpenChange} />
    if (dialog.type === 'rename-version')
        return <RenameVersionDialog pageId={dialog.pageId} version={dialog.version} onOpenChange={handleOpenChange} />
    if (dialog.type === 'remove-version')
        return <RemoveVersionDialog pageId={dialog.pageId} version={dialog.version} nextHref={dialog.nextHref} onOpenChange={handleOpenChange} />
    if (dialog.type === 'remove-for-good') return <RemoveForGoodDialog page={dialog.page} onOpenChange={handleOpenChange} />
    if (dialog.type === 'empty-trash') return <EmptyTrashDialog onOpenChange={handleOpenChange} />

    if (dialog.type === 'quick-note') return <QuickNoteDialog note={dialog.note} onOpenChange={handleOpenChange} />
    if (dialog.type === 'rename-file') return <RenameFileDialog file={dialog.file} onOpenChange={handleOpenChange} />
    if (dialog.type === 'remove-file') return <RemoveFileDialog file={dialog.file} onOpenChange={handleOpenChange} />

    if (dialog.type === 'create-database') return <CreateDatabaseDialog parentId={dialog.parentId} onOpenChange={handleOpenChange} />
    if (dialog.type === 'convert-folder') return <ConvertFolderDialog folder={dialog.folder} onOpenChange={handleOpenChange} />
    if (dialog.type === 'property') {
        /** Views show rollups and formulas as something else, and here they are what they are. */
        const source = sources.get(dialog.source.id) ?? dialog.source
        const property = source.properties.find(({ id }) => id === dialog.property?.id) ?? null
        return <PropertyDialog source={source} property={property} view={dialog.view} onOpenChange={handleOpenChange} onDialogOpen={onDialogChange} />
    }
    if (dialog.type === 'automations') return <AutomationsDialog page={dialog.page} onOpenChange={handleOpenChange} onDialogOpen={onDialogChange} />
    if (dialog.type === 'automation') {
        const { page, automation, sourceId, isFromList } = dialog
        return (
            <PeopleProvider page={pages.get(page.id) ?? page}>
                <AutomationDialog
                    automation={automation}
                    pageId={page.id}
                    source={sources.get(sourceId ?? '')}
                    onOpenChange={(isOpen) => !isOpen && onDialogChange(isFromList ? { type: 'automations', page } : null)}
                />
            </PeopleProvider>
        )
    }
    if (dialog.type === 'rename-view') return <RenameViewDialog view={dialog.view} name={dialog.name} onOpenChange={handleOpenChange} />
    if (dialog.type === 'add-widget') return <AddWidgetDialog dashboard={dialog.dashboard} onOpenChange={handleOpenChange} />
    if (dialog.type === 'chart-style') return <ChartStyleDialog view={dialog.view} onOpenChange={handleOpenChange} />
    if (dialog.type === 'view-colors')
        return (
            <PeopleProvider page={pages.get(sources.get(dialog.view.sourceId ?? '')?.databaseId ?? '')}>
                <ViewColorsDialog view={dialog.view} properties={dialog.properties} onOpenChange={handleOpenChange} />
            </PeopleProvider>
        )
    if (dialog.type === 'templates') {
        const source = sources.get(dialog.source.id) ?? dialog.source
        return <TemplatesDialog source={source} viewId={dialog.viewId} onOpenChange={handleOpenChange} onDialogOpen={onDialogChange} />
    }
    if (dialog.type === 'template-repeat') {
        const { source, viewId, template } = dialog
        return (
            <TemplateRepeatDialog template={template} onOpenChange={(isOpen) => !isOpen && onDialogChange({ type: 'templates', source, viewId })} />
        )
    }
    if (dialog.type === 'row-links') return <RowLinksDialog source={sources.get(dialog.source.id) ?? dialog.source} onOpenChange={handleOpenChange} />
    if (dialog.type === 'page-layout')
        return <PageLayoutDialog source={sources.get(dialog.source.id) ?? dialog.source} onOpenChange={handleOpenChange} />
    if (dialog.type === 'new-sprint')
        return <NewSprintDialog source={sources.get(dialog.source.id) ?? dialog.source} onOpenChange={handleOpenChange} />
    if (dialog.type === 'finish-sprint')
        return <FinishSprintDialog source={sources.get(dialog.source.id) ?? dialog.source} onOpenChange={handleOpenChange} />
    if (dialog.type === 'import') return <ImportDialog onOpenChange={handleOpenChange} />
    if (dialog.type === 'export') return <ExportDialog root={dialog.root} onOpenChange={handleOpenChange} />
    if (dialog.type === 'import-csv') return <CsvDialog source={dialog.source} onOpenChange={handleOpenChange} />
    if (dialog.type === 'sources') return <SourcesDialog database={dialog.database} onOpenChange={handleOpenChange} />

    if (dialog.type === 'move' || dialog.type === 'move-many') {
        const moved = dialog.type === 'move' ? [dialog.page] : dialog.pages

        return (
            <FolderPicker
                open
                title={t(dialog.type === 'move' ? getMoveTitleKey(dialog.page) : 'choice.moveTitle')}
                description={dialog.type === 'move' ? getName(dialog.page) : t('choice.count', { count: moved.length })}
                items={createMoveItems(pages, moved, { rootName: t('foldersTop'), getName })}
                listLabel={t('folders')}
                emptyLabel={t('moveEmpty')}
                submitLabel={t('move')}
                cancelLabel={t('cancel')}
                onSubmit={async (folderId) => {
                    const folder = moved.map((page) => findNewlyShared(pages, page, folderId)).find((found) => found !== null)
                    if (folder !== undefined) {
                        onDialogChange({ type: 'move-into-shared', pages: moved, folder })
                        return false
                    }
                    moveMany(moved, folderId)
                    return true
                }}
                onOpenChange={handleOpenChange}
            />
        )
    }

    const isRename = dialog.type === 'rename-folder'

    const submitName = async (name: string) => {
        if (isRename) {
            rename(dialog.folder, name)
            return true
        }

        if (dialog.parentId !== null) open(dialog.parentId)
        openHref(createListHref({ type: 'folder', folderId: createFolder(dialog.parentId, name) }))
        return true
    }

    return (
        <NameDialog
            open
            title={t(isRename ? 'rename' : 'createFolder')}
            label={t('folderName')}
            initialName={isRename ? dialog.folder.title : ''}
            maxLength={TITLE_MAX_LENGTH}
            shouldSelectText={isRename}
            submitLabel={t(isRename ? 'renameSubmit' : 'createFolderSubmit')}
            cancelLabel={t('cancel')}
            onSubmit={submitName}
            onOpenChange={handleOpenChange}
        />
    )
}
