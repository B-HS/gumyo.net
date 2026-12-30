type EmptyCellLayout = { columns: number; className: string }

/** Cells that fill the last row of a grid at each column count. The class shows a cell only at its own column count. */
export const listEmptyCells = (count: number, layouts: readonly EmptyCellLayout[]) =>
    layouts.flatMap(({ columns, className }) =>
        Array.from({ length: (columns - (count % columns)) % columns }, (_, index) => ({ id: `${columns}-${index}`, className })),
    )
