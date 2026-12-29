'use client'

import { useTranslations } from 'next-intl'
import type { MemoView } from '@entities/memo/database/database.schema'

/** A view without a name of its own is called after what it looks like. */
export const useViewName = () => {
    const t = useTranslations('memo')
    return ({ name, type }: Pick<MemoView, 'name' | 'type'>) => name.trim() || t(`database.viewType.${type}`)
}
