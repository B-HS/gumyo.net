'use client'

import type { FC } from 'react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import type { DocumentFormValues } from '@entities/rirekisyo/document/document-form.schema'
import { DocumentTextField } from '@features/rirekisyo/document-form/document-text-field'
import { FormCard } from '@features/rirekisyo/document-form/form-card'
import { RemoveRowButton } from '@features/rirekisyo/document-form/remove-row-button'
import { SortableFieldList } from '@features/rirekisyo/document-form/sortable-field-list'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

type HistoryCardProps = { name: 'resume.history' | 'resume.qualifications'; title: string }

const { history, add } = RIREKISYO_MESSAGES.form
const EMPTY_LINE = { year: '', month: '', content: '' }

export const HistoryCard: FC<HistoryCardProps> = ({ name, title }) => {
    const { control } = useFormContext<DocumentFormValues>()
    const { fields, append, move, remove } = useFieldArray({ control, name, keyName: 'rowKey' })

    return (
        <FormCard title={title}>
            <SortableFieldList
                label={title}
                addLabel={add(title)}
                rowKeys={fields.map(({ rowKey }) => rowKey)}
                onAdd={() => append(EMPTY_LINE, { shouldFocus: false })}
                onMove={move}
                renderRow={(index) => (
                    <div className='flex flex-wrap items-center gap-2 sm:flex-nowrap'>
                        <div className='flex w-full gap-2 sm:w-auto'>
                            <DocumentTextField
                                isLabelHidden
                                name={`${name}.${index}.year`}
                                label={history.year}
                                placeholder='令和3'
                                className='w-24'
                            />
                            <DocumentTextField
                                isLabelHidden
                                name={`${name}.${index}.month`}
                                label={history.month}
                                placeholder={history.month}
                                className='w-16'
                            />
                        </div>
                        <DocumentTextField
                            isLabelHidden
                            name={`${name}.${index}.content`}
                            label={history.content}
                            placeholder={history.content}
                            className='flex-1'
                        />
                        <RemoveRowButton position={index + 1} onRemove={() => remove(index)} />
                    </div>
                )}
            />
        </FormCard>
    )
}
