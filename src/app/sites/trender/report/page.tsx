import type { Metadata } from 'next'
import type { FC } from 'react'
import { loadScreenData } from '@entities/trender/load-screen-data'
import { getReportList } from '@entities/trender/report/report'
import { createSearch, readFirstParam } from '@shared/lib/search-params'
import { LANG_OPTIONS, type Lang } from '@shared/trender/constants/article-filter'
import { DEFAULT_REPORT_KIND, isReportKind, REPORT_KIND_OPTIONS, type ReportKind } from '@shared/trender/constants/report'
import { parseLang } from '@shared/trender/lib/article-search'
import { BarLinkGroup } from '@shared/ui/bar-link-group'
import { FilterBar } from '@shared/ui/filter-bar'
import { PageBar } from '@shared/ui/page-bar'
import { ListFrame } from '@widgets/trender/list-frame/list-frame'
import { RefreshButton } from '@widgets/trender/refresh-button/refresh-button.client'
import { ReportList } from '@widgets/trender/report-list/report-list'
import { ScreenLoadError } from '@widgets/trender/screen-load-error/screen-load-error.client'

export const metadata: Metadata = { title: '리포트' }

const createReportHref = (search: { kind: ReportKind; lang: Lang }) => `/report${createSearch(search)}`

const ReportListPage: FC<PageProps<'/sites/trender/report'>> = async ({ searchParams }) => {
    const params = await searchParams
    const requestedKind = readFirstParam(params.kind) ?? DEFAULT_REPORT_KIND
    const kind = isReportKind(requestedKind) ? requestedKind : DEFAULT_REPORT_KIND
    const lang = parseLang(params.lang)
    const result = await loadScreenData(() => getReportList({ kind, lang }))

    return (
        <>
            <PageBar eyebrow='REPORTS' title='리포트' end={<RefreshButton target={{ type: 'reports' }} />} />
            <ListFrame
                filters={
                    <FilterBar>
                        <BarLinkGroup
                            label='주기'
                            value={kind}
                            className='shrink-0'
                            items={REPORT_KIND_OPTIONS.map(({ value, label }) => ({ value, label, href: createReportHref({ kind: value, lang }) }))}
                        />
                        <BarLinkGroup
                            label='언어'
                            value={lang}
                            className='shrink-0'
                            items={LANG_OPTIONS.map(({ value, label }) => ({
                                value,
                                label,
                                lang: value,
                                href: createReportHref({ kind, lang: value }),
                            }))}
                        />
                    </FilterBar>
                }>
                {result.success ? (
                    <ReportList reports={result.data} lang={lang} emptyTitle='조건에 맞는 리포트가 없습니다' />
                ) : (
                    <ScreenLoadError subject='report' status={result.error.status} details={result.error.details} />
                )}
            </ListFrame>
        </>
    )
}

export default ReportListPage
