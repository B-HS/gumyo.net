import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { Activity } from '@entities/rbms/activity/activity.schema'
import { ScoreRow } from '@features/rbms/score/score-row'
import { getPlayerPath } from '@shared/rbms/constants/route'
import { formatChartTitle } from '@shared/rbms/lib/format'
import { RowList } from '@shared/ui/row-list'

type ActivityListProps = { label: string; rows: readonly Activity[] }

/** Plays of several players, each with a link to its player. */
export const ActivityList: FC<ActivityListProps> = ({ label, rows }) => {
    const t = useTranslations('pages.shared')

    return (
        <RowList label={label} hasClosingLine={false}>
            {rows.map((row) => (
                <ScoreRow
                    key={row.score_id}
                    href={`/charts/${row.chart.sha256}`}
                    title={formatChartTitle(row.chart, t('untitled'))}
                    subtitle={row.player_name}
                    subtitleHref={getPlayerPath(row.player.id)}
                    lamp={row.clear}
                    assistGrade={row.assist_grade}
                    exScore={row.ex_score}
                    minBp={row.minbp}
                    playedAt={row.played_at}
                    isScratchAuto={row.scratch_auto}
                />
            ))}
        </RowList>
    )
}
