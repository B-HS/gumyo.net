import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { blogImageListQueryOptions, useDeleteBlogImage, useUploadBlogImages } from '@entities/blog-image/blog-image.query'
import { BLOG_IMAGE_ERROR_CODE, BLOG_IMAGE_FILE_RULE } from '@entities/blog-image/blog-image.schema'
import { EDITOR_TOAST } from '@features/blog/editor/editor.constant'
import type { ImageDeleteOutcome, ImageListState, UploadingImage } from '@features/blog/editor/editor.type'
import {
    IMAGE_FILE_ISSUE_MESSAGE,
    IMAGE_UPLOAD_ERROR_FALLBACK,
    IMAGE_UPLOAD_ERROR_MESSAGE,
} from '@features/blog/image-upload/image-upload-message.constant'
import { getErrorMessage, isApiError } from '@shared/api/api-error'
import { getImageFileIssue } from '@shared/lib/image-file'

/**
 * Image list of the editor. `uploadImageFile` rejects without a toast, so the caller words the failure.
 * `deleteImage` answers `inUse` without a toast when the image is shown somewhere. Ask again and pass `force`.
 */
export const useEditorImages = () => {
    const uploadSequenceRef = useRef(0)

    const [uploadingImages, setUploadingImages] = useState<readonly UploadingImage[]>([])

    const imageQuery = useQuery(blogImageListQueryOptions())
    const uploadMutation = useUploadBlogImages()
    const deleteMutation = useDeleteBlogImage()

    const resolveImageListState = (): ImageListState => {
        if (imageQuery.isPending) return 'loading'
        if (imageQuery.isError) return 'error'

        return 'ready'
    }

    const uploadImageFile = async (file: File) => {
        const { uploaded, errors } = await uploadMutation.mutateAsync([file])
        if (errors.length > 0) throw errors[0]

        return uploaded[0]
    }

    const uploadListedFile = async (file: File) => {
        const issue = getImageFileIssue(file, BLOG_IMAGE_FILE_RULE)
        if (issue) {
            toast.error(IMAGE_FILE_ISSUE_MESSAGE[issue])
            return
        }

        uploadSequenceRef.current += 1
        const uploadingId = `uploading-${uploadSequenceRef.current}`
        setUploadingImages((current) => [...current, { id: uploadingId, name: file.name }])

        try {
            await uploadImageFile(file)
            toast.success(`${file.name} 업로드 완료`)
        } catch (error) {
            toast.error(getErrorMessage(error, IMAGE_UPLOAD_ERROR_MESSAGE, IMAGE_UPLOAD_ERROR_FALLBACK))
        } finally {
            setUploadingImages((current) => current.filter(({ id }) => id !== uploadingId))
        }
    }

    const deleteImage = async (id: string, { force = false }: { force?: boolean } = {}): Promise<ImageDeleteOutcome> => {
        try {
            await deleteMutation.mutateAsync({ id, force })
            toast.success(EDITOR_TOAST.IMAGE_DELETED)
            return 'deleted'
        } catch (error) {
            if (!force && isApiError(error) && error.code === BLOG_IMAGE_ERROR_CODE.IN_USE) return 'inUse'

            toast.error(EDITOR_TOAST.IMAGE_DELETE_FAILED)
            return 'failed'
        }
    }

    return {
        images: imageQuery.data ?? [],
        uploadingImages,
        imageListState: resolveImageListState(),
        retryImageList: () => void imageQuery.refetch(),
        uploadImageFiles: (files: readonly File[]) => files.forEach((file) => void uploadListedFile(file)),
        uploadImageFile,
        deleteImage,
    }
}
