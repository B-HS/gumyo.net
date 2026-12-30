'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { cn } from '@sharpening/core/lib/cn'
import { type TripBasicsFormInput, tripBasicsFormSchema, type TripBasicsFormValues } from '@entities/trip/trip/trip.validate'
import { AirportCombobox } from '@features/trip/airport-combobox/airport-combobox'
import { createTripTextField } from '@features/trip/form-field/create-trip-text-field'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { EMPTY_TO_NULL, EMPTY_TO_NULL_NUMBER, FORM_GRID_CLASS, FORM_SECTION_CONTENT_CLASS } from '@features/trip/form/form-value'
import { TripDateField } from '@features/trip/form/trip-date-field'
import { TripForm } from '@features/trip/form/trip-form'
import { DestinationRows } from '@features/trip/trip-basics-form/destination-rows'
import { fromDateOnly } from '@shared/lib/date-only'
import { TRIP_LENGTH_MAX, TRIP_LENGTH_MIN } from '@shared/trip/constants/trip'
import { Section } from '@shared/ui/section'

export type TripBasicsFormProps = {
    /** Read only on mount. */
    defaultValues: TripBasicsFormInput
    /** Resolves with the saved values, including the ids of new destinations, and rejects when nothing was saved. */
    onSubmit: (values: TripBasicsFormValues) => Promise<TripBasicsFormInput>
}

const BasicsTextField = createTripTextField<TripBasicsFormInput>('basics')

export const TripBasicsForm: FC<TripBasicsFormProps> = ({ defaultValues, onSubmit }) => {
    const t = useTranslations('tripEditor.basics')
    const tEditor = useTranslations('tripEditor')
    const form = useForm<TripBasicsFormInput, unknown, TripBasicsFormValues>({
        resolver: zodResolver(tripBasicsFormSchema, FORM_ISSUE_OPTIONS),
        defaultValues,
    })
    const { control } = form
    const startDate = useWatch({ control, name: 'startDate' })

    return (
        <TripForm form={form} label={tEditor('tabs.basics')} onSubmit={onSubmit}>
            <Section
                title={t('overviewTitle')}
                description={t('overviewDescription')}
                contentClassName={cn(FORM_SECTION_CONTENT_CLASS, FORM_GRID_CLASS)}>
                <BasicsTextField name='title' label={t('title')} />
                <BasicsTextField name='eyebrow' label={t('eyebrow')} options={EMPTY_TO_NULL} placeholder={t('eyebrowPlaceholder')} />
                <BasicsTextField name='destination' label={t('destination')} />
                <Controller
                    control={control}
                    name='departureAirportCode'
                    render={({ field, fieldState }) => (
                        <TripFormField
                            htmlFor='basics-departure-airport'
                            label={t('departureAirport')}
                            hint={t('departureAirportHint')}
                            error={fieldState.error?.message}>
                            {(controlProps) => (
                                <AirportCombobox
                                    {...controlProps}
                                    ref={field.ref}
                                    label={t('departureAirport')}
                                    value={field.value ?? null}
                                    isClearable
                                    onChange={field.onChange}
                                />
                            )}
                        </TripFormField>
                    )}
                />
                <BasicsTextField name='periodNote' label={t('periodNote')} options={EMPTY_TO_NULL} placeholder={t('periodNotePlaceholder')} />
                <TripDateField control={control} name='startDate' label={t('startDate')} />
                <TripDateField control={control} name='endDate' label={t('endDate')} defaultMonth={fromDateOnly(startDate)} />
                <BasicsTextField
                    name='customNights'
                    label={t('nights')}
                    options={{ ...EMPTY_TO_NULL_NUMBER, deps: ['customDays'] }}
                    type='number'
                    inputMode='numeric'
                    min={TRIP_LENGTH_MIN}
                    max={TRIP_LENGTH_MAX}
                />
                <BasicsTextField
                    name='customDays'
                    label={t('days')}
                    hint={t('autoLengthHint')}
                    options={EMPTY_TO_NULL_NUMBER}
                    type='number'
                    inputMode='numeric'
                    min={TRIP_LENGTH_MIN}
                    max={TRIP_LENGTH_MAX}
                />
                <TripDateField
                    control={control}
                    name='verifiedOn'
                    label={t('verifiedOn')}
                    hint={t('verifiedOnHint')}
                    clearLabel={tEditor('noneSelected')}
                />
                <BasicsTextField name='disclaimer' label={t('disclaimer')} options={EMPTY_TO_NULL} placeholder={t('disclaimerPlaceholder')} />
            </Section>
            <DestinationRows />
            <Section title={t('noticesTitle')} description={t('noticesDescription')} contentClassName={FORM_SECTION_CONTENT_CLASS}>
                <BasicsTextField name='bufferPolicy' label={t('bufferPolicy')} options={EMPTY_TO_NULL} isMultiline />
                <BasicsTextField name='bookingNote' label={t('bookingNote')} options={EMPTY_TO_NULL} isMultiline />
                <BasicsTextField name='footerNote' label={t('footerNote')} options={EMPTY_TO_NULL} isMultiline />
            </Section>
        </TripForm>
    )
}
