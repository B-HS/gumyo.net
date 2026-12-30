'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { connectAiProvider, deleteAiProvider, refreshAiModels, streamAiChat, updateAiProvider } from '@entities/ai/ai.api'
import type { AiConnectInput, AiProviderChanges } from '@entities/ai/ai.type'
import { COMMON_ERROR_MESSAGE, getErrorMessage } from '@shared/api/api-error'
import { STREAM_INTERRUPTED_CODE } from '@shared/api/event-stream'
import { useSecretMutation } from '@shared/hooks/use-secret-mutation'
import { QUERY_KEY } from '@shared/query/query-key'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'

type AiChatSendParams = Parameters<typeof streamAiChat>[0] & Pick<Parameters<typeof streamAiChat>[1], 'onDelta'>

const DEFAULT_ERROR_MESSAGE = 'AI 요청에 실패했습니다. 잠시 후 다시 시도하세요.'

const ERROR_MESSAGE_BY_CODE = { ...COMMON_ERROR_MESSAGE, [STREAM_INTERRUPTED_CODE]: '답변이 끝나기 전에 연결이 끊겼습니다.' }

/**
 * Turns a failed AI request into a sentence for the visitor. A failure that carries only a code gives a general sentence, so the code is never shown.
 */
export const getAiErrorMessage = (error: unknown) => getErrorMessage(error, ERROR_MESSAGE_BY_CODE, DEFAULT_ERROR_MESSAGE)

type RefreshModelsMessages = { successMessage?: string; toErrorMessage?: (error: Error) => string | undefined }

/**
 * Asks a provider for its models again. The failure is told in Korean.
 * Another language passes its own `toErrorMessage`, and a site that already reports every failure passes one that returns `undefined`.
 */
export const useRefreshAiModels = ({ successMessage, toErrorMessage = getAiErrorMessage }: RefreshModelsMessages = {}) => {
    const queryClient = useQueryClient()

    return useToastMutation({
        mutationFn: (provider: string) => refreshAiModels(provider),
        onSuccess: (_result, provider) => queryClient.invalidateQueries({ queryKey: QUERY_KEY.AI.MODELS(provider) }),
        successMessage,
        toErrorMessage,
    })
}

/**
 * Connects a provider. The credentials stay in the request only: neither the query cache nor the mutation cache keeps them after it ends.
 * `connect` rejects without a toast, so the form can show `getAiErrorMessage` and keep what was typed.
 */
export const useConnectAiProvider = (successMessage = 'AI 를 연결했습니다.') => {
    const { submit, isPending } = useSecretMutation({ mutationFn: connectAiProvider, invalidate: [QUERY_KEY.AI.ALL] })

    const connect = async (input: AiConnectInput) => {
        const connected = await submit(input)
        toast.success(successMessage)
        return connected
    }

    return { connect, isPending }
}

const getUpdateMessage = ({ status }: AiProviderChanges) => {
    if (status === undefined) return '이름을 바꿨습니다.'
    return status === 'active' ? '다시 사용합니다.' : '사용을 중지했습니다.'
}

type ProviderMessages<Input> = { getSuccessMessage?: (input: Input) => string | undefined; toErrorMessage?: (error: unknown) => string }

/** Renames a connection or switches it on or off. A site in another language passes its own messages, and none shows where there is none. The connections are read again after a failure too, because another screen may have changed them. */
export const useUpdateAiProvider = ({
    getSuccessMessage = getUpdateMessage,
    toErrorMessage = getAiErrorMessage,
}: ProviderMessages<AiProviderChanges> = {}) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, ...changes }: AiProviderChanges & { id: number }) => updateAiProvider(id, changes),
        networkMode: 'always',
        onSuccess: (_result, input) => {
            const message = getSuccessMessage(input)
            if (message !== undefined) toast.success(message)
        },
        onError: (error) => toast.error(toErrorMessage(error)),
        onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY.AI.ALL }),
    })
}

/** Deletes a connection. Its conversations stay. The connections are read again after a failure too. */
export const useDeleteAiProvider = ({
    successMessage = '연결을 삭제했습니다.',
    toErrorMessage = getAiErrorMessage,
}: { successMessage?: string } & Pick<ProviderMessages<number>, 'toErrorMessage'> = {}) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: number) => deleteAiProvider(id),
        networkMode: 'always',
        onSuccess: () => toast.success(successMessage),
        onError: (error) => toast.error(toErrorMessage(error)),
        onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY.AI.ALL }),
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
