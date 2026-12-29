'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { MemoGroupKey } from '@entities/memo/database/database.schema'
import type { ViewGrouping } from '@entities/memo/database/view-rows'
import { hasOptions } from '@entities/memo/database/row-value'
import { useMe } from '@features/memo/database/use-me'
import { useValueText } from '@features/memo/database/use-value-text'
import { addDaysToDateOnly, formatDateOnlyRange, fromDateOnly, isDateOnly } from '@shared/lib/date-only'

const LAST_DAY_OF_WEEK = 6
const YEAR_LENGTH = 4

/** Says what a group of rows is called. */
export const useGroupName = () => {
    const locale = useLocale()
    const t = useTranslations('memo')
    const me = useMe()
    const { writeNumber, writeDate, writePage, writeStatusGroup } = useValueText()

    const nameDay = (day: string, { grouping: { by }, property }: ViewGrouping) => {
        if (by === 'year') return day.slice(0, YEAR_LENGTH)
        if (by === 'month') return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(fromDateOnly(day))
        if (by === 'week') return formatDateOnlyRange({ startDate: day, endDate: addDaysToDateOnly(day, LAST_DAY_OF_WEEK) })
        return writeDate({ from: day, to: null, timeZone: null }, property.config.date)
    }

    return (key: MemoGroupKey, view: ViewGrouping): string => {
        const { grouping, property } = view
        if (key === null) return t('database.groupNothing', { name: property.name })
        if (typeof key === 'boolean') return t(key ? 'database.checked' : 'database.unchecked')
        if (typeof key === 'number') {
            const from = writeNumber(key, property.config.number)
            return grouping.size === undefined ? from : `${from} – ${writeNumber(key + grouping.size, property.config.number)}`
        }
        if (key === 'todo' || key === 'in_progress' || key === 'complete') if (grouping.by === 'status_group') return writeStatusGroup(key)
        if (hasOptions(property)) return property.options.find(({ id }) => id === key)?.name ?? ''
        if (property.type === 'person' || property.type === 'created_by' || property.type === 'edited_by')
            return t(key === me || key === 'me' ? 'database.me' : 'database.somebody')
        if (property.type === 'relation') return writePage(key)
        return isDateOnly(key) && grouping.by !== 'letter' ? nameDay(key, view) : key
    }
}
