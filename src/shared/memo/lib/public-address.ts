import { createHubUrl } from '@shared/api/hub-url'

export const PUBLIC_PATH = '/p'

/** The page that visitors see. The published memo itself needs no id. */
export const createPublicHref = (slug: string, pageId: string | null = null) =>
    pageId === null ? `${PUBLIC_PATH}/${slug}` : `${PUBLIC_PATH}/${slug}/${pageId}`

/** The hub leads from here to the content, as long as the memo is published. */
export const createPublicFileUrl = (slug: string, fileId: string) =>
    createHubUrl(`/api/memo/public/${encodeURIComponent(slug)}/files/${encodeURIComponent(fileId)}`)
