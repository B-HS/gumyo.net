'use client'

import { X } from 'lucide-react'
import type { FC } from 'react'
import { useController, useFormContext } from 'react-hook-form'
import { Button } from '@sharpening/core/components/button'
import { EDITOR_ELEMENT_ID } from '@features/blog/editor/editor.constant'
import type { EditorFormValues } from '@features/blog/editor/editor-form.schema'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { OptionCombobox } from '@features/option-combobox/option-combobox'
import { CountText } from '@shared/ui/count-text'
import { FormField } from '@shared/ui/form-field'

const LABELS = {
    search: '태그 검색',
    searchPlaceholder: '태그 검색',
    list: '태그',
    empty: '태그를 찾을 수 없습니다',
    create: '"{label}" 추가',
} as const

export const EditorTagField: FC = () => {
    const { control, getValues } = useFormContext<EditorFormValues>()
    const {
        field: { ref, value, onChange },
        fieldState,
    } = useController({ control, name: 'tagIds' })
    const { tagOptions, addTag } = useEditorSession()

    const selectedTags = value.flatMap((tagId) => tagOptions.filter((tag) => tag.tagId === tagId))

    const handleCreate = async (label: string) => {
        const created = await addTag(label)
        if (!created) return

        const tagIds = getValues('tagIds')
        if (!tagIds.includes(created.tagId)) onChange([...tagIds, created.tagId])
    }

    return (
        <FormField
            label='태그'
            htmlFor={EDITOR_ELEMENT_ID.TAGS}
            labelAside={<CountText value={selectedTags.length} unit='개 선택' className='leading-none' />}
            error={fieldState.error?.message}>
            <OptionCombobox
                ref={ref}
                id={EDITOR_ELEMENT_ID.TAGS}
                isMultiple
                label='태그'
                options={tagOptions.map(({ tagId, tag, postCount }) => ({ value: String(tagId), label: tag, count: postCount }))}
                value={value.map(String)}
                placeholder='태그를 고르거나 추가하세요'
                labels={LABELS}
                aria-invalid={fieldState.invalid}
                aria-describedby={fieldState.invalid ? EDITOR_ELEMENT_ID.TAGS_ERROR : undefined}
                onChange={(values) => onChange(values.map(Number))}
                onCreate={handleCreate}
            />
            {selectedTags.length > 0 ? (
                <ul aria-label='선택한 태그' className='flex flex-wrap gap-1.5 pointer-coarse:gap-y-5'>
                    {selectedTags.map(({ tagId, tag }) => (
                        <li key={tagId} className='flex min-w-0'>
                            <Button
                                type='button'
                                variant='outline'
                                size='xs'
                                aria-label={`태그 ${tag} 빼기`}
                                onClick={() => onChange(value.filter((selectedId) => selectedId !== tagId))}
                                className='min-w-0 shrink font-mono'>
                                <span className='truncate leading-normal'>#{tag}</span>
                                <X aria-hidden='true' className='text-muted-foreground' />
                            </Button>
                        </li>
                    ))}
                </ul>
            ) : null}
        </FormField>
    )
}
