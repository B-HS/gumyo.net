'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { getAiErrorMessage } from '@entities/ai/ai.query'
import { CALENDAR_AI_FEATURE_KEY, createCalendarInstructions } from '@entities/calendar/ai-context'
import { calendarAiContextQueryOptions } from '@entities/calendar/ai-context.query'
import { getCalendarErrorMessage } from '@entities/hub-calendar/hub-calendar.query'
import { useAiConversation } from '@features/ai-chat/use-ai-conversation'
import { AI_PANEL_WIDTH } from '@features/calendar/ai-chat-panel/ai-chat-panel.constant'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { useLeaveWhenSignedOut } from '@widgets/calendar/calendar-provider/use-leave-when-signed-out'

const { ai } = CALENDAR_MESSAGES

/** Keeps the conversation about the calendar and the panel width for as long as the calendar is on the screen. */
export const useCalendarAiConversation = ({ isOpen, today }: { isOpen: boolean; today: string }) => {
    const [width, setWidth] = useState<number>(AI_PANEL_WIDTH.DEFAULT)

    const queryClient = useQueryClient()
    const leaveWhenSignedOut = useLeaveWhenSignedOut()
    const conversation = useAiConversation({
        isOpen,
        featureKey: CALENDAR_AI_FEATURE_KEY,
        readInstructions: async () => createCalendarInstructions(await queryClient.fetchQuery(calendarAiContextQueryOptions(today))),
        getErrorMessage: getAiErrorMessage,
        toContextFailure: (error) => ({ title: ai.contextLoadError, description: getCalendarErrorMessage(error) }),
        answerFailureTitle: ai.responseError,
        onAnswerError: leaveWhenSignedOut,
    })

    return { ...conversation, width, onWidthChange: setWidth }
}
