'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import { cn } from '@sharpening/core/lib/cn'
import { type TripBasicsFormInput, tripBasicsFormSchema, type TripBasicsFormValues } from '@entities/trip/trip/trip.validate'
import { AirportCombobox } from '@features/trip/airport-combobox/airport-combobox'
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

const TEXTAREA_CLASS = 'field-sizing-content max-h-80 resize-none'

export const TripBasicsForm: FC<TripBasicsFormProps> = ({ defaultValues, onSubmit }) => {
    const t = useTranslations('tripEditor.basics')
    const tEditor = useTranslations('tripEditor')
    const form = useForm<TripBasicsFormInput, unknown, TripBasicsFormValues>({
        resolver: zodResolver(tripBasicsFormSchema, FORM_ISSUE_OPTIONS),
        defaultValues,
    })
    const { control, formState, register } = form
    const startDate = useWatch({ control, name: 'startDate' })

    const { errors } = formState

    return (
        <FormProvider {...form}>
            <TripForm form={form} label={tEditor('tabs.basics')} onSubmit={onSubmit}>
                <Section
                    title={t('overviewTitle')}
                    description={t('overviewDescription')}
                    contentClassName={cn(FORM_SECTION_CONTENT_CLASS, FORM_GRID_CLASS)}>
                    <TripFormField htmlFor='basics-title' label={t('title')} error={errors.title?.message}>
                        {(controlProps) => <Input {...controlProps} {...register('title')} />}
                    </TripFormField>
                    <TripFormField htmlFor='basics-eyebrow' label={t('eyebrow')} error={errors.eyebrow?.message}>
                        {(controlProps) => <Input {...controlProps} placeholder={t('eyebrowPlaceholder')} {...register('eyebrow', EMPTY_TO_NULL)} />}
                    </TripFormField>
                    <TripFormField htmlFor='basics-destination' label={t('destination')} error={errors.destination?.message}>
                        {(controlProps) => <Input {...controlProps} {...register('destination')} />}
                    </TripFormField>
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
                    <TripFormField htmlFor='basics-period-note' label={t('periodNote')} error={errors.periodNote?.message}>
                        {(controlProps) => (
                            <Input {...controlProps} placeholder={t('periodNotePlaceholder')} {...register('periodNote', EMPTY_TO_NULL)} />
                        )}
                    </TripFormField>
                    <TripDateField control={control} name='startDate' label={t('startDate')} />
                    <TripDateField control={control} name='endDate' label={t('endDate')} defaultMonth={fromDateOnly(startDate)} />
                    <TripFormField htmlFor='basics-nights' label={t('nights')} error={errors.customNights?.message}>
                        {(controlProps) => (
                            <Input
                                {...controlProps}
                                type='number'
                                inputMode='numeric'
                                min={TRIP_LENGTH_MIN}
                                max={TRIP_LENGTH_MAX}
                                {...register('customNights', { ...EMPTY_TO_NULL_NUMBER, deps: ['customDays'] })}
                            />
                        )}
                    </TripFormField>
                    <TripFormField htmlFor='basics-days' label={t('days')} hint={t('autoLengthHint')} error={errors.customDays?.message}>
                        {(controlProps) => (
                            <Input
                                {...controlProps}
                                type='number'
                                inputMode='numeric'
                                min={TRIP_LENGTH_MIN}
                                max={TRIP_LENGTH_MAX}
                                {...register('customDays', EMPTY_TO_NULL_NUMBER)}
                            />
                        )}
                    </TripFormField>
                    <TripDateField
                        control={control}
                        name='verifiedOn'
                        label={t('verifiedOn')}
                        hint={t('verifiedOnHint')}
                        clearLabel={tEditor('noneSelected')}
                    />
                    <TripFormField htmlFor='basics-disclaimer' label={t('disclaimer')} error={errors.disclaimer?.message}>
                        {(controlProps) => (
                            <Input {...controlProps} placeholder={t('disclaimerPlaceholder')} {...register('disclaimer', EMPTY_TO_NULL)} />
                        )}
                    </TripFormField>
                </Section>
                <DestinationRows />
                <Section title={t('noticesTitle')} description={t('noticesDescription')} contentClassName={FORM_SECTION_CONTENT_CLASS}>
                    <TripFormField htmlFor='basics-buffer-policy' label={t('bufferPolicy')} error={errors.bufferPolicy?.message}>
                        {(controlProps) => <Textarea {...controlProps} className={TEXTAREA_CLASS} {...register('bufferPolicy', EMPTY_TO_NULL)} />}
                    </TripFormField>
                    <TripFormField htmlFor='basics-booking-note' label={t('bookingNote')} error={errors.bookingNote?.message}>
                        {(controlProps) => <Textarea {...controlProps} className={TEXTAREA_CLASS} {...register('bookingNote', EMPTY_TO_NULL)} />}
                    </TripFormField>
                    <TripFormField htmlFor='basics-footer-note' label={t('footerNote')} error={errors.footerNote?.message}>
                        {(controlProps) => <Textarea {...controlProps} className={TEXTAREA_CLASS} {...register('footerNote', EMPTY_TO_NULL)} />}
                    </TripFormField>
                </Section>
            </TripForm>
        </FormProvider>
    )
}
