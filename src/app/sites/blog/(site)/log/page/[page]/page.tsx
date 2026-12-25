import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getMessagePage } from '@entities/blog-message/blog-message'
import { getSiteSettings } from '@entities/site-settings/site-settings'
import { buildLogJsonLd } from '@features/blog/json-ld/log-json-ld'
import { LOG_COUNT_UNIT } from '@features/blog/log/log-feed.constant'
import { parseLogPageParam } from '@features/blog/log/parse-log-page-param'
import { buildLogMetadata } from '@features/blog/seo/log-metadata'
import { OWNER_USER_ID } from '@shared/blog/constants/site'
import { CountText } from '@shared/ui/count-text'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { PageBar } from '@shared/ui/page-bar'
import { SiteMain } from '@shared/ui/site-main'
import { LogPageBoard } from '@widgets/blog/log/log-page-board'

export const revalidate = 300
export const dynamic = 'error'

type LogListPageProps = PageProps<'/sites/blog/log/page/[page]'>

const readPageNumber = async (params: LogListPageProps['params']) => parseLogPageParam((await params).page) ?? notFound()

export const generateMetadata = async ({ params }: LogListPageProps) => buildLogMetadata(await readPageNumber(params), await getSiteSettings())

const LogListPage: FC<LogListPageProps> = async ({ params }) => {
    const pageNumber = await readPageNumber(params)
    const [page, siteSettings] = await Promise.all([getMessagePage(OWNER_USER_ID, pageNumber), getSiteSettings()])

    return (
        <SiteMain data-page='log'>
            <JsonLdScript graph={buildLogJsonLd(page.content, pageNumber, siteSettings)} />
            <PageBar eyebrow='LOG' title='로그' count={<CountText value={page.totalElements} unit={LOG_COUNT_UNIT} />} />
            <LogPageBoard page={page} pageNumber={pageNumber} />
        </SiteMain>
    )
}

export default LogListPage
