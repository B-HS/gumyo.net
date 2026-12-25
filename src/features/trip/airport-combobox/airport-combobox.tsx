'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useState, type FC } from 'react'
import { OptionCombobox, type OptionComboboxOption, type OptionComboboxProps } from '@features/option-combobox/option-combobox'
import { AIRPORT_CODES, AIRPORTS, isAirportCode } from '@shared/trip/constants/airports'

const NONE_VALUE = 'none'
const CUSTOM_CODE_PATTERN = /^[A-Z]{3,4}$/

export type AirportComboboxProps = Pick<
    OptionComboboxProps,
    'ref' | 'id' | 'label' | 'className' | 'isDisabled' | 'aria-invalid' | 'aria-describedby'
> & {
    value: string | null
    isClearable?: boolean
    isCustomAllowed?: boolean
    onChange: (code: string | null) => void
}

/**
 * Airport picker. `isClearable` adds a row that passes `null`. `isCustomAllowed` accepts a code of three or four letters that is not in the list.
 * A stored code that is not in the list stays visible.
 */
export const AirportCombobox: FC<AirportComboboxProps> = ({ label, value, isClearable = false, isCustomAllowed = false, onChange, ...props }) => {
    const t = useTranslations('tripEditor')
    const locale = useLocale()
    const [query, setQuery] = useState('')

    const getName = (code: string) => {
        if (locale !== 'ko' || !isAirportCode(code)) return t('airportCode', { code })
        return `${AIRPORTS[code].name}(${AIRPORTS[code].city})`
    }

    const codes = value && !isAirportCode(value) ? [value, ...AIRPORT_CODES] : AIRPORT_CODES
    const options: OptionComboboxOption[] = [
        ...(isClearable ? [{ value: NONE_VALUE, label: t('noneSelected') }] : []),
        ...codes.map((code) => ({ value: code, code, label: getName(code) })),
    ]
    const customCode = query.trim().toUpperCase()
    const canUseCustomCode = isCustomAllowed && CUSTOM_CODE_PATTERN.test(customCode) && !codes.some((code) => code === customCode)

    return (
        <OptionCombobox
            {...props}
            label={label}
            options={options}
            value={value || (isClearable ? NONE_VALUE : null)}
            placeholder={t('airportSearch')}
            labels={{
                search: t('airportSearch'),
                searchPlaceholder: t('airportSearch'),
                list: label,
                empty: t('airportEmpty'),
                create: t('airportCustom', { label: customCode }),
            }}
            onQueryChange={setQuery}
            onCreate={canUseCustomCode ? () => onChange(customCode) : undefined}
            onChange={(code) => onChange(code === NONE_VALUE ? null : code)}
        />
    )
}
