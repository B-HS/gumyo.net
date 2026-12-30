'use client'

import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { GripHorizontal, GripVertical } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type PointerEvent, useRef, useState } from 'react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import { LINE_MOVES, TABLE_ACTIONS } from '@features/memo/table/table-actions.constant'
import { canMoveLine, chooseLine, moveLine, readTable, type TableLine, type TablePlace } from '@features/memo/table/table-lines'
import { DESTRUCTIVE_MENU_ITEM_CLASS } from '@shared/ui/destructive-menu-item.constant'

type Span = { start: number; end: number }
type Drop = { index: number; box: { left: number; top: number; width: number; height: number } }

const LINES: readonly TableLine[] = ['row', 'column']
const DRAG_START_PX = 4

const getElement = (editor: Editor, pos: number) => {
    const element = editor.view.nodeDOM(pos)
    return element instanceof HTMLElement ? element : null
}

/** Where the rows or columns of a table begin and end on the screen. */
const listSpans = (editor: Editor, { map, tableStart }: TablePlace, line: TableLine): readonly Span[] =>
    Array.from({ length: line === 'row' ? map.height : map.width }, (_, index) => {
        const others = Array.from({ length: line === 'row' ? map.width : map.height }, (_unused, other) =>
            line === 'row' ? index * map.width + other : other * map.width + index,
        )
        const single = others.find((cell) => {
            const { left, right, top, bottom } = map.findCell(map.map[cell] ?? 0)
            return line === 'row' ? bottom - top === 1 : right - left === 1
        })
        const rect = getElement(editor, tableStart + (map.map[single ?? others[0] ?? 0] ?? 0))?.getBoundingClientRect()
        if (rect === undefined) return { start: 0, end: 0 }
        return line === 'row' ? { start: rect.top, end: rect.bottom } : { start: rect.left, end: rect.right }
    })

const measure = (editor: Editor) => {
    const table = editor.isEditable ? readTable(editor.state) : null
    if (table === null) return null
    const frame = editor.view.dom.getBoundingClientRect()
    const [rows, columns] = [listSpans(editor, table, 'row'), listSpans(editor, table, 'column')]
    const row = rows[table.row.index]
    const column = columns[table.column.index]
    if (row === undefined || column === undefined) return null
    const left = (columns[0]?.start ?? 0) - frame.left
    const top = (rows[0]?.start ?? 0) - frame.top
    return {
        left,
        top,
        width: (columns.at(-1)?.end ?? 0) - frame.left - left,
        height: (rows.at(-1)?.end ?? 0) - frame.top - top,
        middle: { row: (row.start + row.end) / 2 - frame.top, column: (column.start + column.end) / 2 - frame.left },
    }
}

/** The grips of the row and the column that the cursor is in. They can be dragged, and a press opens a menu. Fingers have the menu of the toolbar instead. */
export const TableGrips: FC<{ editor: Editor }> = ({ editor }) => {
    const dragRef = useRef<{ start: number; isMoving: boolean } | null>(null)
    const [openLine, setOpenLine] = useState<TableLine | null>(null)
    const [drop, setDrop] = useState<Drop | null>(null)

    const t = useTranslations('memo')
    const place = useEditorState({ editor, selector: ({ editor: current }) => measure(current) })

    if (place === null) return null

    const findDrop = (line: TableLine, at: number): Drop | null => {
        const table = readTable(editor.state)
        if (table === null) return null
        const from = table[line].index
        const spans = listSpans(editor, table, line)
        const found = spans.findIndex(({ end }) => at < end)
        const index = found === -1 ? spans.length - 1 : found
        const span = spans[index]
        if (span === undefined || !canMoveLine(table, line, from, index)) return null
        const frame = editor.view.dom.getBoundingClientRect()
        const edge = index > from ? span.end : span.start
        const { left, top, width, height } = place
        return line === 'row'
            ? { index, box: { left, top: edge - frame.top, width, height: 1 } }
            : { index, box: { left: edge - frame.left, top, width: 1, height } }
    }

    const getPointer = (line: TableLine, { clientX, clientY }: PointerEvent) => (line === 'row' ? clientY : clientX)

    const handlePointerDown = (line: TableLine, event: PointerEvent<HTMLButtonElement>) => {
        if (event.button !== 0) return
        event.preventDefault()
        dragRef.current = { start: getPointer(line, event), isMoving: false }
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    const handlePointerMove = (line: TableLine, event: PointerEvent<HTMLButtonElement>) => {
        const drag = dragRef.current
        const at = getPointer(line, event)
        if (drag === null || (!drag.isMoving && Math.abs(at - drag.start) < DRAG_START_PX)) return
        drag.isMoving = true
        setDrop(findDrop(line, at))
    }

    const handlePointerUp = (line: TableLine) => {
        const drag = dragRef.current
        const from = readTable(editor.state)?.[line].index
        dragRef.current = null
        setDrop(null)
        if (drag === null || from === undefined) return
        if (!drag.isMoving) {
            chooseLine(editor, line, from)
            setOpenLine(line)
        } else if (drop !== null) moveLine(editor, line, from, drop.index)
    }

    const handlePointerCancel = () => {
        dragRef.current = null
        setDrop(null)
    }

    const renderGrip = (line: TableLine) => {
        const { index = 0 } = readTable(editor.state)?.[line] ?? {}
        const Icon = line === 'row' ? GripVertical : GripHorizontal
        const canStep = (step: number) => {
            const table = readTable(editor.state)
            return table !== null && canMoveLine(table, line, index, index + step)
        }
        return (
            <DropdownMenu key={line} open={openLine === line} onOpenChange={(isOpen) => setOpenLine(isOpen ? line : null)}>
                <DropdownMenuTrigger asChild>
                    <button
                        type='button'
                        tabIndex={-1}
                        aria-label={t(`tableGrip.${line}`)}
                        data-slot='table-grip'
                        onPointerDown={(event) => handlePointerDown(line, event)}
                        onPointerMove={(event) => handlePointerMove(line, event)}
                        onPointerUp={() => handlePointerUp(line)}
                        onPointerCancel={handlePointerCancel}
                        style={
                            line === 'row'
                                ? { left: `${place.left}px`, top: `${place.middle.row}px` }
                                : { left: `${place.middle.column}px`, top: `${place.top}px` }
                        }
                        className={cn(
                            'absolute z-10 flex -translate-1/2 cursor-grab touch-none items-center justify-center border border-border bg-background text-muted-foreground hover:text-foreground active:cursor-grabbing max-md:hidden print:hidden',
                            line === 'row' ? 'h-5 w-3' : 'h-3 w-5',
                        )}>
                        <Icon aria-hidden='true' className='size-3 shrink-0' />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='start' onCloseAutoFocus={(event) => event.preventDefault()}>
                    {LINE_MOVES.filter((move) => move.line === line).map(({ id, step }) => (
                        <DropdownMenuItem key={id} disabled={!canStep(step)} onSelect={() => moveLine(editor, line, index, index + step)}>
                            {t(`tableAction.${id}`)}
                        </DropdownMenuItem>
                    ))}
                    {TABLE_ACTIONS.filter((action) => action.line === line).map(({ id, apply }) => (
                        <DropdownMenuItem
                            key={id}
                            onSelect={() => apply(editor.chain().focus()).run()}
                            className={cn(id.startsWith('delete') && DESTRUCTIVE_MENU_ITEM_CLASS)}>
                            {t(`tableAction.${id}`)}
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>
        )
    }

    return (
        <>
            {LINES.map(renderGrip)}
            {drop === null ? null : (
                <span
                    aria-hidden='true'
                    data-slot='table-drop-line'
                    className='pointer-events-none absolute z-10 bg-signal'
                    style={{ left: `${drop.box.left}px`, top: `${drop.box.top}px`, width: `${drop.box.width}px`, height: `${drop.box.height}px` }}
                />
            )}
        </>
    )
}
