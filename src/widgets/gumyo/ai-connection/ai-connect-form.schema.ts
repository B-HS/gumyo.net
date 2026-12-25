import { z } from 'zod'
import type { AiConnectInput, AiProviderName } from '@entities/ai/ai.type'

export const AI_CONNECT_METHODS = ['apikey', 'token', 'oauth'] as const

/** How the credentials are given: an API key, one codex access token, or the three tokens of a codex sign-in. */
export type AiConnectMethod = (typeof AI_CONNECT_METHODS)[number]

export type AiCredentialName = 'apiKey' | 'accessToken' | 'idToken' | 'refreshToken' | 'accountId'

const TOKEN_MAX_LENGTH = 8192

export const AI_CREDENTIAL = {
    apiKey: { label: 'API 키', maxLength: 512, isOptional: false },
    accessToken: { label: 'Access Token', maxLength: TOKEN_MAX_LENGTH, isOptional: false },
    idToken: { label: 'ID Token', maxLength: TOKEN_MAX_LENGTH, isOptional: false },
    refreshToken: { label: 'Refresh Token', maxLength: TOKEN_MAX_LENGTH, isOptional: false },
    accountId: { label: '계정 ID', maxLength: 255, isOptional: true },
} as const satisfies Record<AiCredentialName, { label: string; maxLength: number; isOptional: boolean }>

/** Fields that each method shows, checks and sends. */
export const AI_CREDENTIALS_BY_METHOD = {
    apikey: ['apiKey'],
    token: ['accessToken', 'accountId'],
    oauth: ['accessToken', 'idToken', 'refreshToken'],
} as const satisfies Record<AiConnectMethod, readonly AiCredentialName[]>

const findIssue = (name: AiCredentialName, value: string) => {
    const { label, maxLength, isOptional } = AI_CREDENTIAL[name]
    if (value === '') return isOptional ? null : `${label} 값을 입력하세요.`
    return value.length > maxLength ? `${maxLength}자까지 쓸 수 있습니다.` : null
}

const credentialText = z.string().trim()

/** Only the fields of the chosen method are checked, so a value left in a hidden field cannot block the form. */
export const aiConnectFormSchema = z
    .object({
        method: z.enum(AI_CONNECT_METHODS),
        apiKey: credentialText,
        accessToken: credentialText,
        idToken: credentialText,
        refreshToken: credentialText,
        accountId: credentialText,
    })
    .superRefine((values, context) => {
        AI_CREDENTIALS_BY_METHOD[values.method].forEach((name) => {
            const message = findIssue(name, values[name])
            if (message !== null) context.addIssue({ code: 'custom', path: [name], message })
        })
    })

export type AiConnectFormValues = z.infer<typeof aiConnectFormSchema>

/** Turns checked values into the request, without what was typed for another method. */
export const toAiConnectInput = (provider: AiProviderName, values: AiConnectFormValues): AiConnectInput => {
    const { method, apiKey, accessToken, idToken, refreshToken, accountId } = values
    if (provider !== 'codex') return { provider, credentials: { apiKey } }
    if (method === 'oauth') return { provider, credentials: { accessToken, idToken, refreshToken } }

    return { provider, credentials: { accessToken, accountId: accountId || undefined } }
}
