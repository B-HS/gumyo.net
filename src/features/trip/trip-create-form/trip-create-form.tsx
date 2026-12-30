'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import type { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { type TripCreateInput, tripCreateSchema, type TripCreateValues } from '@entities/trip/trip/trip.validate'
import { CountryCombobox } from '@features/trip/country-combobox/country-combobox'
import { TripFieldError } from '@features/trip/form-field/trip-field-error'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { EMPTY_TO_NULL, FORM_GRID_CLASS } from '@features/trip/form/form-value'
import { TripDateField } from '@features/trip/form/trip-date-field'
import { fromDateOnly } from '@shared/lib/date-only'
import { formatOrdinal } from '@shared/lib/format-ordinal'
import { DEFAULT_COUNTRY_CODE } from '@shared/trip/constants/countries'
import { TRIP_DESTINATION_CITY_MAX_LENGTH, TRIP_DESTINATION_MIN_COUNT } from '@shared/trip/constants/trip'
import type { MessageKey } from '@shared/trip/lib/message-key'
import { joinIds } from '@shared/ui/join-ids'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'

export type TripCreateFormProps = {
    id: string
    /** Turns off the question about unsaved input once the trip exists. */
    isCreated: boolean
    onSubmit: (values: TripCreateValues) => void
}

const ROW_NUMBER_OFFSET = 1
const EYEBROW_PLACEHOLDER = 'KANSAI / OCTOBER 2026'
const EMPTY_DESTINATION = { countryCode: DEFAULT_COUNTRY_CODE, city: null } satisfies TripCreateInput['destinations'][number]

const DEFAULT_VALUES: TripCreateInput = {
    title: '',
    destination: '',
    eyebrow: null,
    startDate: '',
    endDate: '',
    periodNote: null,
    destinations: [EMPTY_DESTINATION],
}

const TOO_LONG_KEYS = new Map<PropertyKey | undefined, MessageKey>([
    ['title', 'validation.tripTitleTooLong'],
    ['destination', 'validation.tripDestinationTooLong'],
    ['eyebrow', 'validation.tripEyebrowTooLong'],
    ['periodNote', 'validation.tripPeriodNoteTooLong'],
])

const getIssueKey = (issue: z.core.$ZodRawIssue) => {
    const field = issue.path?.at(0)
    if (field === 'title' && issue.code === 'too_small') return 'validation.titleRequired'

    return (issue.code === 'too_big' ? TOO_LONG_KEYS.get(field) : undefined) ?? FORM_ISSUE_OPTIONS.error(issue)
}

export const TripCreateForm: FC<TripCreateFormProps> = ({ id, isCreated, onSubmit }) => {
    const t = useTranslations('trips.create')
    const tSaveBar = useTranslations('saveBar')
    const { control, formState, handleSubmit, register } = useForm<TripCreateInput, unknown, TripCreateValues>({
        resolver: zodResolver(tripCreateSchema, { error: getIssueKey }),
        defaultValues: DEFAULT_VALUES,
    })
    const { fields, append, remove } = useFieldArray({ control, name: 'destinations', keyName: 'fieldKey' })
    const startDate = useWatch({ control, name: 'startDate' })

    const { errors, isDirty } = formState
    const destinationsError = errors.destinations?.root?.message ?? errors.destinations?.message
    const countryId = `${id}-country`
    const countryHintId = `${countryId}-hint`
    const countryErrorId = `${countryId}-error`

    return (
        <form id={id} noValidate className='px-3.5 py-4' onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
            <FieldGroup className='gap-4'>
                <TripFormField htmlFor={`${id}-title`} label={t('labels.title')} error={errors.title?.message}>
                    {(controlProps) => <Input {...controlProps} placeholder={t('placeholders.title')} {...register('title')} />}
                </TripFormField>
                <TripFormField htmlFor={`${id}-destination`} label={t('labels.destination')} error={errors.destination?.message}>
                    {(controlProps) => <Input {...controlProps} placeholder={t('placeholders.destination')} {...register('destination')} />}
                </TripFormField>
                <Field>
                    <FieldLabel htmlFor={`${countryId}-0`} data-invalid={destinationsError !== undefined}>
                        {t('labels.country')}
                    </FieldLabel>
                    <div className='flex flex-col gap-2'>
                        {fields.map(({ fieldKey }, index) => {
                            const rowNumber = index + ROW_NUMBER_OFFSET

                            return (
                                <div key={fieldKey} className='flex items-center gap-2'>
                                    <span aria-hidden='true' className='w-5 shrink-0 font-mono text-2xs text-muted-foreground tabular-nums'>
                                        {formatOrdinal(rowNumber)}
                                    </span>
                                    <Controller
                                        control={control}
                                        name={`destinations.${index}.countryCode`}
                                        render={({ field, fieldState }) => (
                                            <CountryCombobox
                                                ref={field.ref}
                                                id={`${countryId}-${index}`}
                                                label={`${t('labels.country')} ${rowNumber}`}
                                                className='min-w-0 flex-1'
                                                value={field.value}
                                                aria-invalid={fieldState.invalid}
                                                aria-describedby={joinIds(countryHintId, Boolean(destinationsError) && countryErrorId)}
                                                onChange={field.onChange}
                                            />
                                        )}
                                    />
                                    <Input
                                        aria-label={`${t('labels.city')} ${rowNumber}`}
                                        aria-invalid={errors.destinations?.[index]?.city !== undefined}
                                        className='min-w-0 flex-1'
                                        placeholder={t('labels.cityOptional')}
                                        maxLength={TRIP_DESTINATION_CITY_MAX_LENGTH}
                                        {...register(`destinations.${index}.city`, EMPTY_TO_NULL)}
                                    />
                                    <Button
                                        type='button'
                                        variant='ghost'
                                        size='icon-sm'
                                        className='shrink-0'
                                        aria-label={t('labels.removeCountry', { index: rowNumber })}
                                        disabled={fields.length <= TRIP_DESTINATION_MIN_COUNT}
                                        onClick={() => remove(index)}>
                                        <Trash2 aria-hidden='true' />
                                    </Button>
                                </div>
                            )
                        })}
                        <Button type='button' variant='outline' size='sm' className='w-fit' onClick={() => append(EMPTY_DESTINATION)}>
                            <Plus aria-hidden='true' />
                            {t('labels.addCountry')}
                        </Button>
                    </div>
                    <FieldDescription id={countryHintId}>{t('labels.countryHint')}</FieldDescription>
                    <TripFieldError id={countryErrorId} message={destinationsError} />
                </Field>
                <TripFormField htmlFor={`${id}-eyebrow`} label={t('labels.eyebrow')} hint={t('labels.eyebrowHint')} error={errors.eyebrow?.message}>
                    {(controlProps) => <Input {...controlProps} placeholder={EYEBROW_PLACEHOLDER} {...register('eyebrow', EMPTY_TO_NULL)} />}
                </TripFormField>
                <div className={FORM_GRID_CLASS}>
                    <TripDateField control={control} name='startDate' label={t('labels.startDate')} />
                    <TripDateField control={control} name='endDate' label={t('labels.endDate')} defaultMonth={fromDateOnly(startDate)} />
                </div>
                <TripFormField htmlFor={`${id}-period-note`} label={t('labels.periodNote')} error={errors.periodNote?.message}>
                    {(controlProps) => (
                        <Input {...controlProps} placeholder={t('placeholders.periodNote')} {...register('periodNote', EMPTY_TO_NULL)} />
                    )}
                </TripFormField>
            </FieldGroup>
            <UnsavedChangesGuard
                isDirty={isDirty && !isCreated}
                labels={{
                    title: tSaveBar('leaveTitle'),
                    description: tSaveBar('leaveDescription'),
                    confirm: tSaveBar('leaveConfirm'),
                    cancel: tSaveBar('leaveCancel'),
                }}
            />
        </form>
    )
}
