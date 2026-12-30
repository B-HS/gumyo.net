'use client'

import type { FC, PropsWithChildren, RefObject } from 'react'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { BarSearchInput } from '@shared/ui/bar-search-input'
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
            <BarSearchInput
                ref={inputRef}
                aria-label={search.title}
                placeholder={search.description}
                value={keyword}
                maxLength={MAX_KEYWORD_LENGTH}
                onChange={(event) => onKeywordChange(event.target.value)}
            />
        </div>
        <ScrollFrame className='flex-1' contentClassName='flex flex-col'>
            {children}
        </ScrollFrame>
    </BarSheet>
)
