'use client'

import type { FC } from 'react'
import { useController, useFormContext } from 'react-hook-form'
import { EDITOR_ELEMENT_ID } from '@features/blog/editor/editor.constant'
import type { EditorFormValues } from '@features/blog/editor/editor-form.schema'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { OptionCombobox } from '@features/option-combobox/option-combobox'
import { FormField } from '@shared/ui/form-field'

const LABELS = {
    search: '카테고리 검색',
    searchPlaceholder: '카테고리 검색',
    list: '카테고리',
    empty: '카테고리를 찾을 수 없습니다',
    create: '"{label}" 추가',
} as const

export const EditorCategoryField: FC = () => {
    const { control } = useFormContext<EditorFormValues>()
    const {
        field: { ref, value, onChange },
        fieldState,
    } = useController({ control, name: 'categoryId' })
    const { categoryOptions, addCategory } = useEditorSession()

    const handleCreate = async (label: string) => {
        const created = await addCategory(label)
        if (created) onChange(created.categoryId)
    }

    return (
        <FormField label='카테고리' htmlFor={EDITOR_ELEMENT_ID.CATEGORY} labelAside='필수' error={fieldState.error?.message}>
            <OptionCombobox
                ref={ref}
                id={EDITOR_ELEMENT_ID.CATEGORY}
                label='카테고리'
                options={categoryOptions.map(({ categoryId, category, postCount }) => ({
                    value: String(categoryId),
                    label: category,
                    count: postCount,
                }))}
                value={value === null ? null : String(value)}
                placeholder='카테고리를 선택하세요'
                labels={LABELS}
                aria-invalid={fieldState.invalid}
                aria-describedby={fieldState.invalid ? EDITOR_ELEMENT_ID.CATEGORY_ERROR : undefined}
                onChange={(categoryId) => onChange(Number(categoryId))}
                onCreate={handleCreate}
            />
        </FormField>
    )
}
