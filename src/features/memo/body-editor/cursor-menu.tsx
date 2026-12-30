'use client'

import type { Editor } from '@tiptap/core'
import type { EditorState } from '@tiptap/pm/state'
import { useEditorState } from '@tiptap/react'
import { type FC, type RefObject, useImperativeHandle, useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { type Choice, ChoiceList } from '@features/memo/body-editor/choice-list'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

/** What the user has typed after the sign that opens a menu. `from` is before the sign. */
export type CursorQuery = { text: string; from: number; to: number }

/** Handles a key before the editor does. Returns whether it did. */
export type KeyHandler = (event: KeyboardEvent) => boolean

export type CursorMenuItem = Choice

type CursorMenuProps = {
    editor: Editor
    label: string
    keyHandlerRef: RefObject<KeyHandler | null>
    readQuery: (state: EditorState) => CursorQuery | null
    listItems: (text: string) => readonly CursorMenuItem[]
    onSelect: (id: string, query: CursorQuery) => void
}

/** Choices at the cursor. The focus stays in the text, so the editor hands over the keys. */
export const CursorMenu: FC<CursorMenuProps> = ({ editor, label, keyHandlerRef, readQuery, listItems, onSelect }) => {
    const [choice, setChoice] = useState({ text: '', index: 0 })
    const [closedAt, setClosedAt] = useState<number | null>(null)

    const query = useEditorState({
        editor,
        selector: ({ editor: { state, isEditable, isFocused, view } }) => {
            const found = isEditable && isFocused ? readQuery(state) : null
            if (found === null) return null
            const { left, bottom } = view.coordsAtPos(found.from)
            const frame = view.dom.getBoundingClientRect()
            return { ...found, left: left - frame.left, top: bottom - frame.top }
        },
    })

    const items = query === null || query.from === closedAt ? [] : listItems(query.text)
    const activeIndex = choice.text === query?.text ? Math.min(choice.index, items.length - 1) : 0

    const select = ({ id }: CursorMenuItem) => {
        if (query !== null) onSelect(id, query)
    }
    const setActive = (index: number) => setChoice({ text: query?.text ?? '', index: (index + items.length) % items.length })
    const close = () => setClosedAt(query?.from ?? null)

    const handleKey: KeyHandler = ({ key, isComposing }) => {
        const active = items[activeIndex]
        if (active === undefined || isComposing) return false
        switch (key) {
            case 'ArrowDown':
                setActive(activeIndex + 1)
                return true
            case 'ArrowUp':
                setActive(activeIndex - 1)
                return true
            case 'Enter':
            case 'Tab':
                select(active)
                return true
            case 'Escape':
                close()
                return true
            default:
                return false
        }
    }

    useImperativeHandle(keyHandlerRef, () => handleKey)

    if (query === null || items.length === 0) return null

    return (
        <Popover open onOpenChange={(isOpen) => !isOpen && close()}>
            <PopoverTrigger asChild>
                <span
                    aria-hidden='true'
                    className='pointer-events-none absolute size-0'
                    style={{ insetInlineStart: `${query.left}px`, top: `${query.top}px` }}
                />
            </PopoverTrigger>
            <PopoverContent
                align='start'
                role='presentation'
                onOpenAutoFocus={(event) => event.preventDefault()}
                onCloseAutoFocus={(event) => event.preventDefault()}
                className='flex max-h-(--radix-popover-content-available-height) w-64 flex-col'>
                <ScrollFrame contentClassName='p-1'>
                    <ChoiceList label={label} items={items} activeIndex={activeIndex} onActiveChange={setActive} onSelect={select} />
                </ScrollFrame>
            </PopoverContent>
        </Popover>
    )
}
