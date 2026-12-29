'use client'

import { useTranslations } from 'next-intl'
import type { MemoTagsView } from '@shared/memo/lib/memo-route'

/** Names a list of tagged memos after its tags. */
export const useTagsTitle = () => {
    const t = useTranslations('memo')
    return ({ names }: MemoTagsView) => (names.length === 0 ? t('allTags') : names.map((name) => `#${name}`).join(', '))
}
