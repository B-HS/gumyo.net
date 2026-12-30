import type { ConnectionOf } from '@entities/hub-memo/hub-memo.schema'
import { SITES } from '@shared/constants/site'
import type { Locale } from '@shared/i18n/locale'

const LOCALE_PATHS: Partial<Record<Locale, string>> = SITES.mail.localePathPrefix

export const createBlogEditorHref = (postId: number) => `${SITES.blog.origin}/edit/${postId}`

export const createStorageFolderHref = (folderId: string | null) =>
    `${SITES.storage.origin}/storage${folderId === null ? '' : `?${new URLSearchParams({ folder: folderId }).toString()}`}`

/** Where the other end of a connection is read. The events and files open in the memo app itself. */
export const createConnectionHref = (connection: ConnectionOf<'mail' | 'article' | 'post'>, locale: Locale) => {
    if (connection.kind === 'article') return `${SITES.trender.origin}/article/${connection.articleId}`
    if (connection.kind === 'post') return createBlogEditorHref(connection.postId)
    const search = new URLSearchParams({
        ...(connection.detail === null ? {} : { accountId: String(connection.detail.accountId) }),
        messageId: String(connection.messageId),
    })
    return `${SITES.mail.origin}${LOCALE_PATHS[locale] ?? LOCALE_PATHS[SITES.mail.defaultLocale]}/mail?${search.toString()}`
}
