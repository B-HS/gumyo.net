import type { OptionColor } from '@entities/memo/database/database.schema'

/** Quiet enough for text on it, and opaque, because the frozen cells of a table lie over the others. */
export const ROW_COLOR_CLASS = {
    gray: 'bg-[color-mix(in_oklab,var(--color-slate-400)_16%,var(--sp-background))]',
    brown: 'bg-[color-mix(in_oklab,var(--color-amber-800)_16%,var(--sp-background))]',
    orange: 'bg-[color-mix(in_oklab,var(--color-orange-500)_16%,var(--sp-background))]',
    yellow: 'bg-[color-mix(in_oklab,var(--color-amber-400)_16%,var(--sp-background))]',
    green: 'bg-[color-mix(in_oklab,var(--color-green-500)_16%,var(--sp-background))]',
    blue: 'bg-[color-mix(in_oklab,var(--color-blue-500)_16%,var(--sp-background))]',
    purple: 'bg-[color-mix(in_oklab,var(--color-purple-500)_16%,var(--sp-background))]',
    pink: 'bg-[color-mix(in_oklab,var(--color-pink-500)_16%,var(--sp-background))]',
    red: 'bg-[color-mix(in_oklab,var(--color-red-500)_16%,var(--sp-background))]',
} as const satisfies Record<OptionColor, string>
