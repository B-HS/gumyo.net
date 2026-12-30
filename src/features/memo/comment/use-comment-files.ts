'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { toast } from 'sonner'
import type { CommentFile } from '@entities/memo/comment/comment-files'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

/** Files that go along with a comment while it is written. New ones go to the hub only when the comment does. */
export const useCommentFiles = (pageId: string, initial: readonly CommentFile[]) => {
    const [kept, setKept] = useState(initial)
    const [added, setAdded] = useState<readonly { key: string; file: File }[]>([])

    const t = useTranslations('memo')
    const store = useMemoStore()

    const add = (files: readonly File[]) => {
        const filled = files.filter(({ size }) => size > 0)
        if (filled.length < files.length) toast.error(t('fileEmpty'))
        setAdded([...added, ...filled.map((file) => ({ key: crypto.randomUUID(), file }))])
    }

    /** Resolves to all files once the hub has them, or to `null` when it does not take one. */
    const send = async (): Promise<readonly CommentFile[] | null> => {
        if (added.length === 0) return kept
        try {
            const sent = await store.addFiles(
                pageId,
                added.map(({ file }) => file),
            )
            const arrivals = await Promise.all(sent.map(({ id }) => store.files.waitForArrival(id)))
            if (!arrivals.includes(false)) return [...kept, ...sent.map(({ id }, index) => ({ id, name: added[index]?.file.name ?? '' }))]
        } catch (error) {
            console.error('[memo] 댓글의 첨부를 올리지 못했다', error)
        }
        toast.error(t('fileRefusedLarge'))
        return null
    }

    return {
        listed: [...kept.map(({ id, name }) => ({ key: id, name })), ...added.map(({ key, file }) => ({ key, name: file.name }))],
        add,
        remove: (key: string) => {
            setKept(kept.filter(({ id }) => id !== key))
            setAdded(added.filter((one) => one.key !== key))
        },
        clear: () => {
            setKept([])
            setAdded([])
        },
        send,
    }
}
