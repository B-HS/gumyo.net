'use client'

import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { type ClipboardEvent, type FC, type FocusEvent, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { arrangeProperties, type PropertyInView } from '@entities/memo/database/database-parts'
import type {
    CalculationFunction,
    MemoProperty,
    MemoSource,
    MemoView,
    OptionColor,
    PropertyType,
    SortDirection,
} from '@entities/memo/database/database.schema'
import { parseValue } from '@entities/memo/database/parse-value'
import type { RowLine } from '@entities/memo/database/row-tree'
import { isWritten, readRowValue } from '@entities/memo/database/row-value'
import type { MemoValue, MemoValueChanges } from '@entities/memo/database/value.schema'
import { cn } from '@sharpening/core/lib/cn'
import { getSorts } from '@entities/memo/database/view-rows'
import type { MemoPage } from '@entities/memo/page/page.schema'
import {
    createSingleRange,
    findBounds,
    findNextCell,
    getGridStep,
    type GridCell,
    type GridRange,
    type GridShape,
    isSameCell,
    isWithinBounds,
    moveCell,
} from '@features/memo/database/grid-range'
import { readGridText, writeGridText } from '@features/memo/database/grid-text'
import { useMe } from '@features/memo/database/use-me'
import { useButtons } from '@features/memo/automation/buttons-context'
import { usePeople } from '@features/memo/people/people-context'
import { type CellChange, useRowCommands } from '@features/memo/database/use-row-commands'
import { useRowWindow } from '@features/memo/database/use-row-window'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { useValueText } from '@features/memo/database/use-value-text'
import { type EditStep, hasEditor, isTextEdited } from '@features/memo/database/value-editor'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { CalculationMenu } from '@widgets/memo/database-pane/calculation-menu'
import { canFillByAi } from '@features/memo/ai-writing/fill-task'
import { ColumnHead } from '@widgets/memo/database-pane/column-head'
import { RowCheckbox } from '@widgets/memo/database-pane/row-checkbox'
import { TableCell } from '@widgets/memo/database-pane/table-cell'
import { TableRow } from '@widgets/memo/database-pane/table-row'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

const AiFillDialog = dynamic(() => import('@features/memo/ai-writing/ai-fill-dialog').then((module) => module.AiFillDialog))

type DatabaseTableProps = {
    /** Tells several tables of one view apart. */
    label: string
    source: MemoSource
    view: MemoView
    lines: readonly RowLine[]
    /** All rows, those that are folded away included. They count in what stands below the columns. */
    countedRows: readonly MemoPage[]
    /** Whether rows can be parts of others. */
    isTree: boolean
    /** Nobody changes how the database is made, and the rows only show what they have when it is in the trash. */
    isLocked: boolean
    isReadOnly: boolean
    /** Nobody changes the order of the rows. */
    isFixed: boolean
    /** The row that is open beside the table. */
    openedRowId: string | null
    chosenRowIds: ReadonlySet<string>
    getRowHref: (rowId: string) => string
    listRowActions: (row: MemoPage) => readonly MemoAction[]
    findColor: (row: MemoPage, propertyId?: string | null) => OptionColor | null
    /** Adds a row that shows up here, and returns its id. */
    onRowCreate: (values?: MemoValueChanges, title?: string) => string
    /** Opens a new row of the default template. `null` when there is none, so that the title is written in the table. */
    onRowStart: (() => void) | null
    onRowOpen: (rowId: string) => void
    onRowsChoose: (rowIds: ReadonlySet<string>) => void
    onRowToggle: (rowId: string) => void
    onSort: (propertyId: string, direction: SortDirection) => void
    onFilter: (propertyId: string) => void
    /** `undefined` for a property that makes no groups. */
    getGroupAction: (property: MemoProperty) => (() => void) | undefined
    onDialogOpen: (dialog: MemoDialog) => void
}

const CHECKBOX_WIDTH_PX = 36
const DEFAULT_WIDTH_PX = 160
const DEFAULT_WIDTHS: Partial<Record<PropertyType, number>> = { title: 260, checkbox: 88, number: 120, date: 150, unique_id: 100, verification: 200 }
const HEAD_ROWS = 1
const HEAD_COLUMNS = 1
const PASTED_ROWS_LIMIT = 500
const PRIMARY_BUTTON = 0
const VIEWPORT_SELECTOR = '[data-slot=virtual-scroll-viewport]'
/** Opaque, because the frozen cells lie over the others. */
const OPENED_ROW_CLASS = '[&>td]:bg-[color-mix(in_oklab,var(--sp-foreground)_8%,var(--sp-background))]'

const getWidth = ({ property, shown }: PropertyInView) => shown.width ?? DEFAULT_WIDTHS[property.type] ?? DEFAULT_WIDTH_PX

/** What the user most likely wants to know about a column. */
const getFirstCalculation = ({ type }: MemoProperty): CalculationFunction => {
    if (type === 'number') return 'sum'
    return type === 'checkbox' ? 'percent_checked' : 'count_not_empty'
}

/** What an input method calls a key that it takes for itself. */
const COMPOSED_KEY = 'Process'

const isTyped = ({ key, ctrlKey, metaKey, altKey }: KeyboardEvent) =>
    (key === COMPOSED_KEY || [...key].length === 1) && !ctrlKey && !metaKey && !altKey

/**
 * The rows of a source as a table that is used like a spreadsheet: the arrow keys move, Enter and typing change, Shift chooses several cells,
 * and what is copied goes to other spreadsheets and comes from them. Only the rows near the screen are drawn. It scrolls with what is around it.
 */
export const DatabaseTable: FC<DatabaseTableProps> = ({
    label,
    source,
    view,
    lines,
    countedRows,
    isTree,
    isLocked,
    isReadOnly,
    isFixed,
    openedRowId,
    chosenRowIds,
    getRowHref,
    listRowActions,
    findColor,
    onRowCreate,
    onRowStart,
    onRowOpen,
    onRowsChoose,
    onRowToggle,
    onSort,
    onFilter,
    getGroupAction,
    onDialogOpen,
}) => {
    const bodyRef = useRef<HTMLTableSectionElement>(null)
    const isPressedRef = useRef(false)
    const [range, setRange] = useState<GridRange | null>(null)
    const [hasFocus, setHasFocus] = useState(false)
    const [editing, setEditing] = useState<{ cell: GridCell; text: string | null } | null>(null)
    const [fillTo, setFillTo] = useState<number | null>(null)
    const [filledProperty, setFilledProperty] = useState<MemoProperty | null>(null)
    const [draggedWidth, setDraggedWidth] = useState<{ propertyId: string; width: number } | null>(null)

    const t = useTranslations('memo')
    const me = useMe()
    const people = usePeople()
    const { press } = useButtons()
    const getName = usePageName()
    const { writeCell } = useValueText()
    const { changeCell, changeCells } = useRowCommands()
    const { changeViewConfig, duplicateProperty, removeProperty } = useStructureCommands()

    const rows = lines.map(({ page }) => page)

    const arranged = arrangeProperties(source, view)
    const columns = arranged.filter(({ shown }) => shown.isVisible)
    const hasWrapped = columns.some(({ shown }) => shown.isWrapped === true)
    const properties = columns.map(({ property }) => property)
    const shape: GridShape = { rowIds: rows.map(({ id }) => id), propertyIds: properties.map(({ id }) => id) }
    const bounds = range === null ? null : findBounds(shape, range)
    const active = bounds === null ? null : (range?.to ?? null)
    const filledBounds = bounds === null || fillTo === null ? bounds : { ...bounds, bottom: Math.max(bounds.bottom, fillTo) }
    const firstCell: GridCell | null = rows[0] && properties[0] ? { rowId: rows[0].id, propertyId: properties[0].id } : null
    const tabStop = active ?? firstCell
    const sorts = getSorts(view)
    const widths = columns.map((column) => (draggedWidth?.propertyId === column.property.id ? draggedWidth.width : getWidth(column)))
    const chosenHere = rows.filter(({ id }) => chosenRowIds.has(id)).length
    const calculations = view.config.calculations ?? []
    const hasFoot = calculations.length > 0
    const tableWidth = widths.reduce((sum, width) => sum + width, CHECKBOX_WIDTH_PX)

    const { start, end, before, after, getOffset } = useRowWindow(bodyRef, shape.rowIds, hasWrapped)

    const findRow = (rowId: string) => rows.find(({ id }) => id === rowId)
    const findProperty = (propertyId: string) => properties.find(({ id }) => id === propertyId)

    /** Brings a row near enough to be drawn. The cell itself goes on from there. */
    const revealRow = (rowId: string) => {
        const body = bodyRef.current
        const viewport = body?.closest(VIEWPORT_SELECTOR)
        const index = shape.rowIds.indexOf(rowId)
        if (!body || !viewport || index < 0 || (index >= start && index < end)) return
        const above = body.getBoundingClientRect().top - viewport.getBoundingClientRect().top + viewport.scrollTop
        viewport.scrollTo({ top: Math.max(0, above + getOffset(index) - viewport.clientHeight / 2) })
    }

    const chooseRange = (next: GridRange) => {
        revealRow(next.to.rowId)
        setHasFocus(true)
        setRange(next)
    }

    const save = (cell: GridCell, value: MemoValue | null) => {
        const page = findRow(cell.rowId)
        const property = findProperty(cell.propertyId)
        if (page !== undefined && property !== undefined) changeCell(page, property, value)
    }

    /** What a press or a key does with a cell that has nothing to open. Returns whether there was something to do. */
    const toggle = (cell: GridCell) => {
        const page = findRow(cell.rowId)
        const property = findProperty(cell.propertyId)
        if (isReadOnly || page === undefined || property === undefined || !isWritten(property)) return false
        const value = readRowValue(page, property)
        if (property.type === 'checkbox') {
            changeCell(page, property, value === null ? { checkbox: true } : null)
            return true
        }
        if (property.type !== 'person' || me === null || people.length > 0) return false
        changeCell(page, property, value === null ? { person: [me] } : null)
        return true
    }

    /** What Enter does on a cell with a button. */
    const pressButton = ({ rowId, propertyId }: GridCell) => {
        const automationId = findProperty(propertyId)?.config.automationId
        if (automationId === undefined) return false
        press({ automationId, pageId: source.databaseId, rowId })
        return true
    }

    const edit = (cell: GridCell, text: string | null = null) => {
        const property = findProperty(cell.propertyId)
        if (isReadOnly || property === undefined || !hasEditor(property)) return
        setRange(createSingleRange(cell))
        setHasFocus(true)
        setEditing({ cell, text })
    }

    const handleEditEnd = (cell: GridCell, step: EditStep) => {
        setEditing(null)
        setHasFocus(true)
        if (step === 'stay') return
        const next = step === 'down' ? moveCell(shape, cell, { rows: 1, columns: 0 }) : findNextCell(shape, cell, step === 'next' ? 1 : -1)
        if (next !== null) chooseRange(createSingleRange(next))
    }

    const listChosenCells = () => {
        if (bounds === null) return []
        return rows
            .slice(bounds.top, bounds.bottom + 1)
            .flatMap((page) => properties.slice(bounds.start, bounds.end + 1).map((property) => ({ page, property })))
    }

    const clearCells = () =>
        changeCells(
            listChosenCells()
                .filter(({ property }) => isWritten(property))
                .map((cell) => ({ ...cell, value: null })),
        )

    const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        if (!(event.target instanceof HTMLTableCellElement) || editing !== null) return
        const cell = active ?? firstCell
        if (cell === null) return

        if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
            event.preventDefault()
            const isOpen = lines.find(({ page }) => page.id === cell.rowId)?.isOpen ?? null
            if (isOpen !== null && isOpen === (event.key === 'ArrowLeft')) onRowToggle(cell.rowId)
            return
        }
        const step = getGridStep(event.key, event.metaKey || event.ctrlKey)
        if (step !== null) {
            event.preventDefault()
            const to = active === null ? cell : moveCell(shape, cell, step)
            chooseRange(event.shiftKey && range !== null ? { ...range, to } : createSingleRange(to))
            return
        }
        const hasModifier = event.metaKey || event.ctrlKey
        if (event.key === 'Enter' && hasModifier) {
            event.preventDefault()
            onRowOpen(cell.rowId)
            return
        }
        if (event.key === 'a' && hasModifier && firstCell !== null) {
            event.preventDefault()
            const [lastRow, lastProperty] = [rows.at(-1), properties.at(-1)]
            if (lastRow && lastProperty) setRange({ from: { rowId: lastRow.id, propertyId: lastProperty.id }, to: firstCell })
            return
        }
        if (event.key === 'Escape' && range !== null && !isSameCell(range.from, range.to)) {
            event.preventDefault()
            setRange(createSingleRange(cell))
            return
        }
        if (isReadOnly) return
        if (event.key === 'Enter' || event.key === 'F2' || event.key === ' ') {
            event.preventDefault()
            if (!pressButton(cell) && !toggle(cell)) edit(cell)
            return
        }
        if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault()
            clearCells()
            return
        }
        const property = findProperty(cell.propertyId)
        if (!isTyped(event) || property === undefined || property.type === 'date' || property.type === 'files') return
        if (property.type === 'person' && people.length === 0) return
        /** The field has the focus before the key arrives, so that a syllable of Hangul or kana begins in it. */
        flushSync(() => edit(cell, ''))
    }

    const handleCopy = (event: ClipboardEvent<HTMLElement>) => {
        if (bounds === null || editing !== null) return
        const lines = rows
            .slice(bounds.top, bounds.bottom + 1)
            .map((page) => properties.slice(bounds.start, bounds.end + 1).map((property) => writeCell(page, property)))
        event.preventDefault()
        event.clipboardData.setData('text/plain', writeGridText(lines))
        if (event.type === 'cut' && !isReadOnly) clearCells()
    }

    const readPasted = (page: MemoPage, lineIndex: number, lines: readonly (readonly string[])[]): readonly CellChange[] => {
        if (bounds === null) return []
        const cells = lines[lineIndex % lines.length] ?? []
        const isRepeated = lines.length === 1 && cells.length === 1
        const width = isRepeated ? bounds.end - bounds.start + 1 : cells.length
        return properties.slice(bounds.start, bounds.start + width).flatMap((property, index) => {
            const text = cells[isRepeated ? 0 : index] ?? ''
            const value = property.type === 'title' ? { text } : parseValue(property, text)
            return value === undefined || !isWritten(property) ? [] : [{ page, property, value }]
        })
    }

    /** One pasted cell fills everything that is chosen. More lines than there are rows make new ones. */
    const handlePaste = (event: ClipboardEvent<HTMLElement>) => {
        if (bounds === null || editing !== null || isReadOnly) return
        const lines = readGridText(event.clipboardData.getData('text/plain')).slice(0, PASTED_ROWS_LIMIT)
        if (lines.length === 0) return
        event.preventDefault()
        const count = lines.length === 1 ? bounds.bottom - bounds.top + 1 : lines.length
        const targets = rows.slice(bounds.top, bounds.top + count)
        changeCells(targets.flatMap((page, index) => readPasted(page, index, lines)))
        lines.slice(targets.length, count).forEach((cells) => {
            const parsed = properties.slice(bounds.start, bounds.start + cells.length).map((property, index) => {
                const text = cells[index] ?? ''
                return { property, text, value: isWritten(property) ? parseValue(property, text) : undefined }
            })
            const title = parsed.find(({ property }) => property.type === 'title')?.text ?? ''
            const values = Object.fromEntries(parsed.flatMap(({ property, value }) => (value === undefined ? [] : [[property.id, value]])))
            onRowCreate(values, title)
        })
    }

    const handleCellPress = (event: PointerEvent<HTMLElement>, cell: GridCell) => {
        if (event.button !== PRIMARY_BUTTON || editing !== null) return
        const isAgain = active !== null && isSameCell(active, cell)
        isPressedRef.current = event.pointerType === 'mouse'
        chooseRange(event.shiftKey && range !== null ? { ...range, to: cell } : createSingleRange(cell))
        const property = findProperty(cell.propertyId)
        const isOnLink = event.target instanceof Element && event.target.closest('a') !== null
        if (event.shiftKey || isOnLink || property === undefined) return
        if (property.type === 'checkbox') toggle(cell)
        else if (isAgain && !isTextEdited(property) && !toggle(cell)) edit(cell)
    }

    const handleCellReach = (cell: GridCell) => {
        if (!isPressedRef.current || range === null || isSameCell(range.to, cell)) return
        setRange({ ...range, to: cell })
    }

    /** Draws the chosen cells on over the rows below, as spreadsheets do. */
    const handleFillStart = (event: PointerEvent<HTMLElement>) => {
        event.preventDefault()
        event.stopPropagation()
        if (bounds === null) return
        const { bottom, top } = bounds
        const height = bottom - top + 1
        const drag = { to: bottom }

        const handleMove = ({ clientX, clientY }: globalThis.PointerEvent) => {
            const rowId = document.elementFromPoint(clientX, clientY)?.closest('[data-row-id]')?.getAttribute('data-row-id') ?? ''
            const index = shape.rowIds.indexOf(rowId)
            if (index < 0) return
            drag.to = Math.max(index, bottom)
            setFillTo(drag.to)
        }
        const handleEnd = () => {
            window.removeEventListener('pointermove', handleMove)
            setFillTo(null)
            changeCells(
                rows.slice(bottom + 1, drag.to + 1).flatMap((page, index) => {
                    const from = rows[top + (index % height)]
                    if (from === undefined) return []
                    return properties
                        .slice(bounds.start, bounds.end + 1)
                        .filter(isWritten)
                        .map((property) => ({ page, property, value: readRowValue(from, property) }))
                }),
            )
        }
        window.addEventListener('pointermove', handleMove)
        window.addEventListener('pointerup', handleEnd, { once: true })
    }

    const handleBlur = (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false)
    }

    const toggleAll = () => {
        const others = [...chosenRowIds].filter((id) => !shape.rowIds.includes(id))
        onRowsChoose(new Set(chosenHere === rows.length ? others : [...others, ...shape.rowIds]))
    }

    const changeCalculation = (propertyId: string, name: CalculationFunction | null) => {
        const others = calculations.filter((calculation) => calculation.propertyId !== propertyId)
        changeViewConfig(view, { calculations: name === null ? others : [...others, { propertyId, function: name }] })
    }

    const saveColumns = (next: readonly PropertyInView[]) => changeViewConfig(view, { properties: next.map(({ shown }) => shown) })

    const changeShown = (propertyId: string, changes: Partial<PropertyInView['shown']>) =>
        saveColumns(arranged.map((column) => (column.property.id === propertyId ? { ...column, shown: { ...column.shown, ...changes } } : column)))

    const moveColumn = (column: PropertyInView, step: 1 | -1) => {
        const neighbor = columns[columns.indexOf(column) + step]
        if (neighbor === undefined) return
        saveColumns(
            arranged.map((other) => {
                if (other === column) return neighbor
                return other === neighbor ? column : other
            }),
        )
    }

    const handleAdd = () => {
        if (onRowStart !== null) return onRowStart()
        const id = onRowCreate()
        const [property] = properties
        if (property === undefined) return
        const cell = { rowId: id, propertyId: property.id }
        setRange(createSingleRange(cell))
        setHasFocus(true)
        setEditing(property.type === 'title' ? { cell, text: null } : null)
    }

    const toggleRow = (rowId: string) => {
        const next = new Set(chosenRowIds)
        if (!next.delete(rowId)) next.add(rowId)
        onRowsChoose(next)
    }

    useEffect(() => {
        const release = () => {
            isPressedRef.current = false
        }
        window.addEventListener('pointerup', release)
        window.addEventListener('pointercancel', release)
        return () => {
            window.removeEventListener('pointerup', release)
            window.removeEventListener('pointercancel', release)
        }
    }, [])

    const renderCell = ({ page, depth, isOpen }: RowLine, rowIndex: number, property: MemoProperty, columnIndex: number) => {
        const cell = { rowId: page.id, propertyId: property.id }
        const isActive = active !== null && isSameCell(active, cell)
        return (
            <TableCell
                key={property.id}
                page={page}
                property={property}
                href={getRowHref(page.id)}
                columnIndex={columnIndex + HEAD_COLUMNS + 1}
                isActive={isActive}
                isChosen={isWithinBounds(filledBounds, rowIndex, columnIndex)}
                isTabStop={tabStop !== null && isSameCell(tabStop, cell)}
                shouldFocus={hasFocus}
                editingText={editing !== null && isSameCell(editing.cell, cell) ? editing.text : undefined}
                isLocked={isLocked}
                isReadOnly={isReadOnly}
                isFrozen={columnIndex === 0}
                isWrapped={columns[columnIndex]?.shown.isWrapped === true}
                branch={isTree && property.type === 'title' ? { depth, isOpen, onToggle: () => onRowToggle(page.id) } : null}
                color={findColor(page, property.id) ?? findColor(page)}
                hasFillHandle={!isReadOnly && bounds !== null && fillTo === null && rowIndex === bounds.bottom && columnIndex === bounds.end}
                onPress={(event) => handleCellPress(event, cell)}
                onReach={() => handleCellReach(cell)}
                onDoublePress={() => edit(cell)}
                onFillStart={handleFillStart}
                onSave={(value) => save(cell, value)}
                onEditEnd={(step) => handleEditEnd(cell, step)}
            />
        )
    }

    return (
        <div className='flex w-max min-w-full shrink-0 flex-col'>
            <table
                role={isTree ? 'treegrid' : 'grid'}
                aria-label={label}
                aria-rowcount={rows.length + HEAD_ROWS}
                aria-colcount={columns.length + HEAD_COLUMNS}
                aria-multiselectable='true'
                aria-readonly={isReadOnly}
                onKeyDown={handleKeyDown}
                onCopy={handleCopy}
                onCut={handleCopy}
                onPaste={handlePaste}
                onBlur={handleBlur}
                style={{ width: tableWidth }}
                className='table-fixed border-separate border-spacing-0 text-xs'>
                <colgroup>
                    <col style={{ width: CHECKBOX_WIDTH_PX }} />
                    {columns.map(({ property }, index) => (
                        <col key={property.id} style={{ width: widths[index] }} />
                    ))}
                </colgroup>
                <thead className='md:sticky md:top-0 md:z-20'>
                    <tr aria-rowindex={1}>
                        <th
                            scope='col'
                            aria-colindex={1}
                            className='h-8 border-e border-b border-border bg-[color-mix(in_oklab,var(--sp-muted)_45%,var(--sp-background))] p-0 md:sticky md:start-0 md:z-20'>
                            <RowCheckbox
                                label={t('database.chooseAll')}
                                checked={rows.length > 0 && chosenHere === rows.length ? true : chosenHere > 0 && 'indeterminate'}
                                isDisabled={isReadOnly || rows.length === 0}
                                onToggle={toggleAll}
                            />
                        </th>
                        {columns.map((column, index) => (
                            <ColumnHead
                                key={column.property.id}
                                property={column.property}
                                columnIndex={index + HEAD_COLUMNS + 1}
                                width={widths[index] ?? DEFAULT_WIDTH_PX}
                                isFrozen={index === 0}
                                isLocked={isLocked}
                                canMoveBack={index > 0}
                                canMoveOn={index < columns.length - 1}
                                onEdit={() => onDialogOpen({ type: 'property', source, property: column.property, view })}
                                onMove={(step) => moveColumn(column, step)}
                                isWrapped={column.shown.isWrapped === true}
                                onWrap={(isWrapped) => changeShown(column.property.id, { isWrapped })}
                                onHide={() => changeShown(column.property.id, { isVisible: false })}
                                sort={sorts.find((sort) => 'propertyId' in sort && sort.propertyId === column.property.id)?.direction ?? null}
                                onSort={(direction) => onSort(column.property.id, direction)}
                                onFilter={() => onFilter(column.property.id)}
                                onGroup={getGroupAction(column.property)}
                                onCalculate={hasFoot ? undefined : () => changeCalculation(column.property.id, getFirstCalculation(column.property))}
                                onAiFill={isReadOnly || !canFillByAi(column.property) ? undefined : () => setFilledProperty(column.property)}
                                onDuplicate={() => void duplicateProperty(column.property.id)}
                                onRemove={() => void removeProperty(column.property)}
                                onWidthChange={(width) => setDraggedWidth({ propertyId: column.property.id, width })}
                                onWidthSave={(width) => {
                                    setDraggedWidth(null)
                                    changeShown(column.property.id, { width })
                                }}
                            />
                        ))}
                    </tr>
                </thead>
                <tbody ref={bodyRef}>
                    {start > 0 ? (
                        <tr aria-hidden='true'>
                            <td colSpan={columns.length + HEAD_COLUMNS} style={{ height: before }} className='p-0' />
                        </tr>
                    ) : null}
                    {lines.slice(start, end).map(({ page, depth, isOpen }, index) => (
                        <ActionContextMenu key={page.id} actions={listRowActions(page)}>
                            <TableRow
                                rowId={page.id}
                                index={start + index}
                                isFixed={isFixed}
                                aria-rowindex={start + index + HEAD_ROWS + 1}
                                aria-level={isTree ? depth + 1 : undefined}
                                aria-expanded={isOpen ?? undefined}
                                className={page.id === openedRowId ? OPENED_ROW_CLASS : undefined}
                                head={
                                    <RowCheckbox
                                        label={t('database.chooseRow', { name: getName(page) })}
                                        checked={chosenRowIds.has(page.id)}
                                        isDisabled={isReadOnly}
                                        onToggle={() => toggleRow(page.id)}
                                    />
                                }>
                                {properties.map((property, columnIndex) => renderCell({ page, depth, isOpen }, start + index, property, columnIndex))}
                            </TableRow>
                        </ActionContextMenu>
                    ))}
                    {end < rows.length ? (
                        <tr aria-hidden='true'>
                            <td colSpan={columns.length + HEAD_COLUMNS} style={{ height: after }} className='p-0' />
                        </tr>
                    ) : null}
                </tbody>
                {hasFoot ? (
                    <tfoot className='group/foot'>
                        <tr aria-rowindex={rows.length + HEAD_ROWS + 1}>
                            <td className='h-8 border-b border-border bg-background p-0 md:sticky md:start-0 md:z-10' />
                            {properties.map((property, index) => (
                                <td
                                    key={property.id}
                                    className={cn('h-8 border-b border-border bg-background p-0', index === 0 && 'md:sticky md:start-9 md:z-10')}>
                                    <CalculationMenu
                                        property={property}
                                        rows={countedRows}
                                        chosen={calculations.find(({ propertyId }) => propertyId === property.id)?.function ?? null}
                                        isLocked={isLocked}
                                        onChoose={(name) => changeCalculation(property.id, name)}
                                    />
                                </td>
                            ))}
                        </tr>
                    </tfoot>
                ) : null}
            </table>
            {isReadOnly ? null : (
                <button
                    type='button'
                    onClick={handleAdd}
                    style={{ width: tableWidth }}
                    className='flex h-9 max-w-full items-center gap-2 border-b border-border px-3 text-xs text-muted-foreground transition-colors outline-none hover:bg-muted/40 hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                    <Plus aria-hidden='true' className='size-3.5' />
                    {t('database.addRow')}
                </button>
            )}
            {filledProperty === null ? null : (
                <AiFillDialog
                    source={source}
                    property={filledProperty}
                    rows={chosenRowIds.size === 0 ? countedRows : countedRows.filter(({ id }) => chosenRowIds.has(id))}
                    onOpenChange={() => setFilledProperty(null)}
                />
            )}
        </div>
    )
}
