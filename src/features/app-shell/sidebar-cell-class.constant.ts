import { BAR_CELL_STATE_CLASS } from '@shared/ui/bar-cell-class.constant'

export const SIDEBAR_CELL_CLASS = {
    EXPANDED: 'border-sidebar-border not-first:border-s',
    COLLAPSED: 'h-[calc(var(--sp-dim-sub-bar-height)-1px)] w-full border-sidebar-border not-first:h-sub-bar not-first:border-t',
} as const

export const SIDEBAR_CELL_STATE_CLASS = {
    IDLE: 'text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground data-[state=open]:bg-sidebar-accent/70 data-[state=open]:text-foreground',
    CURRENT: BAR_CELL_STATE_CLASS.CURRENT,
} as const
