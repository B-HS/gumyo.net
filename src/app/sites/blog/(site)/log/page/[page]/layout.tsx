import { notFound, permanentRedirect } from 'next/navigation'
import type { FC } from 'react'
import { getMessagePage } from '@entities/blog-message/blog-message'
import { parseLogPageParam } from '@features/blog/log/parse-log-page-param'
import { LOG_FIRST_PAGE, LOG_PATH } from '@shared/blog/constants/log-path'
import { OWNER_USER_ID } from '@shared/blog/constants/site'

export const revalidate = 300
export const dynamic = 'error'
export const generateStaticParams = () => []

const LogPageLayout: FC<LayoutProps<'/sites/blog/log/page/[page]'>> = async ({ children, params }) => {
    const pageNumber = parseLogPageParam((await params).page)
    if (pageNumber === null) notFound()
    if (pageNumber === LOG_FIRST_PAGE) permanentRedirect(LOG_PATH)

    const { totalPages } = await getMessagePage(OWNER_USER_ID, pageNumber)
    if (pageNumber > totalPages) notFound()

    return children
}

export default LogPageLayout
