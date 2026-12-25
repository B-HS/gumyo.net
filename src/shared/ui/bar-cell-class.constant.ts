export const BAR_LINE_CLASS = {
    start: 'border-s border-border',
    end: 'border-e border-border',
    none: '',
} as const

export const BAR_CELL_STATE_CLASS = {
    IDLE: 'text-muted-foreground hover:bg-muted/60 hover:text-foreground data-[state=open]:bg-muted/60 data-[state=open]:text-foreground',
    ACTIVE: 'bg-foreground text-background hover:bg-foreground/90',
    CURRENT: 'bg-foreground text-background hover:bg-foreground hover:text-background',
    SELECTED: 'text-foreground data-[state=open]:bg-muted/60',
    BLOCKED: 'cursor-default text-muted-foreground hover:bg-transparent',
} as const

export const BAR_SCROLL_CLASS = 'items-stretch overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
