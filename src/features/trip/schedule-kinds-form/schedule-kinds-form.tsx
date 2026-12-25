'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRef, useState, type ComponentProps, type FC } from 'react'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import type { ScheduleKindInput, ScheduleKindsSaveValues } from '@entities/trip/trip/trip.validate'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { EMPTY_TO_NULL } from '@features/trip/form/form-value'
import { TripForm } from '@features/trip/form/trip-form'
import { scheduleKindsFormSchema, type ScheduleKindsFormInput, type ScheduleKindsFormValues } from '@features/trip/form/trip-form.schema'
import { TripFieldError } from '@features/trip/form-field/trip-field-error'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { SCHEDULE_KIND_SWATCH_CLASS } from '@features/trip/schedule-kind/schedule-kind.constant'
import { KindDeleteDialog, type KindDeleteDialogProps } from '@features/trip/schedule-kinds-form/kind-delete-dialog'
import {
    countKindUsage,
    resolveKindReplacements,
    type KindReplacements,
    type KindUsage,
} from '@features/trip/schedule-kinds-form/resolve-kind-replacements'
import { SortableRow } from '@features/trip/sortable-rows/sortable-row'
import { SortableRows } from '@features/trip/sortable-rows/sortable-rows'
import { SCHEDULE_KIND_COLOR_TOKENS, SCHEDULE_KIND_MIN_COUNT } from '@shared/trip/constants/trip'
import { BarButton } from '@shared/ui/bar-button'
import { Section } from '@shared/ui/section'
import { SwatchSelect } from '@shared/ui/swatch-select'

export type ScheduleKindsFormProps = {
    defaultValues: ScheduleKindInput[]
    /** Number of saved schedule items by kind id. */
    usageByKindId: KindUsage
    /** Resolves with the kinds as they were saved, including the ids of new ones, and rejects when nothing was saved. */
    onSubmit: (values: ScheduleKindsSaveValues) => Promise<ScheduleKindInput[]>
}

type DeleteTarget = Pick<KindDeleteDialogProps, 'name' | 'usage' | 'options'> & { fieldKey: string; id: string | undefined }

const createEmptyKind = () =>
    ({ key: crypto.randomUUID(), label: '', legendLabel: '', colorToken: 'muted', bufferLabel: null }) satisfies ScheduleKindInput

const getSavedIds = (kinds: readonly { id?: string }[]) => kinds.flatMap(({ id }) => id ?? [])

export const ScheduleKindsForm: FC<ScheduleKindsFormProps> = ({ defaultValues, usageByKindId, onSubmit }) => {
    const addButtonRef = useRef<HTMLButtonElement>(null)

    const [replacements, setReplacements] = useState<KindReplacements>({})
    const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const t = useTranslations('tripEditor.kinds')
    const form = useForm<ScheduleKindsFormInput, unknown, ScheduleKindsFormValues>({
        resolver: zodResolver(scheduleKindsFormSchema, FORM_ISSUE_OPTIONS),
        defaultValues: { items: defaultValues },
    })
    const { control, register, formState } = form
    const { fields, append, move, remove } = useFieldArray({ control, name: 'items', keyName: 'fieldKey' })
    const items = useWatch({ control, name: 'items' })

    const itemErrors = formState.errors.items
    const isRemovable = fields.length > SCHEDULE_KIND_MIN_COUNT
    const colorOptions = SCHEDULE_KIND_COLOR_TOKENS.map((token) => ({
        value: token,
        label: t(`colors.${token}`),
        swatch: { className: SCHEDULE_KIND_SWATCH_CLASS[token] },
    }))

    const getTextFieldProps = (index: number, name: 'label' | 'legendLabel' | 'bufferLabel') =>
        ({ htmlFor: `kind-${index}-${name}`, error: itemErrors?.[index]?.[name]?.message }) satisfies Partial<ComponentProps<typeof TripFormField>>

    const handleRequestDelete = (index: number) => {
        const field = fields[index]
        if (!field) return

        const usage = field.id ? countKindUsage(field.id, usageByKindId, replacements, getSavedIds(fields)) : { total: 0, moved: 0 }
        const options = fields.flatMap(({ id, label }, optionIndex) =>
            id && optionIndex !== index ? { value: id, label: items[optionIndex]?.label ?? label } : [],
        )

        setDeleteTarget({ fieldKey: field.fieldKey, id: field.id, name: items[index]?.label ?? field.label, usage, options })
        setIsDeleteOpen(true)
    }

    const handleDelete = (replacementId: string | null) => {
        if (!deleteTarget) return

        const { fieldKey, id } = deleteTarget
        const keptIds = getSavedIds(fields.filter((field) => field.fieldKey !== fieldKey))

        if (id) setReplacements(resolveKindReplacements({ removedId: id, replacementId, replacements, keptIds }))
        remove(fields.findIndex((field) => field.fieldKey === fieldKey))
    }

    const handleCloseAutoFocus = (event: Event) => {
        if (fields.some(({ fieldKey }) => fieldKey === deleteTarget?.fieldKey)) return

        event.preventDefault()
        addButtonRef.current?.focus()
    }

    const handleSubmit = async ({ items: kinds }: ScheduleKindsFormValues) => {
        const keptIds = getSavedIds(kinds)
        const removals = Object.entries(replacements).filter(([removedId]) => !keptIds.includes(removedId))

        return { items: await onSubmit({ kinds, replacements: Object.fromEntries(removals) }) }
    }

    return (
        <TripForm form={form} label={t('title')} onSubmit={handleSubmit}>
            <Section
                title={t('title')}
                description={t('description')}
                count={fields.length}
                end={<BarButton ref={addButtonRef} label={t('add')} icon={<Plus />} onClick={() => append(createEmptyKind())} />}>
                {itemErrors?.root?.message ? (
                    <div className='border-b border-border px-3.5 py-3'>
                        <TripFieldError message={itemErrors.root.message} />
                    </div>
                ) : null}
                <SortableRows ids={fields.map(({ fieldKey }) => fieldKey)} onReorder={move}>
                    {fields.map(({ fieldKey }, index) => (
                        <SortableRow
                            key={fieldKey}
                            id={fieldKey}
                            index={index}
                            removeLabel={t('remove')}
                            onRemove={isRemovable ? () => handleRequestDelete(index) : undefined}>
                            <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                                <TripFormField {...getTextFieldProps(index, 'label')} label={t('name')}>
                                    {(controlProps) => (
                                        <Input {...controlProps} placeholder={t('namePlaceholder')} {...register(`items.${index}.label`)} />
                                    )}
                                </TripFormField>
                                <TripFormField {...getTextFieldProps(index, 'legendLabel')} label={t('legend')}>
                                    {(controlProps) => (
                                        <Input {...controlProps} placeholder={t('legendPlaceholder')} {...register(`items.${index}.legendLabel`)} />
                                    )}
                                </TripFormField>
                                <Controller
                                    control={control}
                                    name={`items.${index}.colorToken`}
                                    render={({ field, fieldState }) => (
                                        <TripFormField htmlFor={`kind-${index}-colorToken`} label={t('color')} error={fieldState.error?.message}>
                                            {(controlProps) => (
                                                <SwatchSelect
                                                    {...controlProps}
                                                    className='w-full'
                                                    options={colorOptions}
                                                    value={field.value ?? 'muted'}
                                                    onValueChange={field.onChange}
                                                />
                                            )}
                                        </TripFormField>
                                    )}
                                />
                                <TripFormField {...getTextFieldProps(index, 'bufferLabel')} label={t('buffer')}>
                                    {(controlProps) => (
                                        <Input
                                            {...controlProps}
                                            placeholder={t('bufferPlaceholder')}
                                            {...register(`items.${index}.bufferLabel`, EMPTY_TO_NULL)}
                                        />
                                    )}
                                </TripFormField>
                            </div>
                        </SortableRow>
                    ))}
                </SortableRows>
            </Section>
            {deleteTarget ? (
                <KindDeleteDialog
                    key={deleteTarget.fieldKey}
                    open={isDeleteOpen}
                    name={deleteTarget.name}
                    usage={deleteTarget.usage}
                    options={deleteTarget.options}
                    onOpenChange={setIsDeleteOpen}
                    onConfirm={handleDelete}
                    onCloseAutoFocus={handleCloseAutoFocus}
                />
            ) : null}
        </TripForm>
    )
}
