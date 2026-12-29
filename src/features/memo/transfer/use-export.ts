'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { ExportAnswer } from '@entities/memo/transfer/answer-export'
import { readBodyNodes } from '@entities/memo/transfer/body-node'
import type { ExportFormat, ExportLeft, OpenedMemo } from '@entities/memo/transfer/export.type'
import { planExport } from '@entities/memo/transfer/plan-export'
import { startExport } from '@entities/memo/transfer/start-export'
import type { TransferFailure } from '@entities/memo/transfer/try-patiently'
import { writeMarkdown } from '@entities/memo/transfer/write-markdown'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'
import { downloadBlob } from '@shared/lib/download-blob'
import { createFileName } from '@shared/memo/lib/create-file-name'

type ExportState =
    | { status: 'idle' | 'preparing' }
    | { status: 'running'; doneCount: number }
    | { status: 'done'; count: number; left: readonly ExportLeft[] }
    | { status: 'failed'; failure: TransferFailure }

/** Takes everything out of the app, or what is in one folder or database. */
export const useExport = (root: MemoPage | null) => {
    const stopRef = useRef<(() => void) | null>(null)
    const [state, setState] = useState<ExportState>({ status: 'idle' })

    const t = useTranslations('memo')
    const language = useLocale()
    const store = useMemoStore()
    const { pages, sources, vault } = useMemoState()
    const getName = usePageName()
    const sendEverything = useSendEverything()

    const { items, tables, lockedIds } = planExport({ pages, sources, rootId: root?.id ?? null, getName })
    const openableIds = lockedIds.filter((id) => vault.openIds.has(pages.get(id)?.encryption?.keyId ?? ''))

    const openMemo = async (id: string): Promise<readonly OpenedMemo[]> => {
        const text = await store.readLocked(id)
        if (text === null) return []
        const getTitle = (pageId: string) => {
            const page = pages.get(pageId)
            return page === undefined ? null : getName(page)
        }
        const files = await Promise.all(
            Object.entries(text.files).map(async ([fileId, { name, mimeType }]) => ({
                id: fileId,
                name,
                type: mimeType ?? '',
                content: await store.files.readContent(fileId),
            })),
        )
        return [{ id, markdown: writeMarkdown(readBodyNodes(text.document), { getTitle }), files }]
    }

    const receive = (answer: ExportAnswer) => {
        if (answer.type === 'news') {
            setState({ status: 'running', doneCount: answer.doneCount })
            return
        }
        stopRef.current = null
        if (answer.type === 'stopped') {
            setState({ status: 'failed', failure: answer.failure })
            return
        }
        const { archive, count, left } = answer.result
        downloadBlob(archive, createFileName(root === null ? t('transfer.everything') : getName(root), 'zip'))
        setState({ status: 'done', count, left })
    }

    /** A locked memo becomes one that anybody can read, so it only goes along when the user has said so. */
    const start = async (format: ExportFormat, includesLocked: boolean) => {
        setState({ status: 'preparing' })
        try {
            await sendEverything()
            const opened: OpenedMemo[] = []
            for (const id of includesLocked ? openableIds : []) opened.push(...(await openMemo(id)))
            setState({ status: 'running', doneCount: 0 })
            stopRef.current = startExport({ format, items, tables, opened, origin: window.location.origin, language }, receive)
        } catch (error) {
            console.error('[memo] 내보낼 것을 준비하지 못했다', error)
            toast.error(t('transfer.needsConnection'))
            setState({ status: 'idle' })
        }
    }

    const stop = () => {
        stopRef.current?.()
        stopRef.current = null
        setState({ status: 'idle' })
    }

    useEffect(() => () => stopRef.current?.(), [])

    return { state, count: items.length + tables.length, lockedCount: lockedIds.length, openableCount: openableIds.length, start, stop }
}
