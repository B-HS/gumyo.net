'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFormContext } from 'react-hook-form'
import { cn } from '@sharpening/core/lib/cn'
import type { DayInput, DayValues } from '@entities/trip/trip/trip.validate'
import { DayTextField } from '@features/trip/day-form/day-text-field'
import { EMPTY_TO_NULL, FORM_GRID_CLASS, FORM_SECTION_CONTENT_CLASS } from '@features/trip/form/form-value'
import { TripDateField } from '@features/trip/form/trip-date-field'
import { Section } from '@shared/ui/section'

export type DayOverviewFieldsProps = { heading: string }

const GRID_SECTION_CLASS = cn(FORM_SECTION_CONTENT_CLASS, FORM_GRID_CLASS)

export const DayOverviewFields: FC<DayOverviewFieldsProps> = ({ heading }) => {
    const t = useTranslations('tripEditor.day')
    const { control } = useFormContext<DayInput, unknown, DayValues>()

    return (
        <>
            <Section title={heading} description={t('headerDescription')} contentClassName={GRID_SECTION_CLASS}>
                <TripDateField control={control} name='date' label={t('date')} />
                <DayTextField name='shortLabel' label={t('tabLabel')} placeholder='10.01' inputClassName='font-mono' />
                <DayTextField name='title' label={t('title')} />
                <DayTextField name='subtitle' label={t('subtitle')} options={EMPTY_TO_NULL} />
            </Section>
            <Section title={t('bodyTitle')} description={t('bodyDescription')} contentClassName={FORM_SECTION_CONTENT_CLASS}>
                <DayTextField name='overview' label={t('overview')} options={EMPTY_TO_NULL} isMultiline />
                <div className={FORM_GRID_CLASS}>
                    <DayTextField name='planHeadline' label={t('planHeadline')} options={EMPTY_TO_NULL} />
                    <DayTextField name='closingHeadline' label={t('closingHeadline')} options={EMPTY_TO_NULL} />
                    <DayTextField name='planNote' label={t('planNote')} options={EMPTY_TO_NULL} isMultiline />
                    <DayTextField name='closingNote' label={t('closingNote')} options={EMPTY_TO_NULL} isMultiline />
                </div>
            </Section>
            <Section title={t('summaryTitle')} description={t('summaryDescription')} contentClassName={GRID_SECTION_CLASS}>
                <DayTextField name='morningSummary' label={t('morning')} options={EMPTY_TO_NULL} />
                <DayTextField name='afternoonSummary' label={t('afternoon')} options={EMPTY_TO_NULL} />
                <DayTextField name='eveningSummary' label={t('evening')} options={EMPTY_TO_NULL} />
            </Section>
        </>
    )
}
