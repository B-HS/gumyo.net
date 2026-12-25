'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { NativeSelect } from '@sharpening/core/components/native-select'
import type { FlightInput, FlightValues } from '@entities/trip/trip/trip.validate'
import { AirportCombobox } from '@features/trip/airport-combobox/airport-combobox'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { EMPTY_TO_NULL } from '@features/trip/form/form-value'
import { TripForm } from '@features/trip/form/trip-form'
import { flightsFormSchema, type FlightsFormInput, type FlightsFormValues } from '@features/trip/form/trip-form.schema'
import { SortableRow } from '@features/trip/sortable-rows/sortable-row'
import { SortableRows } from '@features/trip/sortable-rows/sortable-rows'
import { FLIGHT_DIRECTIONS } from '@shared/trip/constants/trip'
import { BarButton } from '@shared/ui/bar-button'
import { EmptyState } from '@shared/ui/empty-state'
import { Section } from '@shared/ui/section'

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
            <Section
                title={t('title')}
                description={t('description')}
                count={fields.length}
                end={<BarButton label={t('add')} icon={<Plus />} onClick={() => append(EMPTY_FLIGHT)} />}>
                {fields.length === 0 ? (
                    <EmptyState size='inline' title={t('empty')} />
                ) : (
                    <SortableRows ids={fields.map(({ fieldKey }) => fieldKey)} onReorder={move}>
                        {fields.map(({ fieldKey }, index) => (
                            <SortableRow key={fieldKey} id={fieldKey} index={index} removeLabel={t('remove')} onRemove={() => remove(index)}>
                                <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                                    <TripFormField
                                        htmlFor={`flight-${index}-direction`}
                                        label={t('direction')}
                                        error={errors.items?.[index]?.direction?.message}>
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
                                    <TripFormField
                                        htmlFor={`flight-${index}-label`}
                                        label={t('label')}
                                        error={errors.items?.[index]?.label?.message}
                                        className='lg:col-span-3'>
                                        {(controlProps) => (
                                            <Input {...controlProps} placeholder={t('labelPlaceholder')} {...register(`items.${index}.label`)} />
                                        )}
                                    </TripFormField>
                                    <Controller
                                        control={form.control}
                                        name={`items.${index}.departCode`}
                                        render={({ field, fieldState }) => (
                                            <TripFormField
                                                htmlFor={`flight-${index}-depart-code`}
                                                label={t('departAirport')}
                                                error={fieldState.error?.message}>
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
                                    <TripFormField
                                        htmlFor={`flight-${index}-depart-time`}
                                        label={t('departTime')}
                                        error={errors.items?.[index]?.departTime?.message}>
                                        {(controlProps) => (
                                            <Input
                                                {...controlProps}
                                                className='font-mono'
                                                placeholder='16:10'
                                                {...register(`items.${index}.departTime`)}
                                            />
                                        )}
                                    </TripFormField>
                                    <TripFormField
                                        htmlFor={`flight-${index}-depart-terminal`}
                                        label={t('departTerminal')}
                                        error={errors.items?.[index]?.departTerminal?.message}>
                                        {(controlProps) => (
                                            <Input
                                                {...controlProps}
                                                placeholder={t('departTerminalPlaceholder')}
                                                {...register(`items.${index}.departTerminal`, EMPTY_TO_NULL)}
                                            />
                                        )}
                                    </TripFormField>
                                    <TripFormField
                                        htmlFor={`flight-${index}-flight-number`}
                                        label={t('flightNumber')}
                                        error={errors.items?.[index]?.flightNumber?.message}>
                                        {(controlProps) => (
                                            <Input
                                                {...controlProps}
                                                className='font-mono'
                                                placeholder='KE723'
                                                {...register(`items.${index}.flightNumber`, EMPTY_TO_NULL)}
                                            />
                                        )}
                                    </TripFormField>
                                    <Controller
                                        control={form.control}
                                        name={`items.${index}.arriveCode`}
                                        render={({ field, fieldState }) => (
                                            <TripFormField
                                                htmlFor={`flight-${index}-arrive-code`}
                                                label={t('arriveAirport')}
                                                error={fieldState.error?.message}>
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
                                    <TripFormField
                                        htmlFor={`flight-${index}-arrive-time`}
                                        label={t('arriveTime')}
                                        error={errors.items?.[index]?.arriveTime?.message}>
                                        {(controlProps) => (
                                            <Input
                                                {...controlProps}
                                                className='font-mono'
                                                placeholder='17:55'
                                                {...register(`items.${index}.arriveTime`)}
                                            />
                                        )}
                                    </TripFormField>
                                    <TripFormField
                                        htmlFor={`flight-${index}-arrive-terminal`}
                                        label={t('arriveTerminal')}
                                        error={errors.items?.[index]?.arriveTerminal?.message}>
                                        {(controlProps) => (
                                            <Input
                                                {...controlProps}
                                                placeholder={t('arriveTerminalPlaceholder')}
                                                {...register(`items.${index}.arriveTerminal`, EMPTY_TO_NULL)}
                                            />
                                        )}
                                    </TripFormField>
                                    <TripFormField
                                        htmlFor={`flight-${index}-note`}
                                        label={t('note')}
                                        error={errors.items?.[index]?.note?.message}
                                        className='sm:col-span-2 lg:col-span-4'>
                                        {(controlProps) => (
                                            <Input
                                                {...controlProps}
                                                placeholder={t('notePlaceholder')}
                                                {...register(`items.${index}.note`, EMPTY_TO_NULL)}
                                            />
                                        )}
                                    </TripFormField>
                                </div>
                            </SortableRow>
                        ))}
                    </SortableRows>
                )}
            </Section>
        </TripForm>
    )
}
