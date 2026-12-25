import { SearchX } from 'lucide-react'
import type { FC } from 'react'
import type { ReportListItem } from '@entities/trender/report/report.schema'
import { ReportRow } from '@features/trender/report-row/report-row'
import type { Lang } from '@shared/trender/constants/article-filter'
import { EmptyState } from '@shared/ui/empty-state'
import { RowList } from '@shared/ui/row-list'
import { BookmarkToggle } from '@widgets/trender/bookmark-toggle/bookmark-toggle.client'

export type ReportListProps = {
    reports: readonly ReportListItem[]
    emptyTitle: string
    /** Language of the titles. Leave it out when the list mixes languages. */
    lang?: Lang
}

export const ReportList: FC<ReportListProps> = ({ reports, emptyTitle, lang }) => {
    if (reports.length === 0) return <EmptyState title={emptyTitle} icon={<SearchX />} />

    const markTargets = { reportIds: reports.map(({ id }) => id) }

    return (
        <div lang={lang} className='flex shrink-0 flex-col'>
            <RowList label='리포트' className='@container/ledger' listClassName='3xl:grid 3xl:grid-cols-2 3xl:*:odd:border-e'>
                {reports.map((report) => (
                    <ReportRow
                        key={report.id}
                        report={report}
                        action={<BookmarkToggle target={{ type: 'report', id: report.id }} markTargets={markTargets} rowTitle={report.title} />}
                    />
                ))}
            </RowList>
        </div>
    )
}
