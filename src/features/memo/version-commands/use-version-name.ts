'use client'

import { useTranslations } from 'next-intl'
import type { MemoVersion } from '@entities/memo/history/history.schema'

/** Names a version. One that nobody has named says why it is there. */
export const useVersionName = () => {
    const t = useTranslations('memo')
    return ({ name, reason }: Pick<MemoVersion, 'name' | 'reason'>) => name ?? t(`versionReason.${reason}`)
}
