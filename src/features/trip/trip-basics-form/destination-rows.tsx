'use client'
'use no memo'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Controller, useFieldArray, useFormContext } from 'react-hook-form'
import type { DestinationInput, TripBasicsFormInput, TripBasicsFormValues } from '@entities/trip/trip/trip.validate'
import { CountryCombobox } from '@features/trip/country-combobox/country-combobox'
import { createTripTextField } from '@features/trip/form-field/create-trip-text-field'
import { TripFieldError } from '@features/trip/form-field/trip-field-error'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { EMPTY_TO_NULL, FORM_GRID_CLASS } from '@features/trip/form/form-value'
import { SortableRowsSection } from '@features/trip/sortable-rows/sortable-rows-section'
import { DEFAULT_COUNTRY_CODE } from '@shared/trip/constants/countries'

const EMPTY_DESTINATION = { countryCode: DEFAULT_COUNTRY_CODE, city: null } satisfies DestinationInput

const DestinationTextField = createTripTextField<TripBasicsFormInput>('basics')

export const DestinationRows: FC = () => {
    const t = useTranslations('tripEditor.basics')
    const { control, formState } = useFormContext<TripBasicsFormInput, unknown, TripBasicsFormValues>()
    const { fields, append, move, remove } = useFieldArray({ control, name: 'destinations', keyName: 'fieldKey' })

    const { destinations: errors } = formState.errors
    const listError = errors?.root?.message ?? errors?.message

    return (
        <SortableRowsSection
            title={t('destinationsTitle')}
            description={t('destinationsDescription')}
            addLabel={t('addCountry')}
            removeLabel={t('removeDestination')}
            emptyText={t('destinationsEmpty')}
            rowKeys={fields.map(({ fieldKey }) => fieldKey)}
            onAdd={() => append(EMPTY_DESTINATION)}
            onMove={move}
            onRemove={remove}
            foot={
                listError ? (
                    <div className='border-t border-border px-3.5 py-3'>
                        <TripFieldError message={listError} />
                    </div>
                ) : null
            }
            renderRow={(index) => (
                <div className={FORM_GRID_CLASS}>
                    <Controller
                        control={control}
                        name={`destinations.${index}.countryCode`}
                        render={({ field, fieldState }) => (
                            <TripFormField htmlFor={`destination-${index}-country`} label={t('country')} error={fieldState.error?.message}>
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
                    <DestinationTextField
                        name={`destinations.${index}.city`}
                        label={t('city')}
                        options={EMPTY_TO_NULL}
                        placeholder={t('cityPlaceholder')}
                    />
                </div>
            )}
        />
    )
}
