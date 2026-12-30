'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import type { InfoSectionInput, InfoSectionValues } from '@entities/trip/trip/trip.validate'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { TripForm } from '@features/trip/form/trip-form'
import { infoSectionsFormSchema, type InfoSectionsFormInput, type InfoSectionsFormValues } from '@features/trip/form/trip-form.schema'
import { InfoSectionRow } from '@features/trip/info-sections-form/info-section-row'
import { SortableRowsSection } from '@features/trip/sortable-rows/sortable-rows-section'

export type InfoSectionsFormProps = {
    defaultValues: InfoSectionInput[]
    /** Resolves with the sections as they were saved, including the ids of new rows, and rejects when nothing was saved. */
    onSubmit: (sections: InfoSectionValues[]) => Promise<InfoSectionInput[]>
}

const EMPTY_SECTION = { title: '', isDefaultOpen: false, blocks: [] } satisfies InfoSectionInput

export const InfoSectionsForm: FC<InfoSectionsFormProps> = ({ defaultValues, onSubmit }) => {
    const t = useTranslations('tripEditor.infoSections')
    const form = useForm<InfoSectionsFormInput, unknown, InfoSectionsFormValues>({
        resolver: zodResolver(infoSectionsFormSchema, FORM_ISSUE_OPTIONS),
        defaultValues: { items: defaultValues },
    })
    const { fields, append, move, remove } = useFieldArray({ control: form.control, name: 'items', keyName: 'fieldKey' })

    return (
        <TripForm form={form} label={t('title')} onSubmit={async ({ items }) => ({ items: await onSubmit(items) })}>
            <SortableRowsSection
                title={t('title')}
                description={t('description')}
                addLabel={t('add')}
                emptyText={t('empty')}
                rowKeys={fields.map(({ fieldKey }) => fieldKey)}
                onAdd={() => append(EMPTY_SECTION)}
                onMove={move}
                renderRow={(index) => <InfoSectionRow sectionIndex={index} onRemove={() => remove(index)} />}
            />
        </TripForm>
    )
}
