'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import type { LodgingInput, LodgingValues } from '@entities/trip/trip/trip.validate'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { EMPTY_TO_NULL } from '@features/trip/form/form-value'
import { TripForm } from '@features/trip/form/trip-form'
import { lodgingsFormSchema, type LodgingsFormInput, type LodgingsFormValues } from '@features/trip/form/trip-form.schema'
import { SortableRow } from '@features/trip/sortable-rows/sortable-row'
import { SortableRows } from '@features/trip/sortable-rows/sortable-rows'
import { BarButton } from '@shared/ui/bar-button'
import { EmptyState } from '@shared/ui/empty-state'
import { Section } from '@shared/ui/section'

export type LodgingsFormProps = {
    defaultValues: LodgingInput[]
    /** Resolves with the saved rows and their ids, and rejects when nothing was saved. */
    onSubmit: (values: LodgingValues[]) => Promise<LodgingInput[]>
}

const EMPTY_LODGING = {
    name: '',
    nameLocal: null,
    address: null,
    accessNote: null,
    checkIn: null,
    checkOut: null,
    url: null,
    note: null,
} satisfies LodgingInput

export const LodgingsForm: FC<LodgingsFormProps> = ({ defaultValues, onSubmit }) => {
    const t = useTranslations('tripEditor.lodgings')
    const form = useForm<LodgingsFormInput, unknown, LodgingsFormValues>({
        resolver: zodResolver(lodgingsFormSchema, FORM_ISSUE_OPTIONS),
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
                end={<BarButton label={t('add')} icon={<Plus />} onClick={() => append(EMPTY_LODGING)} />}>
                {fields.length === 0 ? (
                    <EmptyState size='inline' title={t('empty')} />
                ) : (
                    <SortableRows ids={fields.map(({ fieldKey }) => fieldKey)} onReorder={move}>
                        {fields.map(({ fieldKey }, index) => (
                            <SortableRow key={fieldKey} id={fieldKey} index={index} removeLabel={t('remove')} onRemove={() => remove(index)}>
                                <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                                    <TripFormField htmlFor={`lodging-${index}-name`} label={t('name')} error={errors.items?.[index]?.name?.message}>
                                        {(controlProps) => <Input {...controlProps} {...register(`items.${index}.name`)} />}
                                    </TripFormField>
                                    <TripFormField
                                        htmlFor={`lodging-${index}-name-local`}
                                        label={t('localName')}
                                        error={errors.items?.[index]?.nameLocal?.message}>
                                        {(controlProps) => <Input {...controlProps} {...register(`items.${index}.nameLocal`, EMPTY_TO_NULL)} />}
                                    </TripFormField>
                                    <TripFormField
                                        htmlFor={`lodging-${index}-check-in`}
                                        label={t('checkIn')}
                                        error={errors.items?.[index]?.checkIn?.message}>
                                        {(controlProps) => (
                                            <Input
                                                {...controlProps}
                                                className='font-mono'
                                                placeholder='15:00'
                                                {...register(`items.${index}.checkIn`, EMPTY_TO_NULL)}
                                            />
                                        )}
                                    </TripFormField>
                                    <TripFormField
                                        htmlFor={`lodging-${index}-check-out`}
                                        label={t('checkOut')}
                                        error={errors.items?.[index]?.checkOut?.message}>
                                        {(controlProps) => (
                                            <Input
                                                {...controlProps}
                                                className='font-mono'
                                                placeholder='11:00'
                                                {...register(`items.${index}.checkOut`, EMPTY_TO_NULL)}
                                            />
                                        )}
                                    </TripFormField>
                                    <TripFormField
                                        htmlFor={`lodging-${index}-address`}
                                        label={t('address')}
                                        error={errors.items?.[index]?.address?.message}
                                        className='sm:col-span-2'>
                                        {(controlProps) => <Input {...controlProps} {...register(`items.${index}.address`, EMPTY_TO_NULL)} />}
                                    </TripFormField>
                                    <TripFormField
                                        htmlFor={`lodging-${index}-url`}
                                        label={t('link')}
                                        error={errors.items?.[index]?.url?.message}
                                        className='sm:col-span-2'>
                                        {(controlProps) => (
                                            <Input
                                                {...controlProps}
                                                type='url'
                                                placeholder='https://'
                                                {...register(`items.${index}.url`, EMPTY_TO_NULL)}
                                            />
                                        )}
                                    </TripFormField>
                                    <TripFormField
                                        htmlFor={`lodging-${index}-access-note`}
                                        label={t('access')}
                                        error={errors.items?.[index]?.accessNote?.message}
                                        className='sm:col-span-2'>
                                        {(controlProps) => (
                                            <Input
                                                {...controlProps}
                                                placeholder={t('accessPlaceholder')}
                                                {...register(`items.${index}.accessNote`, EMPTY_TO_NULL)}
                                            />
                                        )}
                                    </TripFormField>
                                    <TripFormField
                                        htmlFor={`lodging-${index}-note`}
                                        label={t('note')}
                                        error={errors.items?.[index]?.note?.message}
                                        className='sm:col-span-2'>
                                        {(controlProps) => <Input {...controlProps} {...register(`items.${index}.note`, EMPTY_TO_NULL)} />}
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
