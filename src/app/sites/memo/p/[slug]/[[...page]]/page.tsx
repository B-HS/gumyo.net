import { notFound, redirect } from 'next/navigation'
import { cache, type FC } from 'react'
import { getPublicPage } from '@entities/memo/publication/public-page.server'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { createLoginHref } from '@shared/lib/login-path'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { LOGIN_PATH } from '@shared/memo/constants/site'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'
import { getMemoLocale } from '@shared/memo/i18n/get-memo-locale'
import { createPublicFileUrl, createPublicHref } from '@shared/memo/lib/public-address'
import { PublicMemo } from '@widgets/memo/public-page/public-memo'

type PublicPageProps = { params: Promise<{ slug: string; page?: string[] }> }

/** Some memos are only for visitors who are signed in. */
const readPage = cache(async (slug: string, pageId: string | null) => {
    try {
        return await getPublicPage(slug, pageId)
    } catch (error) {
        if (isApiError(error) && error.status === HTTP_STATUS.UNAUTHORIZED)
            redirect(createLoginHref(createPublicHref(slug, pageId), { loginPath: LOGIN_PATH }))
        throw error
    }
})

const readParams = async (params: PublicPageProps['params']) => {
    const { slug, page = [] } = await params
    const [pageId = null, ...rest] = page
    return rest.length > 0 ? null : readPage(slug, pageId)
}

export const generateMetadata = async ({ params }: PublicPageProps) => {
    const [page, locale] = await Promise.all([readParams(params), getMemoLocale()])
    if (page === null) return { title: MEMO_CATALOGS[locale].memo.lostTitle, robots: NO_INDEX_ROBOTS }

    const { site, id, title } = page
    const isRoot = id === site.rootId
    return createPageMetadata('memo', {
        path: createPublicHref(site.slug, isRoot ? null : id),
        title: { absolute: (isRoot ? site.title : title) || MEMO_CATALOGS[locale].memo.nameless },
        description: site.description ?? undefined,
        locale,
        image: site.imageFileId === null ? undefined : { url: createPublicFileUrl(site.slug, site.imageFileId) },
        robots: site.isIndexed ? { index: true, follow: true } : NO_INDEX_ROBOTS,
    })
}

const PublicMemoPage: FC<PublicPageProps> = async ({ params }) => {
    const page = await readParams(params)
    return page === null ? notFound() : <PublicMemo page={page} />
}

export default PublicMemoPage
