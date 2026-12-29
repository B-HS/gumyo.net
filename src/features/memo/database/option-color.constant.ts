import type { OptionColor } from '@entities/memo/database/database.schema'

/** The same tones as the events of the calendar. */
export const OPTION_COLOR_CLASS = {
    gray: 'bg-slate-400',
    brown: 'bg-amber-800',
    orange: 'bg-orange-500',
    yellow: 'bg-amber-400',
    green: 'bg-green-500',
    blue: 'bg-blue-500',
    purple: 'bg-purple-500',
    pink: 'bg-pink-500',
    red: 'bg-red-500',
} as const satisfies Record<OptionColor, string>
