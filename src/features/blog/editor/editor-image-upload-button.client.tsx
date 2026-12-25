'use client'

import { Upload } from 'lucide-react'
import { type FC, useRef } from 'react'
import { BLOG_IMAGE_FILE_RULE } from '@entities/blog-image/blog-image.schema'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { BarButton } from '@shared/ui/bar-button'
import { FilePickerInput } from '@shared/ui/file-picker-input'

export const EditorImageUploadButton: FC = () => {
    const inputRef = useRef<HTMLInputElement>(null)

    const { uploadImageFiles, imageListState } = useEditorSession()

    return (
        <>
            <FilePickerInput
                ref={inputRef}
                accept={BLOG_IMAGE_FILE_RULE.mimeTypes.join(',')}
                multiple
                aria-label='올릴 이미지 선택'
                onSelect={uploadImageFiles}
            />
            <BarButton
                label='올리기'
                aria-label='이미지 올리기'
                icon={<Upload />}
                isCollapsible
                disabled={imageListState !== 'ready'}
                onClick={() => inputRef.current?.click()}
            />
        </>
    )
}
