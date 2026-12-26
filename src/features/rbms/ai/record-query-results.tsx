import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { AiRecordQueryAnswer, AiRecordQueryRow } from '@entities/rbms/ai-record-query/ai-record-query.schema'
import { MISSING_VALUE } from '@features/rbms/ai/format-ai-value'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { LampLabel } from '@features/rbms/lamp/lamp-label'
import { RowLink } from '@features/rbms/row-link/row-link'
import { ScratchAutoBadge } from '@features/rbms/scratch-auto/scratch-auto-badge'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'

type Result = NonNullable<AiRecordQueryAnswer['result']>

export type RecordQueryResultsProps = { result: Result }

const EX_RATE_DECIMALS = 2

const SUMMARY_KEY = { scores: 'summaryScores', table: 'summaryTable' } as const satisfies Record<Result['source'], string>

/** The records that meet the conditions. A chart that was never played is faint and shows NO PLAY. */
export const RecordQueryResults: FC<RecordQueryResultsProps> = ({ result: { source, rows } }) => {
    const t = useTranslations('ai.recordQueryResults')

    const columns: DataTableColumn<AiRecordQueryRow>[] = [
        {
            key: 'title',
            label: t('columnTitle'),
            isFlexible: true,
            renderCell: ({ title, artist, chart_sha256 }) => {
                const name = title || t('untitled')

                return (
                    <span className='flex min-w-0 flex-col items-start'>
                        {chart_sha256 === null ? (
                            <span title={name} className='max-w-full truncate leading-normal'>
                                {name}
                            </span>
                        ) : (
                            <RowLink href={`/charts/${chart_sha256}`} title={name} className='max-w-full truncate leading-normal'>
                                {name}
                            </RowLink>
                        )}
                        {artist ? (
                            <span title={artist} className='max-w-full truncate text-2xs leading-normal text-muted-foreground'>
                                {artist}
                            </span>
                        ) : null}
                    </span>
                )
            },
        },
        { key: 'level', label: t('columnLevel'), width: 64, renderCell: ({ table_level }) => table_level ?? MISSING_VALUE },
        {
            key: 'lamp',
            label: t('columnLamp'),
            width: 144,
            renderCell: ({ lamp, assist_grade }) => <LampLabel lamp={lamp} assistGrade={assist_grade} />,
        },
        {
            key: 'ex',
            label: 'EX',
            width: 96,
            align: 'end',
            isMono: true,
            renderCell: ({ ex_rate }) => (ex_rate === null ? MISSING_VALUE : `${ex_rate.toFixed(EX_RATE_DECIMALS)}%`),
        },
        {
            key: 'bp',
            label: 'BP',
            width: 56,
            align: 'end',
            isMono: true,
            renderCell: ({ bp }) => (bp === null ? MISSING_VALUE : formatCount(bp)),
        },
        {
            key: 'option',
            label: t('columnOption'),
            width: 136,
            hideBelow: 'md',
            renderCell: ({ random, gauge, scratch_auto }) => (
                <span className='inline-flex items-center gap-1'>
                    {random ?? MISSING_VALUE}
                    {gauge === null ? null : <span className='text-muted-foreground'>· {gauge}</span>}
                    {scratch_auto ? <ScratchAutoBadge /> : null}
                </span>
            ),
        },
        {
            key: 'played_at',
            label: t('columnPlayedAt'),
            width: 136,
            align: 'end',
            hideBelow: 'sm',
            renderCell: ({ played_at }) => (played_at === null ? MISSING_VALUE : <EpochTime value={played_at} />),
        },
    ]

    return (
        <section aria-label={t('regionLabel')} className='flex min-w-0 flex-col gap-2'>
            <p className='text-2xs leading-4 break-keep text-muted-foreground'>{t(SUMMARY_KEY[source], { count: rows.length })}</p>
            <div className='border border-border'>
                {rows.length === 0 ? (
                    <EmptyState size='section' title={t('emptyTitle')} description={t('emptyDescription')} />
                ) : (
                    <DataTable
                        label={t('caption')}
                        columns={columns}
                        rows={rows}
                        density='double'
                        getRowKey={({ score_id, chart_md5, title }) => score_id ?? `unplayed-${chart_md5 ?? title}`}
                        isRowMuted={({ score_id }) => score_id === null}
                    />
                )}
            </div>
        </section>
    )
}
