'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { databaseApi } from '@entities/memo/database/database.api'
import type { MemoSource, TemplateFilling } from '@entities/memo/database/database.schema'
import type { MemoValueChanges } from '@entities/memo/database/value.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { createLastPosition } from '@entities/memo/page/page-tree'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'

/** What the user can do with the templates of a source. The hub copies them, so a row of one needs a connection. */
export const useTemplateCommands = () => {
    const store = useMemoStore()
    const t = useTranslations('memo')
    const sendEverything = useSendEverything()
    const { changeSettings } = useStructureCommands()

    /** Returns the id of the new template. */
    const createTemplate = (source: MemoSource) => {
        const id = crypto.randomUUID()
        store.change({
            type: 'page.create',
            page: {
                id,
                kind: 'page',
                sourceId: source.id,
                parentId: source.databaseId,
                position: createLastPosition(store.getState().pages, source.databaseId),
                title: '',
                isTemplate: true,
            },
        })
        return id
    }

    /** Resolves to the id of the new row, or to `null` when it did not work. Then the user can go on with an empty row. */
    const createRowOf = async (source: MemoSource, template: MemoPage, values: MemoValueChanges, onEmptyRow: () => void) => {
        try {
            await sendEverything()
            const { id } = await databaseApi.addRowOf({
                id: crypto.randomUUID(),
                sourceId: source.id,
                parentId: source.databaseId,
                position: createLastPosition(store.getState().pages, source.databaseId),
                templateId: template.id,
                values,
            })
            await store.sync()
            return id
        } catch {
            toast.error(t('database.templateFailed'), { action: { label: t('database.templateNone'), onClick: onEmptyRow } })
            return null
        }
    }

    const setDefaultTemplate = (source: MemoSource, templateId: string | undefined) => changeSettings(source, { defaultTemplateId: templateId })

    /** `null` leaves a property as the template has it. */
    const setFilling = (source: MemoSource, templateId: string, propertyId: string, filling: TemplateFilling | null) => {
        const { templates = {} } = source.settings
        const others = Object.entries(templates[templateId] ?? {}).filter(([id]) => id !== propertyId)
        const fillings = Object.fromEntries(filling === null ? others : [...others, [propertyId, filling]])
        return changeSettings(source, { templates: { ...templates, [templateId]: fillings } })
    }

    return { createTemplate, createRowOf, setDefaultTemplate, setFilling }
}
