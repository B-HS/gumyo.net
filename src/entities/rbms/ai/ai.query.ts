'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { z } from 'zod'
import { AI_OPERATOR_LIMITS_API_PATH, AI_SETTING_API_PATH, createAiCredentialApiPath } from '@entities/rbms/ai/ai.query-options'
import {
    aiCredentialSchema,
    type AiOperatorLimitsInput,
    aiOperatorLimitsSchema,
    type AiProvider,
    type AiUserSettingInput,
    aiUserSettingSchema,
} from '@entities/rbms/ai/ai.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { useMutationErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

const { CREDENTIALS, MODELS, SETTINGS, USAGE } = RBMS_QUERY_KEY.AI

const credentialBodySchema = createApiDataSchema(aiCredentialSchema)

/** Registers an API key. The cache drops the key as soon as the caller resets the finished request. */
export const useRegisterAiCredential = () => {
    const getErrorMessage = useMutationErrorMessage()
    const queryClient = useQueryClient()

    return useMutation({
        networkMode: 'always',
        gcTime: 0,
        mutationFn: ({ provider, apiKey }: { provider: AiProvider; apiKey: string }) =>
            sendRbms(createAiCredentialApiPath(provider), credentialBodySchema, { method: 'PUT', body: { api_key: apiKey } }),
        onSuccess: (_credential, { provider }) =>
            Promise.all([CREDENTIALS, MODELS(provider)].map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
        onError: (error) => toast.error(getErrorMessage(error)),
    })
}

/** Checks a stored key with its provider. The keys are read again after a failure too, because the server notes what went wrong. */
export const useValidateAiCredential = () => {
    const getErrorMessage = useMutationErrorMessage()
    const queryClient = useQueryClient()

    return useMutation({
        networkMode: 'always',
        mutationFn: (provider: AiProvider) => sendRbms(`${createAiCredentialApiPath(provider)}/validate`, credentialBodySchema, { method: 'POST' }),
        onError: (error) => toast.error(getErrorMessage(error)),
        onSettled: () => queryClient.invalidateQueries({ queryKey: CREDENTIALS }),
    })
}

export const useSetAiModel = () =>
    useToastMutation({
        mutationFn: ({ provider, model }: { provider: AiProvider; model: string }) =>
            sendRbms(createAiCredentialApiPath(provider), credentialBodySchema, { method: 'PATCH', body: { model } }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [CREDENTIALS],
    })

export const useRemoveAiCredential = () => {
    const queryClient = useQueryClient()

    return useToastMutation({
        mutationFn: (provider: AiProvider) => sendRbms(createAiCredentialApiPath(provider), z.void(), { method: 'DELETE' }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [CREDENTIALS],
        onSuccess: (_result, provider) => queryClient.invalidateQueries({ queryKey: MODELS(provider), refetchType: 'none' }),
    })
}

export const useSaveAiUserSetting = () =>
    useToastMutation({
        mutationFn: (input: AiUserSettingInput) =>
            sendRbms(AI_SETTING_API_PATH, createApiDataSchema(aiUserSettingSchema), { method: 'PUT', body: input }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [SETTINGS, USAGE],
    })

export const useSaveAiOperatorLimits = () =>
    useToastMutation({
        mutationFn: (input: AiOperatorLimitsInput) =>
            sendRbms(AI_OPERATOR_LIMITS_API_PATH, createApiDataSchema(aiOperatorLimitsSchema), { method: 'PUT', body: input }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [RBMS_QUERY_KEY.ADMIN.AI_LIMITS, USAGE],
    })
