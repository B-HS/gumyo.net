'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { DAY_FORMATS, type MemoPropertyConfig, TIME_FORMATS } from '@entities/memo/database/database.schema'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'

type DateFormatFieldsProps = { config: MemoPropertyConfig; onChange: (config: MemoPropertyConfig) => void }

/** How a property writes its dates. */
export const DateFormatFields: FC<DateFormatFieldsProps> = ({ config, onChange }) => {
    const id = useId()
    const t = useTranslations('memo')
    const date = config.date ?? { day: 'full', time: 'twelve_hours' }

    return (
        <div className='grid grid-cols-2 gap-3'>
            <FormField label={t('database.dateDay')} htmlFor={`${id}-day`}>
                <OptionSelect
                    id={`${id}-day`}
                    options={DAY_FORMATS.map((value) => ({ value, label: t(`database.dayFormat.${value}`) }))}
                    value={date.day}
                    onValueChange={(day) => onChange({ ...config, date: { ...date, day } })}
                />
            </FormField>
            <FormField label={t('database.dateTime')} htmlFor={`${id}-time`}>
                <OptionSelect
                    id={`${id}-time`}
                    options={TIME_FORMATS.map((value) => ({ value, label: t(`database.timeFormat.${value}`) }))}
                    value={date.time}
                    onValueChange={(time) => onChange({ ...config, date: { ...date, time } })}
                />
            </FormField>
        </div>
    )
}
