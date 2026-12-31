'use client'

import { type RefObject, useImperativeHandle, useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { type Suggestion, SuggestionList } from '@shared/ui/suggestion-list'

/** What the user has typed after the sign that opens a menu. `from` is before the sign, and the place is from the corner of the text. */
export type TypingQuery = { text: string; from: number; left: number; top: number }

/** Handles a key before the editor does. Returns whether it did. */
export type KeyHandler = (event: Pick<KeyboardEvent, 'key' | 'isComposing'>) => boolean

type TypingMenuProps<Query extends TypingQuery> = {
    label: string
    query: Query | null
    keyHandlerRef: RefObject<KeyHandler | null>
    listItems: (text: string) => readonly Suggestion[]
    onSelect: (id: string, query: Query) => void
}

/** Choices at the cursor. The focus stays in the text, so the editor hands over the keys. */
export const TypingMenu = <Query extends TypingQuery>({ label, query, keyHandlerRef, listItems, onSelect }: TypingMenuProps<Query>) => {
    const [choice, setChoice] = useState({ text: '', index: 0 })
    const [closedAt, setClosedAt] = useState<number | null>(null)

    const items = query === null || query.from === closedAt ? [] : listItems(query.text)
    const activeIndex = choice.text === query?.text ? Math.min(choice.index, items.length - 1) : 0

    const select = ({ id }: Suggestion) => {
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
                    <SuggestionList label={label} items={items} activeIndex={activeIndex} onActiveChange={setActive} onSelect={select} />
                </ScrollFrame>
            </PopoverContent>
        </Popover>
    )
}
