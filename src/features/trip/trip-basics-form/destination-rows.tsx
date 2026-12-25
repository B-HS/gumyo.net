'use client'
'use no memo'

import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Controller, useFieldArray, useFormContext } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import type { DestinationInput, TripBasicsFormInput, TripBasicsFormValues } from '@entities/trip/trip/trip.validate'
import { CountryCombobox } from '@features/trip/country-combobox/country-combobox'
import { TripFieldError } from '@features/trip/form-field/trip-field-error'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { EMPTY_TO_NULL, FORM_GRID_CLASS } from '@features/trip/form/form-value'
import { SortableRow } from '@features/trip/sortable-rows/sortable-row'
import { SortableRows } from '@features/trip/sortable-rows/sortable-rows'
import { DEFAULT_COUNTRY_CODE } from '@shared/trip/constants/countries'
import { BarButton } from '@shared/ui/bar-button'
import { EmptyState } from '@shared/ui/empty-state'
import { Section } from '@shared/ui/section'

const EMPTY_DESTINATION = { countryCode: DEFAULT_COUNTRY_CODE, city: null } satisfies DestinationInput

export const DestinationRows: FC = () => {
    const t = useTranslations('tripEditor.basics')
    const { control, formState, register } = useFormContext<TripBasicsFormInput, unknown, TripBasicsFormValues>()
    const { fields, append, move, remove } = useFieldArray({ control, name: 'destinations', keyName: 'fieldKey' })

    const { destinations: errors } = formState.errors
    const listError = errors?.root?.message ?? errors?.message

    return (
        <Section
            title={t('destinationsTitle')}
            description={t('destinationsDescription')}
            count={fields.length}
            end={<BarButton label={t('addCountry')} icon={<Plus />} onClick={() => append(EMPTY_DESTINATION)} />}
            foot={
                listError ? (
                    <div className='border-t border-border px-3.5 py-3'>
                        <TripFieldError message={listError} />
                    </div>
                ) : null
            }>
            {fields.length === 0 ? (
                <EmptyState size='inline' title={t('destinationsEmpty')} />
            ) : (
                <SortableRows ids={fields.map(({ fieldKey }) => fieldKey)} onReorder={move}>
                    {fields.map(({ fieldKey }, index) => (
                        <SortableRow key={fieldKey} id={fieldKey} index={index} removeLabel={t('removeDestination')} onRemove={() => remove(index)}>
                            <div className={FORM_GRID_CLASS}>
                                <Controller
                                    control={control}
                                    name={`destinations.${index}.countryCode`}
                                    render={({ field, fieldState }) => (
                                        <TripFormField
                                            htmlFor={`destination-${index}-country`}
                                            label={t('country')}
                                            error={fieldState.error?.message}>
                                            {(controlProps) => (
                                                <CountryCombobox
                                                    {...controlProps}
                                                    ref={field.ref}
                                                    label={t('country')}
                                                    value={field.value}
                                                    onChange={field.onChange}
                                                />
                                            )}
                                        </TripFormField>
                                    )}
                                />
                                <TripFormField htmlFor={`destination-${index}-city`} label={t('city')} error={errors?.[index]?.city?.message}>
                                    {(controlProps) => (
                                        <Input
                                            {...controlProps}
                                            placeholder={t('cityPlaceholder')}
                                            {...register(`destinations.${index}.city`, EMPTY_TO_NULL)}
                                        />
                                    )}
                                </TripFormField>
                            </div>
                        </SortableRow>
                    ))}
                </SortableRows>
            )}
        </Section>
    )
}
