'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { getAiErrorMessage, useAiChatStream, useRefreshAiModels } from '@entities/ai/ai.query'
import { aiModelsQueryOptions, aiProvidersQueryOptions } from '@entities/ai/ai.query-options'
import { appendAssistantDelta, buildCalendarAiMessages, CALENDAR_AI_FEATURE_KEY, type CalendarAiMessage } from '@entities/calendar/ai-context'
import { calendarAiContextQueryOptions } from '@entities/calendar/ai-context.query'
import { getCalendarErrorMessage } from '@entities/hub-calendar/hub-calendar.query'
import type { AiChatFailure } from '@features/calendar/ai-chat-panel/ai-chat-panel'
import { AI_PANEL_WIDTH } from '@features/calendar/ai-chat-panel/ai-chat-panel.constant'
import { ApiError } from '@shared/api/api-error'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { useLeaveWhenSignedOut } from '@widgets/calendar/calendar-provider/use-leave-when-signed-out'

const { ai } = CALENDAR_MESSAGES

/**
 * Keeps the conversation, the unsent question, the chosen model and the panel width for as long as the calendar is on the screen.
 * The models are read only while the panel is open. An answer goes on when the panel closes, and stops when the calendar leaves the screen.
 */
export const useAiConversation = ({ isOpen, today }: { isOpen: boolean; today: string }) => {
    const requestRef = useRef<AbortController | null>(null)
    const [messages, setMessages] = useState<CalendarAiMessage[]>([])
    const [question, setQuestion] = useState('')
    const [chosenProvider, setChosenProvider] = useState<string | null>(null)
    const [chosenModelId, setChosenModelId] = useState<string | null>(null)
    const [width, setWidth] = useState<number>(AI_PANEL_WIDTH.DEFAULT)
    const [isAnswering, setIsAnswering] = useState(false)
    const [failure, setFailure] = useState<AiChatFailure | null>(null)

    const queryClient = useQueryClient()
    const leaveWhenSignedOut = useLeaveWhenSignedOut()
    const stream = useAiChatStream()
    const refreshModels = useRefreshAiModels()
    const { data: allProviders = [] } = useQuery(aiProvidersQueryOptions())
    const providers = allProviders.filter(({ status }) => status === 'active')
    const provider = (providers.find((item) => item.provider === chosenProvider) ?? providers[0])?.provider
    const modelsQuery = useQuery({ ...aiModelsQueryOptions(provider), enabled: isOpen && provider !== undefined })
    const models = modelsQuery.data ?? []
    const modelId = (models.find((item) => item.modelId === chosenModelId) ?? models[0])?.modelId

    const ask = async (history: CalendarAiMessage[]) => {
        if (provider === undefined || modelId === undefined) return

        const request = new AbortController()
        const answerId = crypto.randomUUID()
        requestRef.current = request
        setMessages(history)
        setFailure(null)
        setIsAnswering(true)

        const fail = (nextFailure: AiChatFailure) => {
            setFailure(nextFailure)
            setIsAnswering(false)
        }

        const contextText = await queryClient.fetchQuery(calendarAiContextQueryOptions(today)).catch((error: unknown) => {
            if (!request.signal.aborted) fail({ title: ai.contextLoadError, description: getCalendarErrorMessage(error) })
            return null
        })
        if (contextText === null || request.signal.aborted) return

        let hasAnswer = false
        try {
            await stream.send({
                provider,
                modelId,
                featureKey: CALENDAR_AI_FEATURE_KEY,
                messages: buildCalendarAiMessages({ contextText, history }),
                onDelta: (delta) => {
                    hasAnswer = true
                    setMessages((current) => appendAssistantDelta(current, delta, answerId))
                },
            })
            if (request.signal.aborted) return
            if (!hasAnswer) throw new ApiError('INVALID_RESPONSE')
            setIsAnswering(false)
        } catch (error) {
            if (request.signal.aborted) return
            leaveWhenSignedOut(error)
            fail({ title: ai.responseError, description: getAiErrorMessage(error) })
        }
    }

    const send = (text: string) => {
        setQuestion('')
        void ask([...messages, { id: crypto.randomUUID(), role: 'user', content: text }])
    }

    const resend = () => void ask(messages.slice(0, messages.findLastIndex(({ role }) => role === 'user') + 1))

    const cancel = () => {
        requestRef.current?.abort()
        stream.cancel()
        setIsAnswering(false)
    }

    const changeProvider = (nextProvider: string) => {
        setChosenProvider(nextProvider)
        setChosenModelId(null)
    }

    const refresh = () => {
        if (provider !== undefined) refreshModels.mutate(provider)
    }

    useEffect(() => () => requestRef.current?.abort(), [])

    return {
        width,
        providers,
        provider: provider ?? '',
        models,
        modelId: modelId ?? '',
        modelsErrorMessage: modelsQuery.error ? getAiErrorMessage(modelsQuery.error) : undefined,
        isLoadingModels: modelsQuery.isPending,
        isRefreshingModels: refreshModels.isPending,
        messages,
        question,
        isAnswering,
        failure,
        onWidthChange: setWidth,
        onProviderChange: changeProvider,
        onModelChange: setChosenModelId,
        onRefreshModels: refresh,
        onQuestionChange: setQuestion,
        onSend: send,
        onResend: resend,
        onCancel: cancel,
    }
}
