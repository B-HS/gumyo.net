'use client'

import type { FC } from 'react'
import { useController, useFormContext } from 'react-hook-form'
import { FieldError } from '@sharpening/core/components/field'
import { EDITOR_ELEMENT_ID } from '@features/blog/editor/editor.constant'
import type { EditorFormValues } from '@features/blog/editor/editor-form.schema'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { MarkdownEditor } from '@features/blog/markdown-editor/markdown-editor.client'

export const EditorBodyField: FC = () => {
    const { control } = useFormContext<EditorFormValues>()
    const {
        field: { value, onChange },
        fieldState: { error },
    } = useController({ control, name: 'description' })
    const { bodyEditorRef, uploadImageFile } = useEditorSession()

    return (
        <MarkdownEditor
            id={EDITOR_ELEMENT_ID.BODY}
            value={value}
            onChange={onChange}
            isInvalid={error !== undefined}
            describedBy={error ? EDITOR_ELEMENT_ID.BODY_ERROR : undefined}
            error={error ? <FieldError id={EDITOR_ELEMENT_ID.BODY_ERROR}>{error.message}</FieldError> : undefined}
            uploadImage={uploadImageFile}
            handleRef={bodyEditorRef}
        />
    )
}
