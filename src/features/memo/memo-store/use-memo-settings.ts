'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import type { MemoSettings } from '@entities/memo/settings/settings.schema'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

/** Changes what applies to all memos. Unlike memos, that needs a connection. */
export const useMemoSettings = () => {
    const store = useMemoStore()
    const t = useTranslations('memo')

    const changeSettings = async (changes: Partial<MemoSettings>) => {
        try {
            await store.changeSettings(changes)
        } catch {
            toast.error(t('settingsFailed'))
        }
    }

    return { changeSettings }
}
