'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Input } from '@sharpening/core/components/input'
import { type MemoPropertyConfig, NUMBER_SHAPES, NUMBER_UNITS } from '@entities/memo/database/database.schema'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'

type NumberFormatFieldsProps = { config: MemoPropertyConfig; onChange: (config: MemoPropertyConfig) => void }

const FULL_BY_DEFAULT = 100
const AUTO = 'auto'
const DECIMALS = ['0', '1', '2', '3', '4'] as const

/** How a property writes its numbers. */
export const NumberFormatFields: FC<NumberFormatFieldsProps> = ({ config, onChange }) => {
    const id = useId()
    const t = useTranslations('memo')
    const number = config.number ?? { unit: 'plain', shape: 'number' }

    return (
        <div className='grid grid-cols-2 gap-3'>
            <FormField label={t('database.numberUnit')} htmlFor={`${id}-unit`}>
                <OptionSelect
                    id={`${id}-unit`}
                    options={NUMBER_UNITS.map((value) => ({ value, label: t(`database.unit.${value}`) }))}
                    value={number.unit}
                    onValueChange={(unit) => onChange({ ...config, number: { ...number, unit } })}
                />
            </FormField>
            <FormField label={t('database.numberDecimals')} htmlFor={`${id}-decimals`}>
                <OptionSelect
                    id={`${id}-decimals`}
                    options={[
                        { value: AUTO, label: t('database.numberDecimalsAuto') },
                        ...DECIMALS.map((value) => ({ value, label: t('database.numberDecimalsCount', { count: Number(value) }) })),
                    ]}
                    value={number.decimals === null || number.decimals === undefined ? AUTO : String(number.decimals)}
                    onValueChange={(value) => onChange({ ...config, number: { ...number, decimals: value === AUTO ? undefined : Number(value) } })}
                />
            </FormField>
            <FormField label={t('database.numberShape')} htmlFor={`${id}-shape`}>
                <OptionSelect
                    id={`${id}-shape`}
                    options={NUMBER_SHAPES.map((value) => ({ value, label: t(`database.shape.${value}`) }))}
                    value={number.shape}
                    onValueChange={(shape) => onChange({ ...config, number: { ...number, shape } })}
                />
            </FormField>
            {number.shape === 'number' ? null : (
                <FormField label={t('database.numberFull')} htmlFor={`${id}-full`}>
                    <Input
                        id={`${id}-full`}
                        type='number'
                        min={0}
                        inputMode='decimal'
                        value={number.full ?? FULL_BY_DEFAULT}
                        onChange={(event) => onChange({ ...config, number: { ...number, full: Math.max(0, Number(event.target.value)) } })}
                    />
                </FormField>
            )}
        </div>
    )
}
