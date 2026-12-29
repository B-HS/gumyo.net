'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { listWayUp } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { LOCK_FILE_TOO_LARGE_CODE, LOCK_UNSENT_CODE } from '@entities/memo/sync/locked-body-store'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'
import { getErrorMessage, isApiError } from '@shared/api/api-error'

/** Locks memos and takes their locks away. Both encrypt or decrypt on this device and need a connection. */
export const useLockCommands = () => {
    const t = useTranslations('memo')
    const store = useMemoStore()
    const sendEverything = useSendEverything()

    /** Why a memo cannot be locked, as far as this device knows. */
    const findObstacle = ({ id, tags, isPublished, isTemplate, isReadOnly }: MemoPage) => {
        if (listWayUp(store.getState().pages, id).some(({ isShared }) => isShared)) return t('lock.isShared')
        if (tags.length > 0) return t('lock.hasTags')
        if (isPublished) return t('lock.isPublished')
        if (isTemplate) return t('lock.isTemplate')
        return isReadOnly ? t('lock.isReadOnly') : null
    }

    const run = async (task: () => Promise<void>, fallback: string) => {
        try {
            await sendEverything()
            await task()
            return true
        } catch (error) {
            if (!isApiError(error)) console.error('[memo] 잠금을 바꾸지 못했다', error)
            const messages = {
                NETWORK: t('lock.needsConnection'),
                MEMO_CANNOT_LOCK: t('lock.isShown'),
                MEMO_PAGE_READ_ONLY: t('lock.isReadOnly'),
                MEMO_DOCUMENT_TOO_LARGE: t('bodyRefusedLarge'),
                [LOCK_FILE_TOO_LARGE_CODE]: t('lock.fileTooLarge'),
                [LOCK_UNSENT_CODE]: t('lock.needsConnection'),
            }
            toast.error(store.getState().connection === 'online' ? getErrorMessage(error, messages, fallback) : t('lock.needsConnection'))
            return false
        }
    }

    const lock = async (page: MemoPage, onProgress: (percent: number) => void) => {
        const isDone = await run(() => store.lock(page.id, onProgress), t('lock.failed'))
        if (isDone) toast.success(t('lock.done'))
        return isDone
    }

    const removeLock = async (page: MemoPage, onProgress: (percent: number) => void) => {
        const isDone = await run(() => store.unlock(page.id, onProgress), t('lock.removeFailed'))
        if (isDone) toast.success(t('lock.removed'))
        return isDone
    }

    return { findObstacle, lock, removeLock }
}
