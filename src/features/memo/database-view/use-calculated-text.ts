'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { CalculationFunction, MemoProperty } from '@entities/memo/database/database.schema'
import type { Calculated } from '@entities/memo/database/row-calculation'
import { useValueText } from '@features/memo/database/use-value-text'

const LIST_SEPARATOR = ', '
const SHARE_DECIMALS = 1
const DECIMALS = 2
/** A percentage is kept as a part of one, which has two places more. */
const PERCENT_DECIMALS = 4

/** Averages can go on forever. Two decimals are enough for them. */
const shorten = (value: number, isPercent: boolean) => Number(value.toFixed(isPercent ? PERCENT_DECIMALS : DECIMALS))

/** Writes what a calculation comes to, numbers and dates in the way of their property. */
export const useCalculatedText = () => {
    const locale = useLocale()
    const t = useTranslations('memo')
    const { writeNumber, writeDate, writeStatusGroup } = useValueText()

    const writeShare = (share: number) => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: SHARE_DECIMALS }).format(share)

    return {
        getFunctionName: (name: CalculationFunction) => t(`database.calculation.${name}`),
        writeCalculated: (calculated: Calculated, { config }: MemoProperty): string => {
            if (calculated === null) return t('database.calculationNothing')
            switch (calculated.type) {
                case 'count':
                    return new Intl.NumberFormat(locale).format(calculated.value)
                case 'share':
                    return writeShare(calculated.value)
                case 'number':
                    return writeNumber(shorten(calculated.value, config.number?.unit === 'percent'), config.number)
                case 'days':
                    return t('database.calculationDays', { count: calculated.value })
                case 'date':
                    return writeDate({ from: calculated.value, to: null, timeZone: null }, config.date)
                case 'groups':
                    return calculated.value
                        .map(({ group, value }) => `${writeStatusGroup(group)} ${calculated.isShare ? writeShare(value) : value}`)
                        .join(LIST_SEPARATOR)
            }
        },
    }
}
