'use client'
'use no memo'

import { PlusIcon, Trash2Icon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC } from 'react'
import { Controller, useFieldArray, useFormContext } from 'react-hook-form'
import { EditorField } from '@/features/trip-editor/editor-field'
import { EDITOR_INPUT_CLASS, EDITOR_LABEL_LINE_CLASS } from '@/features/trip-editor/editor-form'
import type { InfoBlockInput, InfoSectionsFormInput, InfoSectionsFormValues } from '@/features/trip-editor/editor-schema'
import { InfoBlockRow } from '@/features/trip-editor/info-block-row'
import { SortableRow } from '@/features/trip-editor/sortable-row'
import { SortableRows } from '@/features/trip-editor/sortable-rows'
import { cn } from '@/shared/lib/utils'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { Label } from '@sharpening/core/components/label'
import { Switch } from '@sharpening/core/components/switch'

const EMPTY_BLOCK = { kind: 'paragraph', emphasis: null, text: null, linkLabel: null, linkUrl: null } satisfies InfoBlockInput

type InfoSectionRowProps = {
    sectionIndex: number
    onRemove: () => void
}

export const InfoSectionRow: FC<InfoSectionRowProps> = ({ sectionIndex, onRemove }) => {
    const t = useTranslations('tripEditor.infoSection')
    const { control, register, formState } = useFormContext<InfoSectionsFormInput, unknown, InfoSectionsFormValues>()
    const blocks = useFieldArray({ control, name: `items.${sectionIndex}.blocks`, keyName: 'fieldKey' })

    const errors = formState.errors.items?.[sectionIndex]
    const fieldId = `info-${sectionIndex}`

    return (
        <div className='flex flex-col gap-3'>
            <EditorField label={t('title')} htmlFor={`${fieldId}-title`} error={errors?.title?.message}>
                <Input
                    id={`${fieldId}-title`}
                    className={EDITOR_INPUT_CLASS}
                    aria-invalid={!!errors?.title}
                    {...register(`items.${sectionIndex}.title`)}
                />
            </EditorField>
            <div className='flex flex-wrap items-center gap-2'>
                <div className='me-auto flex items-center gap-2'>
                    <Controller
                        control={control}
                        name={`items.${sectionIndex}.isDefaultOpen`}
                        render={({ field }) => (
                            <Switch id={`${fieldId}-default-open`} checked={field.value ?? false} onCheckedChange={field.onChange} />
                        )}
                    />
                    <Label className={cn(EDITOR_LABEL_LINE_CLASS, 'text-xs font-medium text-muted-foreground')} htmlFor={`${fieldId}-default-open`}>
                        {t('defaultOpen')}
                    </Label>
                </div>
                <Button type='button' variant='outline' size='sm' onClick={() => blocks.append(EMPTY_BLOCK)}>
                    <PlusIcon />
                    {t('addBlock')}
                </Button>
                <Button type='button' variant='destructive' size='sm' onClick={onRemove}>
                    <Trash2Icon />
                    {t('removeSection')}
                </Button>
            </div>
            {blocks.fields.length === 0 ? (
                <p className='text-xs text-muted-foreground'>{t('empty')}</p>
            ) : (
                <SortableRows ids={blocks.fields.map((block) => block.fieldKey)} onReorder={blocks.move}>
                    {blocks.fields.map((block, blockIndex) => (
                        <SortableRow
                            key={block.fieldKey}
                            id={block.fieldKey}
                            index={blockIndex}
                            removeLabel={t('removeBlock')}
                            onRemove={() => blocks.remove(blockIndex)}>
                            <InfoBlockRow sectionIndex={sectionIndex} blockIndex={blockIndex} />
                        </SortableRow>
                    ))}
                </SortableRows>
            )}
        </div>
    )
}
