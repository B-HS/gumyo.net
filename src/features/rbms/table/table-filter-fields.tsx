'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { FieldLabel } from '@sharpening/core/components/field'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect, type OptionSelectOption } from '@shared/ui/option-select'

type SelectField = {
    options: readonly OptionSelectOption<string>[]
    value: string
    /** Its option is written muted, because it does not narrow anything. */
    defaultOption: string
    onValueChange: (value: string) => void
}

export type TableFilterFieldsProps = {
    /** `inline` fills a bar, `stacked` is the form in a sheet. */
    layout: 'inline' | 'stacked'
    from: SelectField
    to: SelectField
    lamp: SelectField & { isDisabled: boolean; hint?: string }
    sort: SelectField
}

const RANGE_MARK = '~'

/** Level range, lamp and order of a difficulty table. */
export const TableFilterFields: FC<TableFilterFieldsProps> = ({ layout, from, to, lamp, sort }) => {
    const t = useTranslations('pages.table.filter')
    const fieldId = useId()

    const levelLabelId = `${fieldId}-level`
    const lampId = `${fieldId}-lamp`
    const lampHintId = `${lampId}-hint`
    const sortId = `${fieldId}-sort`
    const { isDisabled: isLampDisabled, hint: lampHint, ...lampSelect } = lamp
    const lampProps = { ...lampSelect, 'id': lampId, 'disabled': isLampDisabled, 'aria-describedby': lampHint ? lampHintId : undefined }

    if (layout === 'stacked')
        return (
            <div className='flex min-w-0 flex-col gap-4'>
                <div role='group' aria-labelledby={levelLabelId} className='flex min-w-0 flex-col gap-1.5'>
                    <FieldLabel asChild className='leading-4'>
                        <span id={levelLabelId}>{t('level')}</span>
                    </FieldLabel>
                    <div className='flex items-center gap-2'>
                        <OptionSelect {...from} aria-label={t('fromLevel')} className='min-w-0 flex-1' />
                        <span aria-hidden='true' className='text-xs text-muted-foreground'>
                            {RANGE_MARK}
                        </span>
                        <OptionSelect {...to} aria-label={t('toLevel')} className='min-w-0 flex-1' />
                    </div>
                </div>
                <FormField label={t('lamp')} htmlFor={lampId} hint={lampHint}>
                    <OptionSelect {...lampProps} />
                </FormField>
                <FormField label={t('sort')} htmlFor={sortId}>
                    <OptionSelect {...sort} id={sortId} />
                </FormField>
            </div>
        )

    const labelClassName = 'flex shrink-0 items-center ps-3 text-2xs whitespace-nowrap text-muted-foreground'

    return (
        <>
            <div role='group' aria-labelledby={levelLabelId} className='flex shrink-0 items-stretch'>
                <span id={levelLabelId} className={labelClassName}>
                    {t('level')}
                </span>
                <OptionSelect {...from} variant='bar' aria-label={t('fromLevel')} className='border-e-0' />
                <span aria-hidden='true' className='flex items-center text-2xs text-muted-foreground'>
                    {RANGE_MARK}
                </span>
                <OptionSelect {...to} variant='bar' aria-label={t('toLevel')} />
            </div>
            <label htmlFor={lampId} className={labelClassName}>
                {t('lamp')}
            </label>
            <OptionSelect {...lampProps} variant='bar' className='max-w-44' />
            {lampHint ? (
                <span id={lampHintId} className='sr-only'>
                    {lampHint}
                </span>
            ) : null}
            <label htmlFor={sortId} className={labelClassName}>
                {t('sort')}
            </label>
            <OptionSelect {...sort} id={sortId} variant='bar' className='max-w-40' />
        </>
    )
}
