import { Calendar, ChartNoAxesGantt, Columns3, LayoutGrid, List, type LucideIcon, Table2 } from 'lucide-react'
import type { FC } from 'react'
import type { ViewType } from '@entities/memo/database/database.schema'

const VIEW_ICONS = {
    table: Table2,
    board: Columns3,
    list: List,
    gallery: LayoutGrid,
    calendar: Calendar,
    timeline: ChartNoAxesGantt,
} as const satisfies Record<ViewType, LucideIcon>

/** The ways to look at rows that the app can draw. */
export const DRAWN_VIEW_TYPES = ['table', 'board', 'list', 'gallery'] as const satisfies readonly ViewType[]

export const ViewIcon: FC<{ type: ViewType; className?: string }> = ({ type, className = 'size-3.5' }) => {
    const Icon = VIEW_ICONS[type]
    return <Icon aria-hidden='true' className={`block shrink-0 ${className}`} />
}
