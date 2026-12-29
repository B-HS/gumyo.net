'use client'

import type { Editor } from '@tiptap/core'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { listSources } from '@entities/memo/database/database-parts'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { insertBlocks } from '@features/memo/attachment/insert-blocks'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'

/** Puts a database into the text of a memo. The hub keeps its views, so it needs a connection. Each resolves to whether it worked. */
export const useEmbedDatabase = (editor: Editor, pageId: string) => {
    const store = useMemoStore()
    const t = useTranslations('memo')
    const sendEverything = useSendEverything()
    const { createDatabase } = useMemoCommands()
    const { addView } = useStructureCommands()

    const embed = async ({ id: sourceId, databaseId }: MemoSource, type: 'pageLink' | 'childPage') => {
        const blockId = crypto.randomUUID()
        if ((await addView({ pageId, blockId, sourceId, name: '', type: 'table' })) === null) return false
        return insertBlocks(editor, [{ type, attrs: { id: blockId, pageId: databaseId } }])
    }

    const embedNew = async (name: string) => {
        const databaseId = createDatabase(pageId, name)
        try {
            await sendEverything()
        } catch {
            toast.error(t('database.needsConnection'))
            return false
        }
        const [source] = listSources(store.getState().sources, databaseId)
        return source !== undefined && embed(source, 'childPage')
    }

    return { embedSource: (source: MemoSource) => embed(source, 'pageLink'), embedNew }
}
