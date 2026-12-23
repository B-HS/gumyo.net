import { Empty } from '@sharpening/core/components/empty'
import { listReportsCached } from '@entities/report/report.cache'
import { PageBar } from '@features/common/page-bar'
import { ReportFilterBar } from '@features/report/report-filter-bar'
import { ReportRow } from '@features/report/report-row'
import { ROW_GRID } from '@lib/constants'
import type { Lang } from '@entities/source/provider.type'
import type { ReportKind } from '@entities/report/report.repo'

const Page = async ({ searchParams }: { searchParams: Promise<{ kind?: string; lang?: string }> }) => {
    const sp = await searchParams
    const kind: ReportKind = sp.kind === 'weekly' ? 'weekly' : 'daily'
    const lang = sp.lang === 'ja' || sp.lang === 'en' ? (sp.lang as Lang) : 'ko'
    const reports = await listReportsCached('none', kind, lang)

    return (
        <>
            <PageBar title='리포트' revalidatePath='/report' revalidateTags={['reports']}>
                <ReportFilterBar kind={kind} lang={lang} />
            </PageBar>
            {reports.length > 0 ? (
                <div className={ROW_GRID}>
                    {reports.map((report) => (
                        <ReportRow key={report.id} report={report} />
                    ))}
                </div>
            ) : (
                <Empty title='조건에 맞는 리포트가 없습니다' className='flex-1' />
            )}
        </>
    )
}

export default Page
