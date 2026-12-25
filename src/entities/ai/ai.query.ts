'use client'

import { queryOptions, skipToken, useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { AI_STREAM_INTERRUPTED_CODE, getAiModels, getAiProviders, refreshAiModels, streamAiChat } from '@entities/ai/ai.api'
import { COMMON_ERROR_MESSAGE, getErrorMessage } from '@shared/api/api-error'
import { QUERY_KEY } from '@shared/query/query-key'

type AiChatSendParams = Parameters<typeof streamAiChat>[0] & Pick<Parameters<typeof streamAiChat>[1], 'onDelta'>

const DEFAULT_ERROR_MESSAGE = 'AI 요청에 실패했습니다. 잠시 후 다시 시도하세요.'

const ERROR_MESSAGE_BY_CODE = { ...COMMON_ERROR_MESSAGE, [AI_STREAM_INTERRUPTED_CODE]: '답변이 끝나기 전에 연결이 끊겼습니다.' }

/**
 * Turns a failed AI request into a sentence for the visitor. A failure that carries only a code gives a general sentence, so the code is never shown.
 */
export const getAiErrorMessage = (error: unknown) => getErrorMessage(error, ERROR_MESSAGE_BY_CODE, DEFAULT_ERROR_MESSAGE)

export const aiProvidersQueryOptions = () =>
    queryOptions({
        queryKey: QUERY_KEY.AI.PROVIDERS,
        queryFn: getAiProviders,
        retry: false,
    })

/** Reads the models of a provider. Nothing is requested until the provider is known. */
export const aiModelsQueryOptions = (provider?: string) =>
    queryOptions({
        queryKey: QUERY_KEY.AI.MODELS(provider ?? ''),
        queryFn: provider ? () => getAiModels(provider) : skipToken,
        retry: false,
    })

export const useRefreshAiModels = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (provider: string) => refreshAiModels(provider),
        networkMode: 'always',
        onSuccess: (_result, provider) => queryClient.invalidateQueries({ queryKey: QUERY_KEY.AI.MODELS(provider) }),
        onError: (error) => toast.error(getAiErrorMessage(error)),
    })
}

/**
 * Keeps one running answer. A new question cancels the one before it, and leaving the screen cancels the running one.
 * A cancelled `send` rejects with an `AbortError`, which the caller must not report as a failure.
 */
export const useAiChatStream = () => {
    const controllerRef = useRef<AbortController | null>(null)
    const [isStreaming, setIsStreaming] = useState(false)

    const cancel = () => controllerRef.current?.abort()

    const send = async ({ onDelta, ...request }: AiChatSendParams) => {
        cancel()
        const controller = new AbortController()
        controllerRef.current = controller
        setIsStreaming(true)

        try {
            await streamAiChat(request, { signal: controller.signal, onDelta })
        } finally {
            if (controllerRef.current === controller) {
                controllerRef.current = null
                setIsStreaming(false)
            }
        }
    }

    useEffect(() => () => controllerRef.current?.abort(), [])

    return { send, cancel, isStreaming }
}
