import { Badge } from '@sharpening/core/components/badge'
import Link from 'next/link'
import type { FC } from 'react'
import type { ReportListItem } from '@entities/report/report.repo'
import { BookmarkButton } from '@features/common/bookmark-button'
import { VENDOR_LABEL } from '@lib/constants'

type ReportRowProps = { report: ReportListItem }

export const ReportRow: FC<ReportRowProps> = ({ report }) => (
    <article className='relative flex min-w-0 flex-col gap-1.5 py-2.5 ps-3 pe-11 transition-colors hover:bg-muted/50'>
        <p className='flex items-center gap-2 text-2xs text-muted-foreground'>
            <Badge>{report.kind === 'daily' ? '일일' : '주간'}</Badge>
            {report.vendor && <span className='font-medium text-foreground'>{VENDOR_LABEL[report.vendor]}</span>}
            <time className='font-mono tabular-nums'>
                {report.kind === 'weekly' ? `${report.periodStart} ~ ${report.periodEnd}` : report.periodEnd}
            </time>
        </p>
        <Link href={`/report/${report.id}`} prefetch={false} className='line-clamp-2 text-sm font-medium after:absolute after:inset-0 after:me-10'>
            {report.title}
        </Link>
        <BookmarkButton targetType='report' targetId={report.id} className='absolute inset-e-0 top-0 h-10' />
    </article>
)
