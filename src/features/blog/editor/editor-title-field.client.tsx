'use client'
'use no memo'

import type { FC, KeyboardEvent } from 'react'
import { useFormContext, useFormState, useWatch } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { EDITOR_ELEMENT_ID, TITLE_MAX_LENGTH } from '@features/blog/editor/editor.constant'
import type { EditorFormValues } from '@features/blog/editor/editor-form.schema'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { CharacterCount } from '@shared/ui/character-count'
import { FormField } from '@shared/ui/form-field'

const TITLE_PLACEHOLDER = '제목을 입력해주세요'

export const EditorTitleField: FC = () => {
    const { register, control } = useFormContext<EditorFormValues>()
    const title = useWatch({ control, name: 'title' })
    const { errors, defaultValues } = useFormState({ control, name: 'title' })
    const { bodyEditorRef } = useEditorSession()

    const handleTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (!isConfirmEnter(event)) return

        event.preventDefault()
        bodyEditorRef.current?.focus()
    }

    return (
        <FormField
            label='제목'
            htmlFor={EDITOR_ELEMENT_ID.TITLE}
            labelAside={<CharacterCount length={title.length} maxLength={TITLE_MAX_LENGTH} />}
            error={errors.title?.message}
            className='gap-2'>
            <Input
                id={EDITOR_ELEMENT_ID.TITLE}
                placeholder={TITLE_PLACEHOLDER}
                autoComplete='off'
                defaultValue={defaultValues?.title}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? EDITOR_ELEMENT_ID.TITLE_ERROR : undefined}
                className='h-9 text-sm'
                onKeyDown={handleTitleKeyDown}
                {...register('title')}
            />
        </FormField>
    )
}
