import { queryOptions } from '@tanstack/react-query'
import {
    getApiTokens,
    getMyApiTokenChoices,
    getMyApiTokens,
    issueMyApiToken,
    revokeApiToken,
    revokeMyApiToken,
} from '@entities/gumyo/api-token/api-token.api'
import type { ApiTokenListQuery } from '@entities/gumyo/api-token/api-token.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { type ConsoleMutationFeedback, useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { useSecretMutation } from '@shared/gumyo/hooks/use-secret-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

const REVOKE_OPTIONS = {
    invalidate: [CONSOLE_QUERY_KEY.API_TOKENS.ALL, CONSOLE_QUERY_KEY.MY_OVERVIEW.ALL],
    successMessage: '토큰을 폐기했습니다.',
    toErrorMessage: (error: Error) => getConsoleErrorMessage(error, '토큰을 폐기하지 못했습니다.', { NOT_FOUND: '이미 폐기된 항목입니다.' }),
}

export const apiTokenListQueryOptions = (query: ApiTokenListQuery, request?: HubRequest) =>
    queryOptions({ queryKey: CONSOLE_QUERY_KEY.API_TOKENS.LIST(query), queryFn: () => getApiTokens(query, request) })

export const myApiTokensQueryOptions = (request?: HubRequest) =>
    queryOptions({ queryKey: [...CONSOLE_QUERY_KEY.API_TOKENS.ALL, 'mine'], queryFn: () => getMyApiTokens(request) })

/** The permissions follow the roles of the visitor, and the limit is what administrators decided. */
export const myApiTokenChoicesQueryOptions = (request?: HubRequest) =>
    queryOptions({ queryKey: [...CONSOLE_QUERY_KEY.API_TOKENS.ALL, 'choices'], queryFn: () => getMyApiTokenChoices(request) })

export const useIssueMyApiToken = () =>
    useSecretMutation({ mutationFn: issueMyApiToken, invalidate: [CONSOLE_QUERY_KEY.API_TOKENS.ALL, CONSOLE_QUERY_KEY.MY_OVERVIEW.ALL] })

/** Takes the ID of a token of any user. */
export const useRevokeApiToken = (feedback?: ConsoleMutationFeedback<number, Awaited<ReturnType<typeof revokeApiToken>>>) =>
    useConsoleMutation({ ...REVOKE_OPTIONS, mutationFn: revokeApiToken, ...feedback })

/** Takes the ID of a token of the visitor. */
export const useRevokeMyApiToken = (feedback?: ConsoleMutationFeedback<number, Awaited<ReturnType<typeof revokeMyApiToken>>>) =>
    useConsoleMutation({ ...REVOKE_OPTIONS, mutationFn: revokeMyApiToken, ...feedback })
