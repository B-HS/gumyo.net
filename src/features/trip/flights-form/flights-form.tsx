'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { NativeSelect } from '@sharpening/core/components/native-select'
import type { FlightInput, FlightValues } from '@entities/trip/trip/trip.validate'
import { AirportCombobox } from '@features/trip/airport-combobox/airport-combobox'
import { createTripTextField } from '@features/trip/form-field/create-trip-text-field'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { EMPTY_TO_NULL } from '@features/trip/form/form-value'
import { TripForm } from '@features/trip/form/trip-form'
import { flightsFormSchema, type FlightsFormInput, type FlightsFormValues } from '@features/trip/form/trip-form.schema'
import { SortableRowsSection } from '@features/trip/sortable-rows/sortable-rows-section'
import { FLIGHT_DIRECTIONS } from '@shared/trip/constants/trip'

export type FlightsFormProps = {
    defaultValues: FlightInput[]
    /** Resolves with the saved rows and their ids, and rejects when nothing was saved. */
    onSubmit: (values: FlightValues[]) => Promise<FlightInput[]>
}

const EMPTY_FLIGHT = {
    direction: 'outbound',
    label: '',
    departCode: '',
    departTime: '',
    departTerminal: null,
    arriveCode: '',
    arriveTime: '',
    arriveTerminal: null,
    flightNumber: null,
    note: null,
} satisfies FlightInput

const FlightTextField = createTripTextField<FlightsFormInput>('flight')

export const FlightsForm: FC<FlightsFormProps> = ({ defaultValues, onSubmit }) => {
    const t = useTranslations('tripEditor.flights')
    const form = useForm<FlightsFormInput, unknown, FlightsFormValues>({
        resolver: zodResolver(flightsFormSchema, FORM_ISSUE_OPTIONS),
        defaultValues: { items: defaultValues },
    })
    const { fields, append, move, remove } = useFieldArray({ control: form.control, name: 'items', keyName: 'fieldKey' })

    const { register, formState } = form
    const { errors } = formState

    return (
        <TripForm form={form} label={t('title')} onSubmit={async ({ items }) => ({ items: await onSubmit(items) })}>
            <SortableRowsSection
                title={t('title')}
                description={t('description')}
                addLabel={t('add')}
                removeLabel={t('remove')}
                emptyText={t('empty')}
                rowKeys={fields.map(({ fieldKey }) => fieldKey)}
                onAdd={() => append(EMPTY_FLIGHT)}
                onMove={move}
                onRemove={remove}
                renderRow={(index) => (
                    <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                        <TripFormField htmlFor={`flight-${index}-direction`} label={t('direction')} error={errors.items?.[index]?.direction?.message}>
                            {(controlProps) => (
                                <NativeSelect {...controlProps} {...register(`items.${index}.direction`)}>
                                    {FLIGHT_DIRECTIONS.map((direction) => (
                                        <option key={direction} value={direction}>
                                            {t(`directions.${direction}`)}
                                        </option>
                                    ))}
                                </NativeSelect>
                            )}
                        </TripFormField>
                        <FlightTextField
                            name={`items.${index}.label`}
                            label={t('label')}
                            placeholder={t('labelPlaceholder')}
                            className='lg:col-span-3'
                        />
                        <Controller
                            control={form.control}
                            name={`items.${index}.departCode`}
                            render={({ field, fieldState }) => (
                                <TripFormField htmlFor={`flight-${index}-depart-code`} label={t('departAirport')} error={fieldState.error?.message}>
                                    {(controlProps) => (
                                        <AirportCombobox
                                            {...controlProps}
                                            ref={field.ref}
                                            label={t('departAirport')}
                                            value={field.value}
                                            isCustomAllowed
                                            onChange={(code) => field.onChange(code ?? '')}
                                        />
                                    )}
                                </TripFormField>
                            )}
                        />
                        <FlightTextField name={`items.${index}.departTime`} label={t('departTime')} placeholder='16:10' inputClassName='font-mono' />
                        <FlightTextField
                            name={`items.${index}.departTerminal`}
                            label={t('departTerminal')}
                            options={EMPTY_TO_NULL}
                            placeholder={t('departTerminalPlaceholder')}
                        />
                        <FlightTextField
                            name={`items.${index}.flightNumber`}
                            label={t('flightNumber')}
                            options={EMPTY_TO_NULL}
                            placeholder='KE723'
                            inputClassName='font-mono'
                        />
                        <Controller
                            control={form.control}
                            name={`items.${index}.arriveCode`}
                            render={({ field, fieldState }) => (
                                <TripFormField htmlFor={`flight-${index}-arrive-code`} label={t('arriveAirport')} error={fieldState.error?.message}>
                                    {(controlProps) => (
                                        <AirportCombobox
                                            {...controlProps}
                                            ref={field.ref}
                                            label={t('arriveAirport')}
                                            value={field.value}
                                            isCustomAllowed
                                            onChange={(code) => field.onChange(code ?? '')}
                                        />
                                    )}
                                </TripFormField>
                            )}
                        />
                        <FlightTextField name={`items.${index}.arriveTime`} label={t('arriveTime')} placeholder='17:55' inputClassName='font-mono' />
                        <FlightTextField
                            name={`items.${index}.arriveTerminal`}
                            label={t('arriveTerminal')}
                            options={EMPTY_TO_NULL}
                            placeholder={t('arriveTerminalPlaceholder')}
                        />
                        <FlightTextField
                            name={`items.${index}.note`}
                            label={t('note')}
                            options={EMPTY_TO_NULL}
                            placeholder={t('notePlaceholder')}
                            className='sm:col-span-2 lg:col-span-4'
                        />
                    </div>
                )}
            />
        </TripForm>
    )
}
