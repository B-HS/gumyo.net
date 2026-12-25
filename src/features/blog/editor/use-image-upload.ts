import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { BLOG_IMAGE_FILE_RULE, type UploadedBlogImage } from '@entities/blog-image/blog-image.schema'
import {
    IMAGE_FILE_ISSUE_MESSAGE,
    IMAGE_UPLOAD_ERROR_FALLBACK,
    IMAGE_UPLOAD_ERROR_MESSAGE,
} from '@features/blog/image-upload/image-upload-message.constant'
import { clampSelection } from '@features/blog/markdown-editor/clamp-selection'
import { createBlockInsertion } from '@features/blog/markdown-editor/create-block-insertion'
import { escapeMarkdownLabel } from '@features/blog/markdown-editor/escape-markdown-label'
import type { TextEdit, TextSelection } from '@features/blog/markdown-editor/markdown-editor.type'
import { getErrorMessage } from '@shared/api/api-error'
import { getImageFileIssue } from '@shared/lib/image-file'

type UseImageUploadProps = {
    readText: () => string
    readSelection: () => TextSelection
    applyEdit: (edit: TextEdit, options?: { shouldFocus?: boolean }) => void
    uploadImage: (file: File) => Promise<UploadedBlogImage>
}

const IMAGE_INSERTED_MESSAGE = '이미지가 업로드되었습니다'

export const useImageUpload = ({ readText, readSelection, applyEdit, uploadImage }: UseImageUploadProps) => {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const pendingSelectionRef = useRef<TextSelection | null>(null)
    const uploadCountRef = useRef(0)

    const [isUploading, setIsUploading] = useState(false)

    const replaceFirst = (target: string, replacement: string) => {
        const text = readText()
        const index = text.indexOf(target)
        if (index === -1) return false

        const caret = readSelection()
        const toShifted = (position: number) => {
            if (position <= index) return position

            return Math.max(index, position + replacement.length - target.length)
        }
        const nextText = `${text.slice(0, index)}${replacement}${text.slice(index + target.length)}`
        applyEdit({ text: nextText, selection: { start: toShifted(caret.start), end: toShifted(caret.end) } }, { shouldFocus: false })
        return true
    }

    const handleImageButtonClick = () => {
        pendingSelectionRef.current = readSelection()
        fileInputRef.current?.click()
    }

    const handleFilesSelect = async ([file]: File[]) => {
        if (!file) return

        const issue = getImageFileIssue(file, BLOG_IMAGE_FILE_RULE)
        if (issue) {
            toast.error(IMAGE_FILE_ISSUE_MESSAGE[issue])
            return
        }

        uploadCountRef.current += 1
        const placeholder = `[업로드 중 ${uploadCountRef.current}: ${file.name}]`
        const text = readText()
        const position = clampSelection(text, pendingSelectionRef.current ?? readSelection()).end
        const insertion = createBlockInsertion(text, position, placeholder)
        const insertedText = insertion.text.slice(position, position + insertion.text.length - text.length)
        applyEdit(insertion)
        setIsUploading(true)

        try {
            const { url } = await uploadImage(file)
            replaceFirst(placeholder, `![${escapeMarkdownLabel(file.name)}](${url})`)
            toast.success(IMAGE_INSERTED_MESSAGE)
        } catch (error) {
            if (!replaceFirst(insertedText, '')) replaceFirst(placeholder, '')
            toast.error(getErrorMessage(error, IMAGE_UPLOAD_ERROR_MESSAGE, IMAGE_UPLOAD_ERROR_FALLBACK))
        }
        setIsUploading(false)
    }

    return { fileInputRef, isUploading, handleImageButtonClick, handleFilesSelect }
}
