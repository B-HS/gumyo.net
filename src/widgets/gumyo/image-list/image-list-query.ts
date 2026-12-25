import { z } from 'zod'
import { createEnumParam, pageParam, textParam } from '@shared/gumyo/lib/list-query'

export const IMAGE_LIST_PATH = '/admin/blog/images'

/** Address of the image list. Without `view` it is a grid. */
export const imageListSchema = z.object({
    q: textParam,
    usage: createEnumParam(['post', 'message', 'unused']),
    view: createEnumParam(['table']),
    page: pageParam,
})

export type ImageListQuery = z.output<typeof imageListSchema>
