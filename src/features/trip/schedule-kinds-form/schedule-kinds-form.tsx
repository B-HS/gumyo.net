'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useRef, useState, type FC } from 'react'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import type { ScheduleKindInput, ScheduleKindsSaveValues } from '@entities/trip/trip/trip.validate'
import { createTripTextField } from '@features/trip/form-field/create-trip-text-field'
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
import { SortableRowsSection } from '@features/trip/sortable-rows/sortable-rows-section'
import { SCHEDULE_KIND_COLOR_TOKENS, SCHEDULE_KIND_MIN_COUNT } from '@shared/trip/constants/trip'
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

const KindTextField = createTripTextField<ScheduleKindsFormInput>('kind')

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
    const { control, formState } = form
    const { fields, append, move, remove } = useFieldArray({ control, name: 'items', keyName: 'fieldKey' })
    const items = useWatch({ control, name: 'items' })

    const colorOptions = SCHEDULE_KIND_COLOR_TOKENS.map((token) => ({
        value: token,
        label: t(`colors.${token}`),
        swatch: { className: SCHEDULE_KIND_SWATCH_CLASS[token] },
    }))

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
            <SortableRowsSection
                title={t('title')}
                description={t('description')}
                addLabel={t('add')}
                addButtonRef={addButtonRef}
                removeLabel={t('remove')}
                rowKeys={fields.map(({ fieldKey }) => fieldKey)}
                onAdd={() => append(createEmptyKind())}
                onMove={move}
                onRemove={fields.length > SCHEDULE_KIND_MIN_COUNT ? handleRequestDelete : undefined}
                lead={
                    formState.errors.items?.root?.message ? (
                        <div className='border-b border-border px-3.5 py-3'>
                            <TripFieldError message={formState.errors.items.root.message} />
                        </div>
                    ) : null
                }
                renderRow={(index) => (
                    <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                        <KindTextField name={`items.${index}.label`} label={t('name')} placeholder={t('namePlaceholder')} />
                        <KindTextField name={`items.${index}.legendLabel`} label={t('legend')} placeholder={t('legendPlaceholder')} />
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
                        <KindTextField
                            name={`items.${index}.bufferLabel`}
                            label={t('buffer')}
                            options={EMPTY_TO_NULL}
                            placeholder={t('bufferPlaceholder')}
                        />
                    </div>
                )}
            />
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
