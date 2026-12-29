'use client'

import { useFormatter, useTranslations } from 'next-intl'
import type { MemoSectionKey } from '@entities/memo/page/page-list'

const MONTH_PREFIX = 'month:'
const YEAR_PREFIX = 'year:'

/** Words the heading of a section. A month of this year is named without the year. */
export const useSectionTitle = () => {
    const t = useTranslations('memo')
    const format = useFormatter()

    return (key: MemoSectionKey) => {
        switch (key) {
            case 'pinned':
                return t('pinned')
            case 'others':
                return t('sectionOthers')
            case 'today':
                return t('sectionToday')
            case 'yesterday':
                return t('sectionYesterday')
            case 'week':
                return t('sectionWeek')
            case 'month':
                return t('sectionMonth')
            default:
                return key.startsWith(YEAR_PREFIX)
                    ? format.dateTime(new Date(`${key.slice(YEAR_PREFIX.length)}-01-01T00:00:00Z`), { year: 'numeric' })
                    : format.dateTime(new Date(`${key.slice(MONTH_PREFIX.length)}-01T00:00:00Z`), { month: 'long' })
        }
    }
}
