const MAX_NAMES = 12
/** In quarters of a rem. A name needs so much, and so does one of several bars that stand side by side. */
const NAME_WIDTH = 16
const BAR_WIDTH = 2.5

/** Gives every group a place that is wide enough. When there are many, only some of them have their name below. */
export const createSlots = (count: number, barsInside = 1) => {
    const every = Math.max(1, Math.ceil(count / MAX_NAMES))
    const width = Math.max(NAME_WIDTH / every, (barsInside + 1) * BAR_WIDTH)
    return { every, minWidth: `calc(var(--spacing) * ${Math.ceil(width * count)})` }
}
