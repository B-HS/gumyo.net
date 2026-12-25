export const CHART_MEMO_TEXTAREA_ROWS = 4

export const CHART_CARD_GRID_CLASS_NAME = 'grid min-w-0 grid-cols-5 gap-px bg-border xl:grid-cols-6 2xl:grid-cols-7'

export const CHART_LONG_PRESS_MS = 550
export const CHART_PRESS_MOVE_TOLERANCE_PX = 10
export const CHART_LAMP_WIDTH_PX = 5
export const CHECKER_TOUCH_HINT_DISMISSED_VALUE = 'dismissed'
export const CHART_EMPTY_CELL_LAYOUTS = [
    { columns: 5, className: 'block xl:hidden' },
    { columns: 6, className: 'hidden xl:block 2xl:hidden' },
    { columns: 7, className: 'hidden 2xl:block' },
] as const

export const CHECKER_FILTER_ALL = 'all'
export const CHECKER_RANK_NONE = 'none'

export type CheckerMode = 'normal' | 'hard'

export type CheckerView = {
    mode: CheckerMode
    search: string
    difficulty: string
    version: string
    rank: string
    isPersonalOnly: boolean
    isUnplayedOnly: boolean
}

export const DEFAULT_CHECKER_FILTERS = {
    search: '',
    difficulty: CHECKER_FILTER_ALL,
    version: CHECKER_FILTER_ALL,
    rank: CHECKER_FILTER_ALL,
    isPersonalOnly: false,
    isUnplayedOnly: false,
} as const satisfies Omit<CheckerView, 'mode'>

export const DEFAULT_CHECKER_VIEW: CheckerView = { mode: 'normal', ...DEFAULT_CHECKER_FILTERS }
