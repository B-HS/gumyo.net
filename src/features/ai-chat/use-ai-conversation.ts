'use client'

import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { type AiConversationMessage, appendAnswer, createAiRequestMessages } from '@entities/ai/ai-conversation'
import { useAiChatStream, useRefreshAiModels } from '@entities/ai/ai.query'
import { aiModelsQueryOptions, aiProvidersQueryOptions } from '@entities/ai/ai.query-options'
import { ApiError } from '@shared/api/api-error'

export type AiChatFailure = { title: string; description: string }

type AiConversationOptions = {
    /** The models are read only while the conversation is on the screen. */
    isOpen: boolean
    featureKey: string
    /** Reads what the AI has to know before every question. A question is never answered without it. */
    readInstructions: () => Promise<string[]>
    getErrorMessage: (error: unknown) => string
    toContextFailure: (error: unknown) => AiChatFailure
    answerFailureTitle: string
    modelsRefreshedMessage?: string
    onFailure?: (failure: AiChatFailure) => void
    onAnswerError?: (error: unknown) => void
}

/**
 * Keeps the conversation, the unsent question and the chosen model for as long as the component is mounted. Nothing is stored.
 * An answer goes on when the conversation is closed, and stops when the component leaves the screen.
 */
export const useAiConversation = ({
    isOpen,
    featureKey,
    readInstructions,
    getErrorMessage,
    toContextFailure,
    answerFailureTitle,
    modelsRefreshedMessage,
    onFailure,
    onAnswerError,
}: AiConversationOptions) => {
    const requestRef = useRef<AbortController | null>(null)
    const [messages, setMessages] = useState<AiConversationMessage[]>([])
    const [question, setQuestion] = useState('')
    const [chosenProvider, setChosenProvider] = useState<string | null>(null)
    const [chosenModelId, setChosenModelId] = useState<string | null>(null)
    const [isAnswering, setIsAnswering] = useState(false)
    const [failure, setFailure] = useState<AiChatFailure | null>(null)

    const stream = useAiChatStream()
    const refreshModels = useRefreshAiModels({ successMessage: modelsRefreshedMessage, toErrorMessage: getErrorMessage })
    const { data: allProviders = [] } = useQuery(aiProvidersQueryOptions())
    const providers = allProviders.filter(({ status }) => status === 'active')
    const provider = (providers.find((item) => item.provider === chosenProvider) ?? providers[0])?.provider
    const modelsQuery = useQuery({ ...aiModelsQueryOptions(provider), enabled: isOpen && provider !== undefined })
    const models = modelsQuery.data ?? []
    const modelId = (models.find((item) => item.modelId === chosenModelId) ?? models[0])?.modelId

    const ask = async (conversation: AiConversationMessage[]) => {
        if (provider === undefined || modelId === undefined) return

        const request = new AbortController()
        const answerId = crypto.randomUUID()
        requestRef.current = request
        setMessages(conversation)
        setFailure(null)
        setIsAnswering(true)

        const fail = (nextFailure: AiChatFailure) => {
            setFailure(nextFailure)
            setIsAnswering(false)
            onFailure?.(nextFailure)
        }

        const instructions = await readInstructions().catch((error: unknown) => {
            if (!request.signal.aborted) fail(toContextFailure(error))
            return null
        })
        if (instructions === null || request.signal.aborted) return

        let hasAnswer = false
        try {
            await stream.send({
                provider,
                modelId,
                featureKey,
                messages: createAiRequestMessages(instructions, conversation),
                onDelta: (delta) => {
                    hasAnswer = true
                    setMessages((current) => appendAnswer(current, delta, answerId))
                },
            })
            if (request.signal.aborted) return
            if (!hasAnswer) throw new ApiError('INVALID_RESPONSE')
            setIsAnswering(false)
        } catch (error) {
            if (request.signal.aborted) return
            onAnswerError?.(error)
            fail({ title: answerFailureTitle, description: getErrorMessage(error) })
        }
    }

    const send = (text: string) => {
        if (isAnswering) return

        setQuestion('')
        void ask([...messages, { id: crypto.randomUUID(), role: 'user', content: text }])
    }

    const resend = () => void ask(messages.slice(0, messages.findLastIndex(({ role }) => role === 'user') + 1))

    const cancel = () => {
        requestRef.current?.abort()
        stream.cancel()
        setIsAnswering(false)
    }

    const clear = () => {
        cancel()
        setMessages([])
        setFailure(null)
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
        providers,
        provider: provider ?? '',
        models,
        modelId: modelId ?? '',
        modelsErrorMessage: modelsQuery.error ? getErrorMessage(modelsQuery.error) : undefined,
        isLoadingModels: modelsQuery.isPending,
        isRefreshingModels: refreshModels.isPending,
        messages,
        question,
        isAnswering,
        failure,
        onProviderChange: changeProvider,
        onModelChange: setChosenModelId,
        onRefreshModels: refresh,
        onQuestionChange: setQuestion,
        onSend: send,
        onResend: resend,
        onCancel: cancel,
        onClear: clear,
    }
}
