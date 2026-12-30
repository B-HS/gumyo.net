import type { CalendarEventChanges, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import type { ConnectionOf } from '@entities/hub-memo/hub-memo.schema'
import type { ReceivedInvite } from '@entities/memo/access/access.schema'
import type { AiProvider, AiProviderName } from '@entities/ai/ai.type'
import type { Automation } from '@entities/memo/automation/automation.schema'
import type { Ask } from '@entities/memo/ask/ask.schema'
import type { MemoProperty, MemoSource, MemoView } from '@entities/memo/database/database.schema'
import type { MemoFile } from '@entities/memo/file/file.schema'
import type { MemoFilter } from '@entities/memo/filter/filter.schema'
import type { MemoVersion } from '@entities/memo/history/history.schema'
import type { Webhook } from '@entities/memo/webhook/webhook.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { SharedNote } from '@shared/memo/lib/quick-note-address'

/** What a smart folder has before the user changes it. */
export type SmartFolderDraft = { name: string; filter: MemoFilter }

export type ShareTab = 'people' | 'web'

export type MemoDialog =
    | { type: 'create-folder'; parentId: string | null }
    | { type: 'rename-folder'; folder: MemoPage }
    | { type: 'page-icon'; page: MemoPage }
    | { type: 'move'; page: MemoPage }
    | { type: 'move-many'; pages: readonly MemoPage[] }
    /** Asks for the password first. */
    | { type: 'remove-locked'; pages: readonly MemoPage[] }
    /** Blocks of the text of `page`. */
    | { type: 'move-blocks'; page: MemoPage; blockIds: readonly string[] }
    | { type: 'create-database'; parentId: string | null }
    | { type: 'convert-folder'; folder: MemoPage }
    /** `null` is for a new property, which `view` then shows. */
    | { type: 'property'; source: MemoSource; property: MemoProperty | null; view: MemoView | null }
    | { type: 'rename-view'; view: MemoView; name: string }
    | { type: 'view-colors'; view: MemoView; properties: readonly MemoProperty[] }
    | { type: 'add-widget'; dashboard: MemoView }
    | { type: 'chart-style'; view: MemoView }
    | { type: 'sources'; database: MemoPage }
    /** `viewId` is the one that stays on the screen while a template is open. */
    | { type: 'templates'; source: MemoSource; viewId: string }
    | { type: 'template-repeat'; source: MemoSource; viewId: string; template: MemoPage }
    /** The buttons and automations of a database, or the buttons in the text of a memo. */
    | { type: 'automations'; page: MemoPage }
    /** `null` is for a new one. `sourceId` is `null` for a button in a text. */
    | { type: 'automation'; page: MemoPage; automation: Automation | null; sourceId: string | null; isFromList: boolean }
    | { type: 'import-csv'; source: MemoSource }
    | { type: 'row-links'; source: MemoSource }
    | { type: 'page-layout'; source: MemoSource }
    /** `source` is the one of the tasks. */
    | { type: 'new-sprint'; source: MemoSource }
    | { type: 'finish-sprint'; source: MemoSource }
    /** With `page` the new event is connected to that memo. */
    | { type: 'new-event'; day: string; page: MemoPage | null }
    | { type: 'event'; event: CalendarOccurrence }
    | { type: 'move-event'; event: CalendarOccurrence; changes: CalendarEventChanges }
    | { type: 'remove-event'; event: CalendarOccurrence }
    | { type: 'connect-memo'; event: CalendarOccurrence }
    | { type: 'connect'; page: MemoPage }
    | { type: 'stored-file'; file: ConnectionOf<'file'> }
    | { type: 'blog-draft'; page: MemoPage }
    /** Shows the text of `page` part by part. */
    | { type: 'present'; page: MemoPage }
    | { type: 'rename-tag'; name: string }
    | { type: 'remove-tag'; name: string }
    | { type: 'share'; page: MemoPage; tab: ShareTab }
    | { type: 'accept-invite'; invite: ReceivedInvite }
    | { type: 'request-access'; pageId: string }
    | { type: 'leave-page'; page: MemoPage }
    | { type: 'move-into-shared'; pages: readonly MemoPage[]; folder: MemoPage }
    /** `null` is for a new one. */
    | { type: 'webhook'; webhook: Webhook | null }
    | { type: 'renew-webhook-secret'; webhook: Webhook }
    | { type: 'remove-webhook'; webhook: Webhook }
    /** How an AI app outside gets to the memos. */
    | { type: 'connect-guide' }
    | { type: 'connect-ai'; provider: AiProviderName }
    | { type: 'disconnect-ai'; connection: AiProvider }
    | { type: 'local-ai' }
    | { type: 'start-index' }
    | { type: 'stop-index' }
    | { type: 'rename-ask'; ask: Ask }
    /** `isOpen` is for the conversation on the screen, which then has to go. */
    | { type: 'remove-ask'; ask: Ask; isOpen: boolean }
    | { type: 'search' }
    | { type: 'quick-note'; note: SharedNote }
    | { type: 'smart-folder'; folder: MemoPage | null; draft: SmartFolderDraft }
    | { type: 'settings' }
    | { type: 'notifications' }
    | { type: 'import' }
    /** `null` is for everything. */
    | { type: 'export'; root: MemoPage | null }
    | { type: 'lock'; page: MemoPage }
    | { type: 'remove-lock'; page: MemoPage }
    | { type: 'lock-settings' }
    | { type: 'change-lock-password' }
    | { type: 'reset-lock' }
    | { type: 'keep-version'; pageId: string }
    | { type: 'rename-version'; pageId: string; version: MemoVersion }
    /** `nextHref` is the screen to show once the version is gone. */
    | { type: 'remove-version'; pageId: string; version: MemoVersion; nextHref: string }
    | { type: 'remove-for-good'; page: MemoPage }
    | { type: 'empty-trash' }
    | { type: 'rename-file'; file: MemoFile }
    | { type: 'remove-file'; file: MemoFile }
