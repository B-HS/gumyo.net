import { z } from 'zod'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'

const UPLOADS_PATH = '/api/uploads'

const uploadedImageSchema = z.object({ id: z.string(), url: z.string() })

export type UploadedImage = z.infer<typeof uploadedImageSchema>

/**
 * Sends one image to the upload route of the current site. Failures are thrown as `ApiError` with the code and message of that route.
 * @param purpose - what the image is for, one of the purposes that the site's route accepts
 * @param schema - stricter check of the returned `id` and `url`
 */
export const uploadImage = async <Purpose extends string>(file: File, purpose: Purpose, schema: z.ZodType<UploadedImage> = uploadedImageSchema) => {
    const body = new FormData()
    body.append('file', file)
    body.append('purpose', purpose)

    return clientFetch(UPLOADS_PATH, createApiDataSchema(schema), { method: 'POST', body })
}
