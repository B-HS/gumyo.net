'use client'

import type { FC } from 'react'
import { AiChatPanel } from '@features/calendar/ai-chat-panel/ai-chat-panel'
import { AI_PANEL_INLINE_MEDIA_QUERY } from '@features/calendar/ai-chat-panel/ai-chat-panel.constant'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { useMediaQuery } from '@shared/hooks/use-media-query'
import { useCalendarAiConversation } from '@widgets/calendar/ai-chat/use-calendar-ai-conversation'

export type AiChatWidgetProps = { isOpen: boolean; onClose: () => void }

/** Stays mounted while the calendar is on the screen, so closing the panel or changing the window width does not lose the conversation. */
export const AiChatWidget: FC<AiChatWidgetProps> = ({ isOpen, onClose }) => {
    const { today, focusGrid } = useCalendar()
    const isInline = useMediaQuery(AI_PANEL_INLINE_MEDIA_QUERY)
    const conversation = useCalendarAiConversation({ isOpen, today })

    const handleInlineClose = () => {
        onClose()
        focusGrid()
    }

    return <AiChatPanel {...conversation} isOpen={isOpen} layout={isInline ? 'inline' : 'sheet'} onClose={isInline ? handleInlineClose : onClose} />
}
