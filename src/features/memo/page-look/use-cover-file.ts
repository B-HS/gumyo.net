'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

const PICTURE_TYPE = /^image\//
const MIDDLE = 0.5

/** Puts a picture of the device over a memo. It goes to the hub in the background. */
export const useCoverFile = () => {
    const t = useTranslations('memo')
    const { addFiles } = useMemoStore()
    const { changeCover } = useMemoCommands()

    return async (page: MemoPage, [file]: readonly File[]) => {
        if (file === undefined || !PICTURE_TYPE.test(file.type)) return void toast.error(t('look.coverRefused'))
        try {
            const [added] = await addFiles(page.id, [file])
            if (added !== undefined) changeCover(page, { type: 'file', fileId: added.id, offset: MIDDLE })
        } catch {
            toast.error(t('look.coverTooLarge'))
        }
    }
}
