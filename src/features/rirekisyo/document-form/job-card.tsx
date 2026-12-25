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

const { sections, job } = RIREKISYO_MESSAGES.form
const EMPTY_JOB = {
    title: '',
    period_from: '',
    period_to: '',
    period_span: '',
    kind: '',
    role: '',
    size: '',
    content: '',
    lang: '',
    tools: '',
}

export const JobCard: FC = () => {
    const { control } = useFormContext<DocumentFormValues>()
    const { fields, append, move, remove } = useFieldArray({ control, name: 'cv.jobs', keyName: 'rowKey' })

    return (
        <FormCard title={sections.jobs}>
            <SortableFieldList
                label={sections.jobs}
                addLabel={job.add}
                rowKeys={fields.map(({ rowKey }) => rowKey)}
                onAdd={() => append(EMPTY_JOB, { shouldFocus: false })}
                onMove={move}
                renderRow={(index) => (
                    <Card className='relative gap-3 p-4'>
                        <RemoveRowButton position={index + 1} className='absolute end-1.5 top-1.5' onRemove={() => remove(index)} />
                        <DocumentTextField name={`cv.jobs.${index}.title`} label={job.title} />
                        <div className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
                            <DocumentTextField name={`cv.jobs.${index}.period_from`} label={job.from} placeholder='20/4' />
                            <DocumentTextField name={`cv.jobs.${index}.period_to`} label={job.to} placeholder='22/3' />
                            <DocumentTextField name={`cv.jobs.${index}.period_span`} label={job.span} placeholder='2年' />
                        </div>
                        <div className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
                            <DocumentTextField name={`cv.jobs.${index}.kind`} label={job.kind} />
                            <DocumentTextField name={`cv.jobs.${index}.role`} label={job.role} />
                            <DocumentTextField name={`cv.jobs.${index}.size`} label={job.size} />
                        </div>
                        <DocumentTextField name={`cv.jobs.${index}.content`} label={job.content} rows={2} />
                        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                            <DocumentTextField name={`cv.jobs.${index}.lang`} label={job.lang} rows={2} />
                            <DocumentTextField name={`cv.jobs.${index}.tools`} label={job.tools} rows={2} />
                        </div>
                    </Card>
                )}
            />
        </FormCard>
    )
}
