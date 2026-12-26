import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { DashboardRivals } from '@entities/rbms/dashboard/dashboard.schema'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { ScratchAutoBadge } from '@features/rbms/scratch-auto/scratch-auto-badge'
import { Link } from '@shared/i18n/navigation'
import { getPlayerPath } from '@shared/rbms/constants/route'
import { formatChartTitle } from '@shared/rbms/lib/format'
import { formatCount } from '@shared/ui/format-count'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'

type RivalOvertake = DashboardRivals['overtakes'][number]

export type RivalOvertakeListProps = {
    rows: readonly RivalOvertake[]
    label: string
    describeScore: (row: RivalOvertake) => string
}

export const RivalOvertakeList: FC<RivalOvertakeListProps> = ({ rows, label, describeScore }) => {
    const t = useTranslations('pages.shared')

    return (
        <RowList label={label} hasClosingLine={false}>
            {rows.map((row) => (
                <ListRow
                    key={`${row.player.id}:${row.chart.sha256}:${row.scratch_auto}`}
                    href={`/charts/${row.chart.sha256}`}
                    linkComponent={Link}
                    title={formatChartTitle(row.chart, t('untitled'))}
                    description={
                        <Link
                            href={getPlayerPath(row.player.id)}
                            prefetch={false}
                            className='outline-none hover:underline focus-visible:ring-1 focus-visible:ring-ring'>
                            {row.player.name}
                        </Link>
                    }
                    trailing={
                        <div className='flex flex-col items-end gap-0.5 leading-normal'>
                            <span className='flex items-center gap-1.5 text-xs font-medium text-foreground'>
                                {row.scratch_auto ? <ScratchAutoBadge /> : null}
                                <span className='font-mono tabular-nums'>+{formatCount(row.ex_score - row.your_ex_score)}</span>
                            </span>
                            <span className='flex items-baseline gap-1 tabular-nums'>
                                {describeScore(row)}
                                <span aria-hidden='true'>·</span>
                                <EpochTime value={row.overtaken_at} />
                            </span>
                        </div>
                    }
                />
            ))}
        </RowList>
    )
}
