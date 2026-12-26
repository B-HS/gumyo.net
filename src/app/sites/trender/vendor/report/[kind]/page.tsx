import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { loadScreenData } from '@entities/trender/load-screen-data'
import { getReportList } from '@entities/trender/report/report'
import { REPORT_KIND_OPTIONS } from '@shared/trender/constants/report'
import { ReportList } from '@widgets/trender/report-list/report-list'
import { ScreenLoadError } from '@widgets/trender/screen-load-error/screen-load-error.client'
import { VendorFrame } from '@widgets/trender/vendor-frame/vendor-frame'

type VendorReportPageProps = PageProps<'/sites/trender/vendor/report/[kind]'>

const readKind = async (params: VendorReportPageProps['params']) => {
    const { kind } = await params
    const option = REPORT_KIND_OPTIONS.find(({ value }) => value === kind) ?? notFound()
    return { kind: option.value, title: `${option.label} 기업 리포트` }
}

export const generateMetadata = async ({ params }: VendorReportPageProps): Promise<Metadata> => ({ title: (await readKind(params)).title })

const VendorReportPage: FC<VendorReportPageProps> = async ({ params }) => {
    const { kind, title } = await readKind(params)
    const result = await loadScreenData(() => getReportList({ scope: 'vendor', kind }))

    return (
        <VendorFrame title={title} refreshTarget={{ type: 'reports' }}>
            {result.success ? (
                <ReportList reports={result.data} emptyTitle='아직 생성된 리포트가 없습니다' />
            ) : (
                <ScreenLoadError subject='report' status={result.error.status} details={result.error.details} />
            )}
        </VendorFrame>
    )
}

export default VendorReportPage
