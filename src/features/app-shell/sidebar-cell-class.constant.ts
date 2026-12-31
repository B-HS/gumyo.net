import { BAR_CELL_STATE_CLASS } from '@shared/ui/bar-cell-class.constant'

/** Width inside the line of the collapsed sidebar. What has it from the first frame stays in place while the sidebar narrows. */
export const SIDEBAR_RAIL_WIDTH_CLASS = 'w-[calc(var(--sp-dim-sidebar-width-icon)-1px)]'

export const SIDEBAR_CELL_CLASS = {
    EXPANDED: 'border-sidebar-border not-first:border-s',
    COLLAPSED: `h-[calc(var(--sp-dim-sub-bar-height)-1px)] border-sidebar-border not-first:h-sub-bar not-first:border-t ${SIDEBAR_RAIL_WIDTH_CLASS}`,
} as const

export const SIDEBAR_CELL_STATE_CLASS = {
    IDLE: 'text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground data-[state=open]:bg-sidebar-accent/70 data-[state=open]:text-foreground',
    CURRENT: BAR_CELL_STATE_CLASS.CURRENT,
} as const
