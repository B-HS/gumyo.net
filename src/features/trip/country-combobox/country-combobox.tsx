'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { OptionCombobox, type OptionComboboxProps } from '@features/option-combobox/option-combobox'
import { COUNTRIES, COUNTRY_CODES, countryName, isCountryCode, type CountryCode } from '@shared/trip/constants/countries'

export type CountryComboboxProps = Pick<
    OptionComboboxProps,
    'ref' | 'id' | 'label' | 'className' | 'isDisabled' | 'aria-invalid' | 'aria-describedby'
> & {
    value: string
    onChange: (code: CountryCode) => void
}

export const CountryCombobox: FC<CountryComboboxProps> = ({ label, onChange, ...props }) => {
    const locale = useLocale()
    const t = useTranslations('trips.create.labels')

    return (
        <OptionCombobox
            {...props}
            label={label}
            options={COUNTRY_CODES.map((code) => ({
                value: code,
                code,
                label: countryName(code, locale),
                keywords: [COUNTRIES[code].nameEn],
            }))}
            placeholder={t('countrySearch')}
            labels={{ search: t('countrySearch'), searchPlaceholder: t('countrySearch'), list: label, empty: t('countryEmpty') }}
            onChange={(code) => isCountryCode(code) && onChange(code)}
        />
    )
}
