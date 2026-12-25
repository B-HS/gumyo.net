const MAX_BASE_PERCENT = 100
const MIN_BASE_PERCENT = 60

const mixWithForeground = (baseColor: string, index: number, count: number) => {
    const ratio = count <= 1 ? 0 : index / (count - 1)
    const basePercent = Math.round(MAX_BASE_PERCENT - (MAX_BASE_PERCENT - MIN_BASE_PERCENT) * ratio)

    return `color-mix(in oklab, ${baseColor} ${basePercent}%, var(--sp-foreground))`
}

export const getRowLineColor = (index: number, count: number) => mixWithForeground('var(--sp-signal)', index, count)

export const getColumnLineColor = (index: number, count: number) => mixWithForeground('var(--sp-info)', index, count)
