import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getPublicPage } from '@entities/memo/publication/public-page.server'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { PublicMemo } from '@widgets/memo/public-page/public-memo'

type EmbedPageProps = { params: Promise<{ slug: string; page?: string[] }> }

/** Search engines find the published page itself. */
export const metadata: Metadata = { robots: NO_INDEX_ROBOTS }

/** Another site has nobody signed in here, so a memo that asks for that is not there. */
const readPage = async (slug: string, pageId: string | null) => {
    try {
        return await getPublicPage(slug, pageId)
    } catch (error) {
        if (isApiError(error) && error.status === HTTP_STATUS.UNAUTHORIZED) return null
        throw error
    }
}

/** A published memo inside of another site. */
const EmbedPage: FC<EmbedPageProps> = async ({ params }) => {
    const { slug, page: path = [] } = await params
    const [pageId = null, ...rest] = path
    const page = rest.length > 0 ? null : await readPage(slug, pageId)
    return page === null ? notFound() : <PublicMemo page={page} isEmbedded />
}

export default EmbedPage
