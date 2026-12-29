/** A cell by the ids of its row and its property, so that it stays the same one when others come and go. */
export type GridCell = { rowId: string; propertyId: string }

/** The cells between two corners. The keyboard moves the second one. */
export type GridRange = { from: GridCell; to: GridCell }

export type GridShape = { rowIds: readonly string[]; propertyIds: readonly string[] }

export type GridStep = { rows: number; columns: number }

export const isSameCell = (left: GridCell, right: GridCell) => left.rowId === right.rowId && left.propertyId === right.propertyId

export const createSingleRange = (cell: GridCell): GridRange => ({ from: cell, to: cell })

const clamp = (value: number, count: number) => Math.min(Math.max(value, 0), count - 1)

/** Where a range begins and ends, or `null` when one of its corners is gone. */
export const findBounds = ({ rowIds, propertyIds }: GridShape, { from, to }: GridRange) => {
    const rows = [rowIds.indexOf(from.rowId), rowIds.indexOf(to.rowId)]
    const columns = [propertyIds.indexOf(from.propertyId), propertyIds.indexOf(to.propertyId)]
    if (rows.includes(-1) || columns.includes(-1)) return null
    return { top: Math.min(...rows), bottom: Math.max(...rows), start: Math.min(...columns), end: Math.max(...columns) }
}

export type GridBounds = NonNullable<ReturnType<typeof findBounds>>

export const isWithinBounds = (bounds: GridBounds | null, row: number, column: number) =>
    bounds !== null && row >= bounds.top && row <= bounds.bottom && column >= bounds.start && column <= bounds.end

/** The cell some steps away, or the one at the edge. */
export const moveCell = ({ rowIds, propertyIds }: GridShape, cell: GridCell, { rows, columns }: GridStep): GridCell => {
    const row = clamp(rowIds.indexOf(cell.rowId) + rows, rowIds.length)
    const column = clamp(propertyIds.indexOf(cell.propertyId) + columns, propertyIds.length)
    return { rowId: rowIds[row] ?? cell.rowId, propertyId: propertyIds[column] ?? cell.propertyId }
}

/** The next cell as the Tab key goes: along the row and on to the next one. `null` at the end of the grid. */
export const findNextCell = ({ rowIds, propertyIds }: GridShape, cell: GridCell, step: 1 | -1): GridCell | null => {
    const index = rowIds.indexOf(cell.rowId) * propertyIds.length + propertyIds.indexOf(cell.propertyId) + step
    const rowId = rowIds[Math.floor(index / propertyIds.length)]
    const propertyId = propertyIds[index % propertyIds.length]
    return rowId === undefined || propertyId === undefined ? null : { rowId, propertyId }
}

const STEPS: Readonly<Record<string, GridStep>> = {
    ArrowUp: { rows: -1, columns: 0 },
    ArrowDown: { rows: 1, columns: 0 },
    ArrowLeft: { rows: 0, columns: -1 },
    ArrowRight: { rows: 0, columns: 1 },
    Home: { rows: 0, columns: Number.NEGATIVE_INFINITY },
    End: { rows: 0, columns: Number.POSITIVE_INFINITY },
    PageUp: { rows: -10, columns: 0 },
    PageDown: { rows: 10, columns: 0 },
}

/** How far a key moves the chosen cell. With the modifier key it goes to the edge. */
export const getGridStep = (key: string, isToEdge: boolean): GridStep | null => {
    const step = STEPS[key]
    if (step === undefined) return null
    if (!isToEdge) return step
    if (key === 'Home' || key === 'End') {
        const edge = key === 'Home' ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY
        return { rows: edge, columns: edge }
    }
    return {
        rows: step.rows === 0 ? 0 : step.rows * Number.POSITIVE_INFINITY,
        columns: step.columns === 0 ? 0 : step.columns * Number.POSITIVE_INFINITY,
    }
}
