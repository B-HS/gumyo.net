import { queryOptions } from '@tanstack/react-query'
import { endSession, endUserSessions, getUserSessionList } from '@entities/gumyo/user-session/user-session.api'
import type { UserSessionListQuery } from '@entities/gumyo/user-session/user-session.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { type ConsoleMutationFeedback, useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

const SESSION_AND_USER_KEYS = [CONSOLE_QUERY_KEY.USER_SESSIONS.ALL, CONSOLE_QUERY_KEY.USERS.ALL]

export const userSessionListQueryOptions = (query: UserSessionListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.USER_SESSIONS.LIST(query),
        queryFn: () => getUserSessionList(query, request),
    })

/** Takes the session ID. */
export const useEndSession = (feedback?: ConsoleMutationFeedback<string, Awaited<ReturnType<typeof endSession>>>) =>
    useConsoleMutation({
        mutationFn: endSession,
        invalidate: SESSION_AND_USER_KEYS,
        successMessage: '기기를 로그아웃했습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '기기를 로그아웃하지 못했습니다.'),
        ...feedback,
    })

/** Takes the user ID and ends every session of that user, the current one included. */
export const useEndUserSessions = (feedback?: ConsoleMutationFeedback<string, void>) =>
    useConsoleMutation({
        mutationFn: endUserSessions,
        invalidate: SESSION_AND_USER_KEYS,
        successMessage: '모든 기기를 로그아웃했습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '모든 기기를 로그아웃하지 못했습니다.'),
        ...feedback,
    })
