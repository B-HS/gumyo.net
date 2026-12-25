import { blogImageDeleteApiSchema, blogImageListApiSchema, blogImagePrepareApiSchema } from '@entities/blog-image/blog-image.schema'
import { sendToUploadServer, toUploadError } from '@entities/upload/send-to-upload-server'
import { createPathIdSchema } from '@shared/api/api-envelope'
import { ApiError, toApiError } from '@shared/api/api-error'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const BLOG_IMAGE_LIST_PATH = '/api/blog/images'
const IMAGE_ID_MAX_LENGTH = 255

const imageIdSchema = createPathIdSchema(IMAGE_ID_MAX_LENGTH)

const uploadBlogImage = async (file: File) => {
    const { uploadUrl, ...ticket } = await clientFetch(createHubUrl(`${BLOG_IMAGE_LIST_PATH}/prepare`), blogImagePrepareApiSchema, { method: 'POST' })
    const result = await sendToUploadServer({ uploadUrl, ticket, file })
    if (!result.ok) throw toUploadError(result)
    if (!result.url) throw new ApiError('INVALID_RESPONSE')

    return { id: ticket.assetId, url: result.url }
}

export const fetchBlogImageList = async () => fetchHub(BLOG_IMAGE_LIST_PATH, blogImageListApiSchema)

/**
 * Uploads every file and never rejects. The images that were stored and the errors of the others are returned together, both in the order of the files.
 * A rejection by the upload server has the code `UPLOAD_FAILED`, so `UNAUTHORIZED` always means that the visitor has to sign in again.
 */
export const uploadBlogImages = async (files: readonly File[]) => {
    const results = await Promise.allSettled(files.map(uploadBlogImage))

    return {
        uploaded: results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : [])),
        errors: results.flatMap((result) => (result.status === 'rejected' ? [toApiError(result.reason)] : [])),
    }
}

export const deleteBlogImage = async (id: string) => {
    await clientFetch(createHubUrl(`${BLOG_IMAGE_LIST_PATH}/${encodeURIComponent(imageIdSchema.parse(id))}`), blogImageDeleteApiSchema, {
        method: 'DELETE',
    })
}
