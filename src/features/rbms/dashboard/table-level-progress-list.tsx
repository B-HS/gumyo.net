import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { DashboardLevelProgress } from '@entities/rbms/dashboard/dashboard.schema'
import { LampStackBar } from '@features/rbms/lamp/lamp-stack-bar'
import { formatCount } from '@shared/ui/format-count'

export type TableLevelProgressListProps = {
    levels: readonly DashboardLevelProgress[]
    /** Written before the name of each level, such as `★`. */
    symbol: string
    label: string
    columns: { level: string; lamps: string; played: string; cleared: string }
}

const ROW_CLASS = 'grid grid-cols-[3rem_minmax(0,1fr)_4.5rem_3rem] items-center gap-2'

/** One row per level of a difficulty table: the bar of its lamps, how many charts were played and how many were cleared. */
export const TableLevelProgressList: FC<TableLevelProgressListProps> = ({ levels, symbol, label, columns }) => (
    <div data-slot='table-level-progress-list' className='flex min-w-0 flex-col'>
        <div aria-hidden='true' className={cn(ROW_CLASS, 'h-5 text-2xs text-muted-foreground')}>
            <span className='truncate'>{columns.level}</span>
            <span className='truncate'>{columns.lamps}</span>
            <span className='truncate text-end'>{columns.played}</span>
            <span className='truncate text-end'>{columns.cleared}</span>
        </div>
        <ul aria-label={label} className='flex flex-col'>
            {levels.map(({ level, lamps, played, total, cleared }) => (
                <li key={level} className={cn(ROW_CLASS, 'h-6 font-mono text-2xs tabular-nums')}>
                    <span className='truncate font-sans text-xs font-medium'>{`${symbol}${level}`}</span>
                    <LampStackBar
                        lamps={lamps.map(({ clear, assist_grade, count }) => ({ lamp: clear, assistGrade: assist_grade, count }))}
                        className='h-2.5'
                    />
                    <span className='text-end'>
                        {formatCount(played)}/{formatCount(total)}
                    </span>
                    <span className='text-end text-muted-foreground'>{formatCount(cleared)}</span>
                </li>
            ))}
        </ul>
    </div>
)
