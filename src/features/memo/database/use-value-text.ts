'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { MemoDateFormat, MemoNumberFormat, MemoProperty, MemoPropertyConfig, StatusGroup } from '@entities/memo/database/database.schema'
import { findOptions, readRowValue, readText } from '@entities/memo/database/row-value'
import type { MemoDateValue, MemoMade, MemoValue } from '@entities/memo/database/value.schema'
import { isVerificationOver } from '@entities/memo/database/verification'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { usePersonName } from '@features/memo/people/use-person-name'
import { useToday } from '@shared/hooks/use-today'
import { countDaysBetweenDateOnly, formatDateOnly, fromDateOnly, isDateOnly, toDateOnly } from '@shared/lib/date-only'

const CURRENCIES = { won: 'KRW', dollar: 'USD', euro: 'EUR', yen: 'JPY', yuan: 'CNY', pound: 'GBP' } as const
const MAX_DECIMALS = 10
const CURRENCY_DECIMALS = 2
const LIST_SEPARATOR = ', '
const PERIOD_SEPARATOR = ' – '
const RELATIVE_DAYS = 7

const createNumberOptions = ({ unit, decimals }: Pick<MemoNumberFormat, 'unit' | 'decimals'>): Intl.NumberFormatOptions => {
    const digits =
        decimals === null || decimals === undefined
            ? { maximumFractionDigits: MAX_DECIMALS }
            : { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
    if (unit === 'plain') return { ...digits, useGrouping: false }
    if (unit === 'with_commas') return digits
    if (unit === 'percent') return { ...digits, style: 'percent' }
    return {
        style: 'currency',
        currency: CURRENCIES[unit],
        currencyDisplay: 'narrowSymbol',
        minimumFractionDigits: decimals ?? 0,
        maximumFractionDigits: decimals ?? CURRENCY_DECIMALS,
    }
}

/** Writes what rows have as text, in the way that their property says. */
export const useValueText = () => {
    const locale = useLocale()
    const t = useTranslations('memo')
    const today = useToday() ?? ''
    const { pages } = useMemoState()
    const getName = usePageName()
    const writePerson = usePersonName()

    const writeNumber = (number: number, format: MemoNumberFormat | undefined) =>
        new Intl.NumberFormat(locale, createNumberOptions(format ?? { unit: 'plain', decimals: null })).format(number)

    const writeDay = (day: string, format: MemoDateFormat | undefined) => {
        const date = fromDateOnly(day)
        if (date === undefined) return day
        const age = countDaysBetweenDateOnly(today, day)
        switch (format?.day) {
            case 'full':
                return new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(date)
            case 'short':
                return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(date)
            case 'month_day_year':
                return new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }).format(date)
            case 'day_month_year':
                return new Intl.DateTimeFormat('en-GB', { month: '2-digit', day: '2-digit', year: 'numeric' }).format(date)
            case 'relative':
                return Math.abs(age) <= RELATIVE_DAYS
                    ? new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(age, 'day')
                    : formatDateOnly(day)
            default:
                return formatDateOnly(day)
        }
    }

    const writeMoment = (moment: string, format: MemoDateFormat | undefined) => {
        if (isDateOnly(moment)) return writeDay(moment, format)
        const date = new Date(moment)
        const day = writeDay(toDateOnly(date), format)
        if (format?.time === 'hidden') return day
        const time = new Intl.DateTimeFormat(locale, {
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: format?.time === 'twelve_hours' ? 'h12' : 'h23',
        })
        return `${day} ${time.format(date)}`
    }

    const writeDate = ({ from, to }: MemoDateValue, format: MemoDateFormat | undefined) =>
        [from, ...(to === null ? [] : [to])].map((moment) => writeMoment(moment, format)).join(PERIOD_SEPARATOR)

    const writePage = (id: string) => {
        const page = pages.get(id)
        return page === undefined ? t('database.unknownRow') : getName(page)
    }

    const writeMade = (made: MemoMade, config: Pick<MemoPropertyConfig, 'number' | 'date'>): string => {
        if ('list' in made) return made.list.map((part) => writeMade(part, config)).join(LIST_SEPARATOR)
        if ('text' in made) return made.text
        if ('number' in made) return writeNumber(made.number, config.number)
        if ('checkbox' in made) return t(made.checkbox ? 'database.checked' : 'database.unchecked')
        if ('date' in made) return writeDate(made.date, config.date)
        return 'person' in made ? writePerson(made.person) : writePage(made.page)
    }

    const writeValue = (property: MemoProperty, value: MemoValue | null): string => {
        if (value === null) return ''
        if ('number' in value) {
            const { prefix, number } = property.config
            if (property.type === 'unique_id') return prefix === undefined ? `${value.number}` : `${prefix}-${value.number}`
            return writeNumber(value.number, number)
        }
        if ('checkbox' in value) return t(value.checkbox ? 'database.checked' : 'database.unchecked')
        if ('date' in value) return writeDate(value.date, property.config.date)
        if ('person' in value) return value.person.map(writePerson).join(LIST_SEPARATOR)
        if ('verification' in value) {
            const { until } = value.verification
            if (until === null) return t('database.verified')
            const day = writeMoment(until, property.config.date)
            return t(isVerificationOver(value.verification, today) ? 'database.verifiedOver' : 'database.verifiedUntil', { day })
        }
        if ('files' in value) return t('database.fileCount', { count: value.files.length })
        if ('relation' in value) return value.relation.map(writePage).join(LIST_SEPARATOR)
        if ('formula' in value) return writeMade(value.formula, property.config)
        if ('rollup' in value) return writeMade(value.rollup, property.config)
        const options = findOptions(property, value)
        return options.length > 0 ? options.map(({ name }) => name).join(LIST_SEPARATOR) : readText(value)
    }

    return {
        writeNumber,
        writeDate,
        writeValue,
        writeMade,
        writeCell: (page: MemoPage, property: MemoProperty) => writeValue(property, readRowValue(page, property)),
        writePage,
        writeStatusGroup: (group: StatusGroup) => t(`database.statusGroup.${group}`),
    }
}
