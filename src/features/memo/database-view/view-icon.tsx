import {
    Calendar,
    ChartColumn,
    ChartNoAxesGantt,
    ClipboardList,
    Columns3,
    LayoutDashboard,
    LayoutGrid,
    List,
    type LucideIcon,
    Map as MapIcon,
    Rows3,
    Table2,
} from 'lucide-react'
import type { FC } from 'react'
import type { ViewType } from '@entities/memo/database/database.schema'

const VIEW_ICONS = {
    table: Table2,
    board: Columns3,
    list: List,
    gallery: LayoutGrid,
    calendar: Calendar,
    timeline: ChartNoAxesGantt,
    chart: ChartColumn,
    map: MapIcon,
    feed: Rows3,
    form: ClipboardList,
    dashboard: LayoutDashboard,
} as const satisfies Record<ViewType, LucideIcon>

export const ViewIcon: FC<{ type: ViewType; className?: string }> = ({ type, className = 'size-3.5' }) => {
    const Icon = VIEW_ICONS[type]
    return <Icon aria-hidden='true' className={`block shrink-0 ${className}`} />
}
