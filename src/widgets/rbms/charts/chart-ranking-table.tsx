import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { ScoreRecord } from '@entities/rbms/score/score.schema'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { LampLabel } from '@features/rbms/lamp/lamp-label'
import { RowLink } from '@features/rbms/row-link/row-link'
import { DjRankText } from '@features/rbms/score/dj-rank-text'
import { ScratchAutoBadge } from '@features/rbms/scratch-auto/scratch-auto-badge'
import { getPlayerPath, getReplayPath } from '@shared/rbms/constants/route'
import { formatCount } from '@shared/ui/format-count'

export type ChartRankingTableProps = { ranking: readonly ScoreRecord[] }

const MISSING = '—'

export const ChartRankingTable: FC<ChartRankingTableProps> = ({ ranking }) => {
    const t = useTranslations('browse.chart')

    const columns: DataTableColumn<ScoreRecord>[] = [
        { key: 'rank', label: t('columns.rank'), width: 56, align: 'end', isMono: true, renderCell: ({ rank }) => rank ?? MISSING },
        {
            key: 'player',
            label: t('columns.player'),
            isFlexible: true,
            renderCell: ({ player, player_name: name, extra }) => (
                <span className='flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1'>
                    <RowLink href={getPlayerPath(player.id)} title={name} className='max-w-full truncate font-medium'>
                        {name}
                    </RowLink>
                    {extra.scratch_auto === true ? <ScratchAutoBadge /> : null}
                </span>
            ),
        },
        {
            key: 'clear',
            label: t('columns.lamp'),
            width: 144,
            renderCell: ({ clear, assist_grade: assistGrade }) => <LampLabel lamp={clear} assistGrade={assistGrade} />,
        },
        {
            key: 'dj_rank',
            label: t('columns.djRank'),
            width: 64,
            hideBelow: 'sm',
            renderCell: ({ ex_score: exScore, total_notes: totalNotes }) => <DjRankText exScore={exScore} totalNotes={totalNotes} />,
        },
        { key: 'ex_score', label: 'EX', width: 80, align: 'end', isMono: true, renderCell: ({ ex_score: exScore }) => formatCount(exScore) },
        { key: 'minbp', label: 'BP', width: 64, align: 'end', isMono: true, renderCell: ({ minbp }) => formatCount(minbp) },
        {
            key: 'max_combo',
            label: t('columns.combo'),
            width: 80,
            align: 'end',
            isMono: true,
            hideBelow: 'md',
            renderCell: ({ max_combo: maxCombo }) => formatCount(maxCombo),
        },
        {
            key: 'played_at',
            label: t('columns.playedAt'),
            width: 144,
            align: 'end',
            hideBelow: 'md',
            renderCell: ({ played_at: playedAt }) => <EpochTime value={playedAt} />,
        },
        {
            key: 'replay',
            label: t('columns.replay'),
            width: 80,
            align: 'end',
            renderCell: ({ extra: { replay_id: replayId } }) =>
                typeof replayId === 'string' ? (
                    <RowLink href={getReplayPath(replayId)}>{t('columns.replayLink')}</RowLink>
                ) : (
                    <span className='text-muted-foreground'>{MISSING}</span>
                ),
        },
    ]

    return (
        <DataTable
            label={t('caption')}
            columns={columns}
            rows={ranking}
            getRowKey={({ player, played_at: playedAt }) => `${player.id}-${playedAt}`}
            density='auto'
        />
    )
}
