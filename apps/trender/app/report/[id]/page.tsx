import { Badge } from '@sharpening/core/components/badge'
import { getReport, getReportItems } from '@entities/report/report.repo'
import { BookmarkButton } from '@features/common/bookmark-button'
import { ContentView } from '@features/common/content-view'
import { Document } from '@features/common/document'
import { RevalidateButton } from '@features/common/revalidate-button'
import { linkifyCitations } from '@lib/citations'
import { VENDOR_LABEL } from '@lib/constants'
import { notFound } from 'next/navigation'

export const revalidate = 600

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params
    const report = await getReport(Number(id))
    if (!report) notFound()

    const items = await getReportItems(report.id)
    const rankToId = new Map(items.map((it) => [it.rank, it.articleId]))
    const markdown = linkifyCitations(report.markdown, rankToId)

    return (
        <Document
            title={report.title}
            meta={
                <>
                    <Badge>{report.kind === 'daily' ? '일일' : '주간'}</Badge>
                    {report.vendor && <span className='font-medium text-foreground'>{VENDOR_LABEL[report.vendor]}</span>}
                    <time className='font-mono tabular-nums'>
                        {report.kind === 'weekly' ? `${report.periodStart} ~ ${report.periodEnd}` : report.periodEnd}
                    </time>
                </>
            }
            actions={
                <>
                    <BookmarkButton targetType='report' targetId={report.id} />
                    <RevalidateButton path={`/report/${report.id}`} />
                </>
            }>
            <ContentView content={markdown} />
        </Document>
    )
}

export default Page
