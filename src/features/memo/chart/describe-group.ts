import type { DrawnGroup, DrawnSeries } from '@features/memo/chart/chart-drawing.type'

const SEPARATOR = ', '

/** Everything that a place on a chart shows, in words. */
export const describeGroup = ({ name, text, texts, group }: DrawnGroup, series: readonly DrawnSeries[]) =>
    [
        `${name} ${text}`,
        ...(series.length < 2 ? [] : series.flatMap((one, index) => (group.parts[index]?.value === null ? [] : [`${one.name} ${texts[index]}`]))),
    ].join(SEPARATOR)
