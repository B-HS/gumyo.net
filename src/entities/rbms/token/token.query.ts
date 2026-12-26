'use client'

import { z } from 'zod'
import { TOKEN_API_PATH } from '@entities/rbms/token/token.query-options'
import { issuedApiTokenSchema } from '@entities/rbms/token/token.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { useMutationErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

/** Issues a token. The cache drops it as soon as the caller resets the finished request. */
export const useIssueApiToken = () =>
    useToastMutation({
        gcTime: 0,
        mutationFn: (label: string) => sendRbms(TOKEN_API_PATH, createApiDataSchema(issuedApiTokenSchema), { method: 'POST', body: { label } }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [RBMS_QUERY_KEY.TOKEN.LIST],
    })

export const useRevokeApiToken = () =>
    useToastMutation({
        mutationFn: (tokenId: string) => sendRbms(`${TOKEN_API_PATH}/${encodeURIComponent(tokenId)}`, z.void(), { method: 'DELETE' }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [RBMS_QUERY_KEY.TOKEN.LIST],
    })
