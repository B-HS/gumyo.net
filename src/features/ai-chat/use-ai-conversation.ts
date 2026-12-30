'use client'

import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { type AiConversationMessage, appendAnswer, createAiRequestMessages } from '@entities/ai/ai-conversation'
import { useAiChatStream, useRefreshAiModels } from '@entities/ai/ai.query'
import { aiModelsQueryOptions, aiProvidersQueryOptions } from '@entities/ai/ai.query-options'
import { ApiError } from '@shared/api/api-error'
import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

const CHOICE_STORAGE_KEY = 'ai-chat-model'
const NO_MODEL = ''

const choiceSchema = z.object({ provider: z.string(), modelId: z.string() })

const storeChoice = (choice: z.infer<typeof choiceSchema>) => writeStoredValue(CHOICE_STORAGE_KEY, JSON.stringify(choice))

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
 * Keeps the conversation and the unsent question for as long as the component is mounted. Only the chosen model is stored, in this browser.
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
    const [isAnswering, setIsAnswering] = useState(false)
    const [failure, setFailure] = useState<AiChatFailure | null>(null)

    const choice = parseStoredJson(useStoredValue(CHOICE_STORAGE_KEY), choiceSchema)
    const stream = useAiChatStream()
    const refreshModels = useRefreshAiModels({ successMessage: modelsRefreshedMessage, toErrorMessage: getErrorMessage })
    const { data: allProviders = [] } = useQuery(aiProvidersQueryOptions())
    const providers = allProviders.filter(({ status }) => status === 'active')
    const provider = (providers.find((item) => item.provider === choice?.provider) ?? providers[0])?.provider
    const modelsQuery = useQuery({ ...aiModelsQueryOptions(provider), enabled: isOpen && provider !== undefined })
    const models = modelsQuery.data ?? []
    const modelId = (models.find((item) => item.modelId === choice?.modelId) ?? models[0])?.modelId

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
        storeChoice({ provider: nextProvider, modelId: NO_MODEL })
    }

    const changeModel = (nextModelId: string) => {
        if (provider !== undefined) storeChoice({ provider, modelId: nextModelId })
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
        onModelChange: changeModel,
        onRefreshModels: refresh,
        onQuestionChange: setQuestion,
        onSend: send,
        onResend: resend,
        onCancel: cancel,
        onClear: clear,
    }
}
