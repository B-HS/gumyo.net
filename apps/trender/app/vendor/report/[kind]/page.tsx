import { Empty } from '@sharpening/core/components/empty'
import { listVendorReports } from '@entities/report/report.repo'
import { PageBar } from '@features/common/page-bar'
import { ReportRow } from '@features/report/report-row'
import { ROW_GRID } from '@lib/constants'
import { notFound } from 'next/navigation'

export const revalidate = 1800

const Page = async ({ params }: { params: Promise<{ kind: string }> }) => {
    const { kind } = await params
    if (kind !== 'daily' && kind !== 'weekly') notFound()

    const reports = await listVendorReports(kind, undefined, 60)

    return (
        <>
            <PageBar title={`${kind === 'daily' ? '일일' : '주간'} 기업 리포트`} revalidatePath={`/vendor/report/${kind}`} />
            {reports.length > 0 ? (
                <div className={ROW_GRID}>
                    {reports.map((report) => (
                        <ReportRow key={report.id} report={report} />
                    ))}
                </div>
            ) : (
                <Empty title='아직 생성된 리포트가 없습니다' className='flex-1' />
            )}
        </>
    )
}

export default Page
