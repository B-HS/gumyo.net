'use client'

import { Search } from 'lucide-react'
import type { FC } from 'react'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'

export type EventSearchRowProps = { onOpen: () => void }

export const EventSearchRow: FC<EventSearchRowProps> = ({ onOpen }) => (
    <SidebarNavItem
        asChild
        icon={<Search aria-hidden='true' />}
        className='w-full shrink-0 border-b border-sidebar-border px-3.5 outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
        <button type='button' aria-haspopup='dialog' onClick={onOpen}>
            {CALENDAR_MESSAGES.search.title}
        </button>
    </SidebarNavItem>
)
