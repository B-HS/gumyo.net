import { Badge } from '@sharpening/core/components/badge'
import Link from 'next/link'
import type { FC } from 'react'
import type { ReportListItem } from '@entities/report/report.repo'

type ReportSummaryProps = { reports: ReportListItem[] }

export const ReportSummary: FC<ReportSummaryProps> = ({ reports }) => (
    <ul>
        {reports.map((report) => (
            <li key={report.id} className='border-b border-border last:border-b-0'>
                <Link
                    href={`/report/${report.id}`}
                    prefetch={false}
                    className='grid h-9 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 transition-colors hover:bg-muted/50'>
                    <Badge>{report.kind === 'daily' ? '일일' : '주간'}</Badge>
                    <span className='truncate text-xs'>{report.title}</span>
                    <time className='font-mono text-2xs text-muted-foreground tabular-nums'>{report.periodEnd}</time>
                </Link>
            </li>
        ))}
    </ul>
)
