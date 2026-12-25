import 'server-only'
import { tagListApiSchema } from '@entities/tag/tag.schema'
import { fetchAsViewer, fetchPublic } from '@shared/api/hub-server-fetch'

const TAG_LIST_PATH = '/api/blog/tags'

export const TAG_CACHE_TAG = 'tags'

export const getTagList = async () => fetchPublic(TAG_LIST_PATH, tagListApiSchema, { tags: [TAG_CACHE_TAG] })

/** Lists every tag for the signed-in editor, including the ones without a public post. */
export const getAdminTagList = async () => fetchAsViewer(TAG_LIST_PATH, tagListApiSchema)
