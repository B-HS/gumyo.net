import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { Typography } from '@sharpening/core/components/typography'
import type { TableSnapshotRecord } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { LampLabel } from '@features/rbms/lamp/lamp-label'
import { DjRankText } from '@features/rbms/score/dj-rank-text'
import { ScratchAutoBadge } from '@features/rbms/scratch-auto/scratch-auto-badge'
import { Link } from '@shared/i18n/navigation'
import { formatPercent, getMaxExScore } from '@shared/rbms/lib/format'
import { formatCount } from '@shared/ui/format-count'
import { LoadingRegion } from '@shared/ui/loading-region'

export type TableChartRecordProps = {
    record: TableSnapshotRecord | undefined
    isPending: boolean
    hasError: boolean
    /** Shown in place of the record to someone who has none, because they are signed out or have no game account. */
    prompt?: { text: string; href: string; label: string }
}

const Box: FC<PropsWithChildren> = ({ children }) => <div className='flex flex-col gap-2 border border-border p-3'>{children}</div>

/** The best record of the signed-in player on one chart. */
export const TableChartRecord: FC<TableChartRecordProps> = ({ record, isPending, hasError, prompt }) => {
    const t = useTranslations('pages.table')

    if (prompt)
        return (
            <Box>
                <Typography variant='muted'>{prompt.text}</Typography>
                <Button asChild variant='outline' size='sm' className='self-start'>
                    <Link href={prompt.href}>{prompt.label}</Link>
                </Button>
            </Box>
        )

    if (isPending)
        return (
            <LoadingRegion label={t('chartRecord.loading')}>
                <Box>
                    <Skeleton className='h-4 w-32' />
                    <Skeleton className='h-4 w-48' />
                </Box>
            </LoadingRegion>
        )

    if (hasError)
        return (
            <Box>
                <Typography variant='muted'>{t('snapshotCard.recordsFailed')}</Typography>
            </Box>
        )

    if (!record)
        return (
            <Box>
                <LampLabel lamp='NoPlay' className='text-xs' />
                <Typography variant='muted'>{t('chartRecord.noRecord')}</Typography>
            </Box>
        )

    const maxExScore = getMaxExScore(record.total_notes)
    const facts = [
        {
            id: 'ex',
            label: 'EX',
            value: (
                <>
                    {formatCount(record.ex_score)} <span className='text-muted-foreground'>({formatPercent(record.ex_score, maxExScore)})</span>
                </>
            ),
        },
        { id: 'bp', label: 'BP', value: formatCount(record.minbp) },
        {
            id: 'combo',
            label: t('chartRecord.maxCombo'),
            value: (
                <>
                    {formatCount(record.max_combo)} <span className='text-muted-foreground'>/ {formatCount(record.total_notes)}</span>
                </>
            ),
        },
        { id: 'played', label: t('chartRecord.playedAt'), value: <EpochTime value={record.played_at} className='text-foreground' /> },
    ]

    return (
        <Box>
            <div className='flex items-center justify-between gap-2'>
                <span className='flex min-w-0 items-center gap-1.5'>
                    <LampLabel lamp={record.clear} assistGrade={record.assist_grade} className='text-sm font-medium' />
                    {record.scratch_auto ? <ScratchAutoBadge /> : null}
                </span>
                <DjRankText exScore={record.ex_score} totalNotes={record.total_notes} className='shrink-0 text-sm tabular-nums' />
            </div>
            <dl className='grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2'>
                {facts.map(({ id, label, value }) => (
                    <div key={id} className='flex items-baseline justify-between gap-2'>
                        <dt className='text-muted-foreground'>{label}</dt>
                        <dd className='tabular-nums'>{value}</dd>
                    </div>
                ))}
            </dl>
        </Box>
    )
}
