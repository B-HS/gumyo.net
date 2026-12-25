import { cn } from '@sharpening/core/lib/cn'

type ValueCellOptions = { isTextHidden: boolean; isChanged: boolean }

export const WIDE_TEXT_CLASS = 'hidden @3xl/content:inline'

export const WIDE_CELL_CLASS = 'text-2xs @3xl/content:w-auto @3xl/content:min-w-20 @3xl/content:px-2.5'

/** Class of a menu cell that shows its value next to the icon. A changed value is dark, and it fills the cell while only the icon is left. */
export const getValueCellClass = ({ isTextHidden, isChanged }: ValueCellOptions) =>
    cn(!isTextHidden && WIDE_CELL_CLASS, isChanged && ['text-foreground', isTextHidden ? 'bg-muted' : '@max-3xl/content:bg-muted'])
