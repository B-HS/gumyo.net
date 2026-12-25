'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import { type SidebarInput, type SidebarLinkInput, sidebarSchema, type SidebarValues } from '@entities/trip/trip/trip.validate'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { EMPTY_TO_NULL, FORM_GRID_CLASS, FORM_SECTION_CONTENT_CLASS, FORM_TEXTAREA_CLASS } from '@features/trip/form/form-value'
import { TripForm } from '@features/trip/form/trip-form'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { SortableRow } from '@features/trip/sortable-rows/sortable-row'
import { SortableRows } from '@features/trip/sortable-rows/sortable-rows'
import { BarButton } from '@shared/ui/bar-button'
import { EmptyState } from '@shared/ui/empty-state'
import { Section } from '@shared/ui/section'

export type SidebarFormProps = {
    defaultValues: SidebarInput
    /** Resolves with the saved values including the ids of new links, and rejects when nothing was saved. */
    onSubmit: (values: SidebarValues) => Promise<SidebarInput>
}

const EMPTY_LINK = { label: '', url: '', description: null } satisfies SidebarLinkInput

export const SidebarForm: FC<SidebarFormProps> = ({ defaultValues, onSubmit }) => {
    const t = useTranslations('tripEditor')
    const form = useForm<SidebarInput, unknown, SidebarValues>({ resolver: zodResolver(sidebarSchema, FORM_ISSUE_OPTIONS), defaultValues })
    const { fields, append, move, remove } = useFieldArray({ control: form.control, name: 'links', keyName: 'fieldKey' })
    const { errors } = form.formState

    return (
        <TripForm form={form} label={t('tabs.sidebar')} onSubmit={onSubmit}>
            <Section title={t('sidebar.introTitle')} description={t('sidebar.introDescription')} contentClassName={FORM_SECTION_CONTENT_CLASS}>
                <TripFormField htmlFor='sidebar-note' label={t('sidebar.introLabel')} error={errors.sidebarNote?.message}>
                    {(controlProps) => (
                        <Textarea {...controlProps} className={FORM_TEXTAREA_CLASS} {...form.register('sidebarNote', EMPTY_TO_NULL)} />
                    )}
                </TripFormField>
            </Section>
            <Section
                title={t('sidebar.linksTitle')}
                description={t('sidebar.linksDescription')}
                count={fields.length}
                end={<BarButton label={t('sidebar.add')} icon={<Plus />} onClick={() => append(EMPTY_LINK)} />}>
                {fields.length === 0 ? (
                    <EmptyState size='inline' title={t('sidebar.empty')} />
                ) : (
                    <SortableRows ids={fields.map(({ fieldKey }) => fieldKey)} onReorder={move}>
                        {fields.map(({ fieldKey }, index) => (
                            <SortableRow key={fieldKey} id={fieldKey} index={index} removeLabel={t('sidebar.remove')} onRemove={() => remove(index)}>
                                <div className={FORM_GRID_CLASS}>
                                    <TripFormField
                                        htmlFor={`sidebar-link-${index}-label`}
                                        label={t('sidebar.label')}
                                        error={errors.links?.[index]?.label?.message}>
                                        {(controlProps) => <Input {...controlProps} {...form.register(`links.${index}.label`)} />}
                                    </TripFormField>
                                    <TripFormField
                                        htmlFor={`sidebar-link-${index}-url`}
                                        label={t('sidebar.url')}
                                        error={errors.links?.[index]?.url?.message}>
                                        {(controlProps) => (
                                            <Input {...controlProps} type='url' placeholder='https://' {...form.register(`links.${index}.url`)} />
                                        )}
                                    </TripFormField>
                                    <TripFormField
                                        htmlFor={`sidebar-link-${index}-description`}
                                        label={t('sidebar.description')}
                                        error={errors.links?.[index]?.description?.message}
                                        className='sm:col-span-2'>
                                        {(controlProps) => (
                                            <Input {...controlProps} {...form.register(`links.${index}.description`, EMPTY_TO_NULL)} />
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
