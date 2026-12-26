import type { FC } from 'react'
import type { DashboardRivals } from '@entities/rbms/dashboard/dashboard.schema'
import { Link } from '@shared/i18n/navigation'
import { toPercent } from '@shared/lib/math'
import { getPlayerPath } from '@shared/rbms/constants/route'
import { formatCount } from '@shared/ui/format-count'

type RivalVersus = DashboardRivals['versus'][number] & { name: string }

export type RivalVersusListProps = {
    rows: readonly RivalVersus[]
    label: string
    describeRow: (row: RivalVersus) => string
    noCommonLabel: string
}

/** One row per rival: the name, and the common charts split into wins, draws and losses of the player's best EX score against the rival's. */
export const RivalVersusList: FC<RivalVersusListProps> = ({ rows, label, describeRow, noCommonLabel }) => (
    <ul data-slot='rival-versus-list' aria-label={label} className='flex flex-col gap-1.5'>
        {rows.map((row) => (
            <li key={row.login_id} className='grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-2 text-xs leading-normal'>
                <Link
                    href={getPlayerPath(row.login_id)}
                    prefetch={false}
                    title={row.name}
                    className='truncate outline-none hover:underline focus-visible:ring-1 focus-visible:ring-ring'>
                    {row.name}
                </Link>
                {row.common === 0 ? (
                    <span className='truncate text-2xs text-muted-foreground'>{noCommonLabel}</span>
                ) : (
                    <span role='img' aria-label={describeRow(row)} className='flex min-w-0 items-center gap-1.5'>
                        <span className='flex h-2 min-w-0 flex-1 overflow-hidden bg-muted'>
                            <span className='bg-primary' style={{ width: `${toPercent(row.wins, row.common)}%` }} />
                            <span className='bg-muted-foreground/50' style={{ width: `${toPercent(row.draws, row.common)}%` }} />
                        </span>
                        <span className='shrink-0 font-mono text-2xs text-muted-foreground tabular-nums'>
                            {formatCount(row.wins)}-{formatCount(row.draws)}-{formatCount(row.losses)}
                        </span>
                    </span>
                )}
            </li>
        ))}
    </ul>
)
