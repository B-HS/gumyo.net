'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { connectionApi } from '@entities/memo/connection/connection.api'
import type { EventTarget } from '@entities/memo/connection/connection.schema'
import { createLastPosition, findNotesFolder } from '@entities/memo/page/page-tree'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** Connects memos with what other apps of the hub have. Only the user sees that. */
export const useConnectionCommands = () => {
    const store = useMemoStore()
    const queryClient = useQueryClient()
    const t = useTranslations('memo')

    const carryOut = async (task: () => Promise<unknown>) => {
        try {
            await task()
            await queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.CONNECTIONS })
            return true
        } catch {
            toast.error(t('connection.failed'))
            return false
        }
    }

    /** What the user has just written has to be at the hub before. */
    const connect = (pageId: string, target: EventTarget) =>
        carryOut(async () => {
            await store.sync()
            await connectionApi.add(pageId, crypto.randomUUID(), target)
        })

    const disconnect = (connectionId: string) => carryOut(() => connectionApi.remove(connectionId))

    /** Resolves to the id of a new memo about something, or to `null` when it did not work. Without a title it is called like that. */
    const createConnected = async (target: EventTarget, title = '') => {
        const { pages } = store.getState()
        const parentId = findNotesFolder(pages)?.id
        const page = {
            id: crypto.randomUUID(),
            title,
            ...(parentId === undefined ? {} : { parentId, position: createLastPosition(pages, parentId) }),
        }
        const isDone = await carryOut(async () => {
            await connectionApi.clip({ page, target })
            await store.sync()
        })
        return isDone ? page.id : null
    }

    return { connect, disconnect, createConnected }
}
