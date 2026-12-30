'use client'

import { Search } from 'lucide-react'
import type { FC, PropsWithChildren, RefObject } from 'react'
import { Input } from '@sharpening/core/components/input'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { BarSheet } from '@shared/ui/bar-sheet'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type EventSearchSheetProps = PropsWithChildren<{
    isOpen: boolean
    keyword: string
    inputRef: RefObject<HTMLInputElement | null>
    onKeywordChange: (keyword: string) => void
    onClose: () => void
    onCloseAutoFocus: (event: Event) => void
}>

const MAX_KEYWORD_LENGTH = 100

const { common, search } = CALENDAR_MESSAGES

export const EventSearchSheet: FC<EventSearchSheetProps> = ({ isOpen, keyword, inputRef, onKeywordChange, onClose, onCloseAutoFocus, children }) => (
    <BarSheet
        isFilled
        isOpen={isOpen}
        size='detail'
        title={search.title}
        description={search.description}
        closeLabel={common.close}
        initialFocusRef={inputRef}
        onOpenChange={onClose}
        onCloseAutoFocus={onCloseAutoFocus}>
        <div role='search' className='relative h-9 shrink-0 border-b border-border'>
            <Search aria-hidden='true' className='pointer-events-none absolute inset-s-3.5 inset-y-0 my-auto size-3.5 text-muted-foreground' />
            <Input
                ref={inputRef}
                type='search'
                enterKeyHint='search'
                autoComplete='off'
                aria-label={search.title}
                placeholder={search.description}
                value={keyword}
                maxLength={MAX_KEYWORD_LENGTH}
                onChange={(event) => onKeywordChange(event.target.value)}
                className='h-full appearance-none rounded-none border-0 py-0 ps-9.5 pe-3.5 text-ellipsis focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-search-cancel-button]:hidden'
            />
        </div>
        <ScrollFrame className='flex-1' contentClassName='flex flex-col'>
            {children}
        </ScrollFrame>
    </BarSheet>
)
