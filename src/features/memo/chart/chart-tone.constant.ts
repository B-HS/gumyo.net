import type { OptionColor } from '@entities/memo/database/database.schema'

/** The marks of a chart take the color of the text around them, so that boxes, lines and slices can share it. */
export const CHART_TONE_CLASS = ['text-chart-1', 'text-chart-2', 'text-chart-3', 'text-chart-4', 'text-chart-5'] as const

/** For what has no color of its own any more. */
export const REST_TONE_CLASS = 'text-muted-foreground'

export const OPTION_TONE_CLASS = {
    gray: 'text-slate-400',
    brown: 'text-amber-800',
    orange: 'text-orange-500',
    yellow: 'text-amber-400',
    green: 'text-green-500',
    blue: 'text-blue-500',
    purple: 'text-purple-500',
    pink: 'text-pink-500',
    red: 'text-red-500',
} as const satisfies Record<OptionColor, string>
