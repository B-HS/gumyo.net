import type { FC, ReactNode } from 'react'
import type { ReportListItem } from '@entities/trender/report/report.schema'
import { ReportKindBadge } from '@features/trender/report-kind-badge/report-kind-badge'
import { ReportPeriod } from '@features/trender/report-period/report-period'
import { VENDOR_LABEL } from '@shared/trender/constants/vendor'
import { LedgerRow } from '@shared/ui/ledger-row'

type ReportRowProps = { report: ReportListItem; action: ReactNode }

/** One report in a list. The list around it needs the `@container/ledger` class. */
export const ReportRow: FC<ReportRowProps> = ({ report, action }) => (
    <LedgerRow
        href={`/report/${report.id}`}
        title={report.title}
        publishedAt={report.periodEnd}
        dateSlot={<ReportPeriod report={report} />}
        prefetch={false}
        badges={<ReportKindBadge kind={report.kind} />}
        meta={report.vendor ? <span className='truncate leading-normal font-medium text-foreground'>{VENDOR_LABEL[report.vendor]}</span> : undefined}
        action={action}
    />
)
