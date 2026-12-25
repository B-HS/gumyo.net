import { CHART_EMPTY_CELL_LAYOUTS } from '@shared/iidx-rank/constants/checker'

/** Cells that fill the last row of the chart grid at each column count. The class shows a cell only at its own column count. */
export const getChartEmptyCells = (chartCount: number) =>
    CHART_EMPTY_CELL_LAYOUTS.flatMap(({ columns, className }) =>
        Array.from({ length: (columns - (chartCount % columns)) % columns }, (_, index) => ({ id: `${columns}-${index}`, className })),
    )
