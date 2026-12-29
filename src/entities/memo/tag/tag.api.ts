import { z } from 'zod'
import { isSameTag } from '@entities/memo/tag/tag-name'
import { memoPageSchema } from '@entities/memo/page/page.schema'
import { ApiError } from '@shared/api/api-error'
import { countSchema, createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { HTTP_STATUS } from '@shared/constants/http-status'

const tagSchema = z.object({ id: z.string(), name: z.string() })
const tagsSchema = createApiDataSchema(z.array(tagSchema))
const deletionSchema = createApiDataSchema(z.object({ pageCount: countSchema, smartFolders: z.array(memoPageSchema) }))

/** The pages only carry names, so the id is looked up when something happens to a tag. */
const findTagId = async (name: string) => {
    const tags = await clientFetch(createHubUrl('/api/memo/tags'), tagsSchema)
    const tag = tags.find((other) => isSameTag(other.name, name))
    if (tag === undefined) throw new ApiError('MEMO_TAG_NOT_FOUND', name, { status: HTTP_STATUS.NOT_FOUND })
    return tag.id
}

const remove = async (name: string, isTrial: boolean) =>
    clientFetch(createHubUrl('/api/memo/tags/delete'), deletionSchema, { method: 'POST', body: { ids: [await findTagId(name)], isTrial } })

/** The hub changes the text of every memo that has the tag, and the conditions of the smart folders. */
export const tagApi = {
    /** The name of another tag puts the two together. */
    rename: async (name: string, newName: string) =>
        clientFetch(createHubUrl(`/api/memo/tags/${await findTagId(name)}`), createApiDataSchema(tagSchema), {
            method: 'PATCH',
            body: { name: newName },
        }),
    /** Tells what `remove` would do. */
    tryRemove: (name: string) => remove(name, true),
    remove: (name: string) => remove(name, false),
}
