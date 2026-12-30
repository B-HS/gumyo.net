'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { type SidebarInput, type SidebarLinkInput, sidebarSchema, type SidebarValues } from '@entities/trip/trip/trip.validate'
import { createTripTextField } from '@features/trip/form-field/create-trip-text-field'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { EMPTY_TO_NULL, FORM_GRID_CLASS, FORM_SECTION_CONTENT_CLASS, FORM_TEXTAREA_CLASS } from '@features/trip/form/form-value'
import { TripForm } from '@features/trip/form/trip-form'
import { SortableRowsSection } from '@features/trip/sortable-rows/sortable-rows-section'
import { Section } from '@shared/ui/section'

export type SidebarFormProps = {
    defaultValues: SidebarInput
    /** Resolves with the saved values including the ids of new links, and rejects when nothing was saved. */
    onSubmit: (values: SidebarValues) => Promise<SidebarInput>
}

const EMPTY_LINK = { label: '', url: '', description: null } satisfies SidebarLinkInput

const SidebarTextField = createTripTextField<SidebarInput>('sidebar')

export const SidebarForm: FC<SidebarFormProps> = ({ defaultValues, onSubmit }) => {
    const t = useTranslations('tripEditor')
    const form = useForm<SidebarInput, unknown, SidebarValues>({ resolver: zodResolver(sidebarSchema, FORM_ISSUE_OPTIONS), defaultValues })
    const { fields, append, move, remove } = useFieldArray({ control: form.control, name: 'links', keyName: 'fieldKey' })

    return (
        <TripForm form={form} label={t('tabs.sidebar')} onSubmit={onSubmit}>
            <Section title={t('sidebar.introTitle')} description={t('sidebar.introDescription')} contentClassName={FORM_SECTION_CONTENT_CLASS}>
                <SidebarTextField
                    name='sidebarNote'
                    label={t('sidebar.introLabel')}
                    options={EMPTY_TO_NULL}
                    isMultiline
                    inputClassName={FORM_TEXTAREA_CLASS}
                />
            </Section>
            <SortableRowsSection
                title={t('sidebar.linksTitle')}
                description={t('sidebar.linksDescription')}
                addLabel={t('sidebar.add')}
                removeLabel={t('sidebar.remove')}
                emptyText={t('sidebar.empty')}
                rowKeys={fields.map(({ fieldKey }) => fieldKey)}
                onAdd={() => append(EMPTY_LINK)}
                onMove={move}
                onRemove={remove}
                renderRow={(index) => (
                    <div className={FORM_GRID_CLASS}>
                        <SidebarTextField name={`links.${index}.label`} label={t('sidebar.label')} />
                        <SidebarTextField name={`links.${index}.url`} label={t('sidebar.url')} type='url' placeholder='https://' />
                        <SidebarTextField
                            name={`links.${index}.description`}
                            label={t('sidebar.description')}
                            options={EMPTY_TO_NULL}
                            className='sm:col-span-2'
                        />
                    </div>
                )}
            />
        </TripForm>
    )
}
