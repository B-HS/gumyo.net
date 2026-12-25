'use client'

import type { FC } from 'react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import { Card } from '@sharpening/core/components/card'
import type { DocumentFormValues } from '@entities/rirekisyo/document/document-form.schema'
import { DocumentTextField } from '@features/rirekisyo/document-form/document-text-field'
import { FormCard } from '@features/rirekisyo/document-form/form-card'
import { RemoveRowButton } from '@features/rirekisyo/document-form/remove-row-button'
import { SortableFieldList } from '@features/rirekisyo/document-form/sortable-field-list'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

const { sections, overview } = RIREKISYO_MESSAGES.form
const EMPTY_OVERVIEW = { title: '', period: '', content: '', tech_stack: '' }

export const OverviewCard: FC = () => {
    const { control } = useFormContext<DocumentFormValues>()
    const { fields, append, move, remove } = useFieldArray({ control, name: 'cv.overview', keyName: 'rowKey' })

    return (
        <FormCard title={sections.overview}>
            <SortableFieldList
                label={sections.overview}
                addLabel={overview.add}
                rowKeys={fields.map(({ rowKey }) => rowKey)}
                onAdd={() => append(EMPTY_OVERVIEW, { shouldFocus: false })}
                onMove={move}
                renderRow={(index) => (
                    <Card className='relative gap-3 p-4'>
                        <RemoveRowButton position={index + 1} className='absolute end-1.5 top-1.5' onRemove={() => remove(index)} />
                        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                            <DocumentTextField name={`cv.overview.${index}.title`} label={overview.company} />
                            <DocumentTextField name={`cv.overview.${index}.period`} label={overview.period} placeholder='2020年4月 ～ 2022年3月' />
                        </div>
                        <DocumentTextField name={`cv.overview.${index}.content`} label={overview.content} rows={2} />
                        <DocumentTextField name={`cv.overview.${index}.tech_stack`} label={overview.techStack} rows={2} />
                    </Card>
                )}
            />
        </FormCard>
    )
}
