import { queryOptions } from '@tanstack/react-query'
import { getApiLimits, resetUserApiLimit, updateDefaultApiLimit, updateUserApiLimit } from '@entities/gumyo/api-limit/api-limit.api'
import type { HubRequest } from '@shared/api/client-fetch'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

/** The lists of tokens show the limit of their owners. */
const LIMIT_KEYS = [CONSOLE_QUERY_KEY.API_LIMITS.ALL, CONSOLE_QUERY_KEY.API_TOKENS.ALL]
const UPDATE_OPTIONS = {
    invalidate: LIMIT_KEYS,
    successMessage: '요청 한도를 바꿨습니다.',
    toErrorMessage: (error: Error) => getConsoleErrorMessage(error, '요청 한도를 바꾸지 못했습니다.', { NOT_FOUND: '없는 사용자입니다.' }),
}

export const apiLimitQueryOptions = (request?: HubRequest) =>
    queryOptions({ queryKey: CONSOLE_QUERY_KEY.API_LIMITS.ALL, queryFn: () => getApiLimits(request) })

/** Changes the limit of everybody who has none of their own. */
export const useUpdateDefaultApiLimit = () => useConsoleMutation({ ...UPDATE_OPTIONS, mutationFn: updateDefaultApiLimit })

export const useUpdateUserApiLimit = () => useConsoleMutation({ ...UPDATE_OPTIONS, mutationFn: updateUserApiLimit })

/** Takes the ID of a user, whose limit is the default one again. */
export const useResetUserApiLimit = () =>
    useConsoleMutation({ ...UPDATE_OPTIONS, mutationFn: resetUserApiLimit, successMessage: '기본 한도로 되돌렸습니다.' })
