'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import {
    databaseApi,
    type NewOption,
    type NewProperty,
    type NewView,
    type OptionChanges,
    type PropertyChanges,
} from '@entities/memo/database/database.api'
import { createPositionAfter } from '@entities/memo/page/page-position'
import { listViews } from '@entities/memo/database/database-parts'
import type { MemoProperty, MemoSource, MemoView, MemoViewConfig, PropertyType, PropertyVisibility } from '@entities/memo/database/database.schema'
import type { MemoStructure } from '@entities/memo/sync/memo-database'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'
import { getErrorMessage } from '@shared/api/api-error'

/**
 * What the user can do with how a database is made. Properties and options need a connection, because two devices that change them apart would
 * give the values another meaning. Each of these resolves to `null` when it did not work. How a view looks can change without a connection.
 */
export const useStructureCommands = () => {
    const store = useMemoStore()
    const t = useTranslations('memo')
    const sendEverything = useSendEverything()

    const run = async <Result>(request: () => Promise<Result>, getStructure: (result: Result) => Partial<MemoStructure>) => {
        try {
            const result = await request()
            await store.receiveStructure(getStructure(result))
            return result
        } catch (error) {
            toast.error(
                getErrorMessage(
                    error,
                    {
                        NETWORK: t('database.needsConnection'),
                        MEMO_NAME_TAKEN: t('database.nameTaken'),
                        MEMO_LIMIT_REACHED: t('database.limit'),
                        MEMO_PAGE_READ_ONLY: t('database.locked'),
                        MEMO_FORMULA_INVALID: t('database.formulaInvalid'),
                        MEMO_LAST_VIEW: t('database.lastView'),
                        MEMO_LAST_SOURCE: t('database.lastSource'),
                        MEMO_TREE_CYCLE: t('database.sourceBelowItself'),
                        MEMO_TREE_TOO_DEEP: t('database.sourceTooDeep'),
                        MEMO_FOLDER_HAS_FOLDERS: t('database.folderHasFolders'),
                        MEMO_ROWS_ARE_PAGES: t('database.folderHasFolders'),
                    },
                    t('database.failed'),
                ),
            )
            return null
        }
    }

    const runForSource = (request: () => Promise<MemoSource>) => run(request, (source) => ({ sources: [source] }))

    const changeView = ({ id: viewId }: Pick<MemoView, 'id'>, changes: Partial<Pick<MemoView, 'name' | 'type' | 'config' | 'position'>>) =>
        store.change({ type: 'view.update', viewId, changes })

    return {
        addSource: (databaseId: string, title: string) => runForSource(() => databaseApi.addSource(databaseId, title)),
        renameSource: (id: string, title: string) => runForSource(() => databaseApi.changeSource(id, { title })),
        /** The rows go to the trash with it, and come back with it. */
        trashSource: (id: string) => runForSource(() => databaseApi.trashSource(id)),
        restoreSource: (id: string) => runForSource(() => databaseApi.restoreSource(id)),
        /** The rows are at the hub before it, and the app asks for them and for the views afterwards. */
        moveSource: async (id: string, databaseId: string) => {
            try {
                await sendEverything()
            } catch {
                toast.error(t('database.needsConnection'))
                return null
            }
            const moved = await runForSource(() => databaseApi.moveSource(id, databaseId))
            if (moved !== null) await store.sync()
            return moved
        },
        /** The hub replaces all settings, so what does not change goes along. */
        changeSettings: ({ id, settings }: MemoSource, changes: Partial<MemoSource['settings']>) =>
            runForSource(() => databaseApi.changeSource(id, { settings: { ...settings, ...changes } })),
        /** How the pages of the rows show a property. */
        changeVisibility: ({ id, settings }: MemoSource, propertyId: string, visibility: PropertyVisibility) =>
            runForSource(() => databaseApi.changeSource(id, { settings: { ...settings, layout: { ...settings.layout, [propertyId]: visibility } } })),
        addProperty: (sourceId: string, property: NewProperty) => runForSource(() => databaseApi.addProperty(sourceId, property)),
        changeProperty: (id: string, changes: PropertyChanges) => runForSource(() => databaseApi.changeProperty(id, changes)),
        tryType: (id: string, type: PropertyType) =>
            run(
                () => databaseApi.tryType(id, type),
                () => ({}),
            ),
        changeType: (id: string, type: PropertyType) => runForSource(() => databaseApi.changeType(id, type)),
        duplicateProperty: (id: string) => runForSource(() => databaseApi.duplicateProperty(id)),
        removeProperty: async ({ id, name }: MemoProperty) => {
            const source = await runForSource(() => databaseApi.removeProperty(id))
            if (source !== null)
                toast(t('database.propertyRemoved', { name }), {
                    action: { label: t('undo'), onClick: () => void runForSource(() => databaseApi.restoreProperty(id)) },
                })
            return source
        },
        restoreProperty: (id: string) => runForSource(() => databaseApi.restoreProperty(id)),
        addOption: (propertyId: string, option: NewOption) => runForSource(() => databaseApi.addOption(propertyId, option)),
        changeOption: (id: string, changes: OptionChanges) => runForSource(() => databaseApi.changeOption(id, changes)),
        removeOption: (id: string) => runForSource(() => databaseApi.removeOption(id)),
        addView: (view: Omit<NewView, 'id'>) =>
            run(
                () => databaseApi.addView({ id: crypto.randomUUID(), ...view }),
                (added) => ({ views: [added] }),
            ),
        /** The hub also copies the views of a dashboard, so the app asks for them. */
        duplicateView: async ({ id, type }: Pick<MemoView, 'id' | 'type'>) => {
            const copied = await run(
                () => databaseApi.duplicateView(id),
                (copy) => ({ views: [copy] }),
            )
            if (copied !== null && type === 'dashboard') await store.sync()
            return copied
        },
        /** The views of a dashboard go with it. */
        removeView: ({ id }: Pick<MemoView, 'id'>) =>
            run(
                async () => {
                    await databaseApi.removeView(id)
                    return true
                },
                () => ({ deletedViewIds: [id, ...[...store.getState().views.values()].flatMap((view) => (view.blockId === id ? [view.id] : []))] }),
            ),
        changeView,
        /** The hub replaces the whole configuration, so what does not change goes along. */
        changeViewConfig: (view: MemoView, changes: Partial<MemoViewConfig>) => changeView(view, { config: { ...view.config, ...changes } }),
        moveViewToEnd: (view: MemoView) => {
            const { views, sources } = store.getState()
            const last = listViews(views, sources, view.pageId).at(-1)
            changeView(view, { position: createPositionAfter(last?.position ?? null) })
        },
        /** Makes a database of a table or a list in a text. The text has to be with the hub before. Resolves to the id of the database. */
        convertBlock: async (pageId: string, blockId: string, title: string) => {
            const id = crypto.randomUUID()
            try {
                await sendEverything()
            } catch {
                toast.error(t('database.needsConnection'))
                return null
            }
            const converted = await run(
                () => databaseApi.convertBlock(pageId, blockId, { id, title }),
                () => ({}),
            )
            if (converted === null) return null
            await store.sync()
            return id
        },
        /** The rows are there when it is done. */
        convertFolder: async (folderId: string) => {
            const converted = await run(
                () => databaseApi.convertFolder(folderId),
                () => ({}),
            )
            if (converted !== null) await store.sync()
            return converted
        },
    }
}
