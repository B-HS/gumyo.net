'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useAiChatStream, useRefreshAiModels } from '@entities/ai/ai.query'
import { aiModelsQueryOptions, aiProvidersQueryOptions } from '@entities/ai/ai.query-options'
import { japaneseResumeContentsQueryOptions } from '@entities/japanese-resume/japanese-resume.query'
import { AI_FEATURE_KEY, type AiConversationMessage, appendAnswer, buildAiMessages } from '@entities/rirekisyo/ai/ai-context'
import { getAiFailureMessage } from '@entities/rirekisyo/ai/get-ai-failure-message'
import { ApiError } from '@shared/api/api-error'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

/**
 * Keeps the conversation, the unsent question and the chosen model until the page is loaded again. Nothing is stored.
 * The models and the documents are read only while the sheet is open. A question waits for the documents, so it is never answered without them.
 */
export const useAiConversation = ({ isOpen }: { isOpen: boolean }) => {
    const requestRef = useRef<AbortController | null>(null)
    const [messages, setMessages] = useState<AiConversationMessage[]>([])
    const [question, setQuestion] = useState('')
    const [chosenProvider, setChosenProvider] = useState<string | null>(null)
    const [chosenModelId, setChosenModelId] = useState<string | null>(null)
    const [isAnswering, setIsAnswering] = useState(false)
    const [failureMessage, setFailureMessage] = useState<string | null>(null)

    const queryClient = useQueryClient()
    const stream = useAiChatStream()
    const { data: allProviders = [] } = useQuery(aiProvidersQueryOptions())
    const providers = allProviders.filter(({ status }) => status === 'active')
    const provider = (providers.find((item) => item.provider === chosenProvider) ?? providers[0])?.provider
    const modelsQuery = useQuery({ ...aiModelsQueryOptions(provider), enabled: isOpen && provider !== undefined })
    const models = modelsQuery.data ?? []
    const modelId = (models.find((item) => item.modelId === chosenModelId) ?? models[0])?.modelId
    const refreshModels = useRefreshAiModels({ successMessage: RIREKISYO_MESSAGES.ai.modelsRefreshed, toErrorMessage: getAiFailureMessage })
    useQuery({ ...japaneseResumeContentsQueryOptions(), enabled: isOpen && provider !== undefined })

    const send = async (text: string) => {
        if (provider === undefined || modelId === undefined || isAnswering) return

        const request = new AbortController()
        const answerId = crypto.randomUUID()
        const conversation: AiConversationMessage[] = [...messages, { id: crypto.randomUUID(), role: 'user', content: text }]
        requestRef.current = request
        setQuestion('')
        setMessages(conversation)
        setFailureMessage(null)
        setIsAnswering(true)

        const fail = (message: string) => {
            if (request.signal.aborted) return
            setIsAnswering(false)
            setFailureMessage(message)
            toast.error(message)
        }

        const documents = await queryClient.fetchQuery(japaneseResumeContentsQueryOptions()).catch(() => null)
        if (request.signal.aborted) return
        if (documents === null) return fail(RIREKISYO_MESSAGES.ai.documentsFailed)

        let hasAnswer = false
        try {
            await stream.send({
                provider,
                modelId,
                messages: buildAiMessages(documents, conversation),
                featureKey: AI_FEATURE_KEY,
                onDelta: (delta) => {
                    hasAnswer = true
                    setMessages((current) => appendAnswer(current, delta, answerId))
                },
            })
            if (request.signal.aborted) return
            if (!hasAnswer) throw new ApiError('INVALID_RESPONSE')
            setIsAnswering(false)
        } catch (error) {
            fail(getAiFailureMessage(error))
        }
    }

    const stop = () => {
        requestRef.current?.abort()
        stream.cancel()
        setIsAnswering(false)
    }

    const clear = () => {
        stop()
        setMessages([])
        setFailureMessage(null)
    }

    const changeProvider = (nextProvider: string) => {
        setChosenProvider(nextProvider)
        setChosenModelId(null)
    }

    useEffect(() => () => requestRef.current?.abort(), [])

    return {
        providers,
        provider: provider ?? '',
        models,
        modelId: modelId ?? '',
        modelsErrorMessage: modelsQuery.error ? getAiFailureMessage(modelsQuery.error) : undefined,
        isLoadingModels: modelsQuery.isPending,
        isRefreshingModels: refreshModels.isPending,
        messages,
        question,
        isAnswering,
        failureMessage,
        onProviderChange: changeProvider,
        onModelChange: setChosenModelId,
        onRefreshModels: () => {
            if (provider !== undefined) refreshModels.mutate(provider)
        },
        onQuestionChange: setQuestion,
        onSend: (text: string) => void send(text),
        onStop: stop,
        onClear: clear,
    }
}
