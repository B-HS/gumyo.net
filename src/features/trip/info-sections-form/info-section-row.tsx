'use client'

import { Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Controller, useFieldArray, useFormContext } from 'react-hook-form'
import { Button } from '@sharpening/core/components/button'
import type { InfoBlockInput, InfoSectionsFormInput, InfoSectionsFormValues } from '@features/trip/form/trip-form.schema'
import { InfoBlockRow } from '@features/trip/info-sections-form/info-block-row'
import { InfoTextField } from '@features/trip/info-sections-form/info-text-field'
import { SortableRow } from '@features/trip/sortable-rows/sortable-row'
import { SortableRows } from '@features/trip/sortable-rows/sortable-rows'
import { SwitchField } from '@shared/ui/switch-field'

export type InfoSectionRowProps = {
    sectionIndex: number
    onRemove: () => void
}

const EMPTY_BLOCK = { kind: 'paragraph', emphasis: null, text: null, linkLabel: null, linkUrl: null } satisfies InfoBlockInput

export const InfoSectionRow: FC<InfoSectionRowProps> = ({ sectionIndex, onRemove }) => {
    const t = useTranslations('tripEditor.infoSection')
    const { control } = useFormContext<InfoSectionsFormInput, unknown, InfoSectionsFormValues>()
    const { fields, append, move, remove } = useFieldArray({ control, name: `items.${sectionIndex}.blocks`, keyName: 'fieldKey' })

    return (
        <div className='flex flex-col gap-3'>
            <InfoTextField name={`items.${sectionIndex}.title`} label={t('title')} />
            <div className='flex flex-wrap items-center gap-2'>
                <Controller
                    control={control}
                    name={`items.${sectionIndex}.isDefaultOpen`}
                    render={({ field: { ref, name, value, onBlur, onChange } }) => (
                        <SwitchField
                            ref={ref}
                            id={`info-items-${sectionIndex}-isDefaultOpen`}
                            name={name}
                            label={t('defaultOpen')}
                            checked={value ?? false}
                            fieldClassName='me-auto'
                            onBlur={onBlur}
                            onCheckedChange={onChange}
                        />
                    )}
                />
                <Button type='button' variant='outline' size='sm' onClick={() => append(EMPTY_BLOCK)}>
                    <Plus aria-hidden='true' />
                    {t('addBlock')}
                </Button>
                <Button type='button' variant='destructive' size='sm' onClick={onRemove}>
                    <Trash2 aria-hidden='true' />
                    {t('removeSection')}
                </Button>
            </div>
            {fields.length === 0 ? (
                <p className='text-xs text-muted-foreground'>{t('empty')}</p>
            ) : (
                <SortableRows ids={fields.map(({ fieldKey }) => fieldKey)} className='border border-border' onReorder={move}>
                    {fields.map(({ fieldKey }, blockIndex) => (
                        <SortableRow
                            key={fieldKey}
                            id={fieldKey}
                            index={blockIndex}
                            removeLabel={t('removeBlock')}
                            onRemove={() => remove(blockIndex)}>
                            <InfoBlockRow sectionIndex={sectionIndex} blockIndex={blockIndex} />
                        </SortableRow>
                    ))}
                </SortableRows>
            )}
        </div>
    )
}
