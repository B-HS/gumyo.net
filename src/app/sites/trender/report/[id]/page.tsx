import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { loadScreenData } from '@entities/trender/load-screen-data'
import { getReport } from '@entities/trender/report/report'
import { ArticleDocument } from '@features/trender/article-document/article-document'
import { ContentView } from '@features/trender/content-view/content-view'
import { ReportKindBadge } from '@features/trender/report-kind-badge/report-kind-badge'
import { ReportPeriod } from '@features/trender/report-period/report-period'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { VENDOR_LABEL } from '@shared/trender/constants/vendor'
import { linkifyCitations } from '@shared/trender/lib/citations'
import { PageBar } from '@shared/ui/page-bar'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { BookmarkToggle } from '@widgets/trender/bookmark-toggle/bookmark-toggle.client'
import { RefreshButton } from '@widgets/trender/refresh-button/refresh-button.client'
import { ScreenLoadError } from '@widgets/trender/screen-load-error/screen-load-error.client'

type ReportPageProps = { params: Promise<{ id: string }> }

const LIST_LABEL = '리포트'
const LIST_PATH = '/report'

const loadReport = cache(async (idParam: string) => {
    const reportId = parsePositiveInt(idParam)
    if (reportId === null) notFound()

    return loadScreenData(async () => (await getReport(reportId)) ?? notFound())
})

export const generateMetadata = async ({ params }: ReportPageProps): Promise<Metadata> => {
    const { id } = await params
    const result = await loadReport(id)
    return { title: result.success ? result.data.title : LIST_LABEL }
}

const ReportPage = async ({ params }: ReportPageProps) => {
    const { id } = await params
    const result = await loadReport(id)
    const report = result.success ? result.data : null

    return (
        <>
            <PageBar
                lead={<PageBarBack href={LIST_PATH} label='리포트 목록' />}
                end={
                    report ? (
                        <>
                            <RefreshButton target={{ type: 'reports', id: report.id }} />
                            <BookmarkToggle target={{ type: 'report', id: report.id }} markTargets={{ reportIds: [report.id] }} />
                        </>
                    ) : null
                }>
                <PageBarTrail
                    label='현재 위치'
                    items={[
                        { label: LIST_LABEL, href: LIST_PATH },
                        ...(report?.vendor ? [{ label: VENDOR_LABEL[report.vendor], href: `/vendor/${report.vendor}` }] : []),
                    ]}
                />
            </PageBar>
            {report ? (
                <ArticleDocument
                    title={report.title}
                    badges={
                        <>
                            <ReportKindBadge kind={report.kind} />
                            {report.vendor ? <Badge variant='outline'>{VENDOR_LABEL[report.vendor]}</Badge> : null}
                        </>
                    }
                    facts={<ReportPeriod report={report} className='text-foreground' />}>
                    <ContentView type='report' id={report.id} content={linkifyCitations(report.markdown, report.citations)} />
                </ArticleDocument>
            ) : (
                <ScreenLoadError subject='report' headingTag='h1' />
            )}
        </>
    )
}

export default ReportPage
