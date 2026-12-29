'use client'

import { useTranslations } from 'next-intl'
import type { MemoPage } from '@entities/memo/page/page.schema'

export const useTemplateName = () => {
    const t = useTranslations('memo')
    return ({ title }: Pick<MemoPage, 'title'>) => title.trim() || t('database.templateNameless')
}
