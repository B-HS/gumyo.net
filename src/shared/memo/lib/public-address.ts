import { createHubUrl } from '@shared/api/hub-url'

export const PUBLIC_PATH = '/p'
const FORM_PATH = '/form'
/** Published pages without the frame of the site, which other sites may show. */
export const EMBED_PATH = '/embed'

/** The page that visitors see. The published memo itself needs no id. */
export const createPublicHref = (slug: string, pageId: string | null = null) =>
    pageId === null ? `${PUBLIC_PATH}/${slug}` : `${PUBLIC_PATH}/${slug}/${pageId}`

export const createEmbedHref = (slug: string) => `${EMBED_PATH}/${slug}`

/** The hub leads from here to the content, as long as the memo is published. */
export const createPublicFileUrl = (slug: string, fileId: string) =>
    createHubUrl(`/api/memo/public/${encodeURIComponent(slug)}/files/${encodeURIComponent(fileId)}`)

/** Where somebody answers a form. */
export const createFormHref = (viewId: string) => `${FORM_PATH}/${encodeURIComponent(viewId)}`
