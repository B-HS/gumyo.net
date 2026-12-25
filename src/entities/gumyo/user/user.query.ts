import { queryOptions } from '@tanstack/react-query'
import { banUser, getUserDetail, getUserList, setUserRoles, unbanUser, updateUserQuota } from '@entities/gumyo/user/user.api'
import type { UserBanInput, UserListQuery, UserQuotaInput, UserRolesInput } from '@entities/gumyo/user/user.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { type ConsoleMutationFeedback, useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

const USER_KEYS = [CONSOLE_QUERY_KEY.USERS.ALL]
const USER_AND_SESSION_KEYS = [...USER_KEYS, CONSOLE_QUERY_KEY.USER_SESSIONS.ALL]

const ROLE_ERROR_MESSAGE = { LAST_ADMIN: '마지막 관리자의 권한은 뺄 수 없습니다.' }
const BAN_ERROR_MESSAGE = {
    LAST_ADMIN: '마지막 관리자는 차단할 수 없습니다.',
    YOU_CANNOT_BAN_YOURSELF: '자기 자신은 차단할 수 없습니다.',
}

export const userListQueryOptions = (query: UserListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.USERS.LIST(query),
        queryFn: () => getUserList(query, request),
    })

export const userDetailQueryOptions = (id: string, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.USERS.DETAIL(id),
        queryFn: () => getUserDetail(id, request),
    })

export const useUpdateUserQuota = (feedback?: ConsoleMutationFeedback<UserQuotaInput, Awaited<ReturnType<typeof updateUserQuota>>>) =>
    useConsoleMutation({
        mutationFn: updateUserQuota,
        invalidate: USER_KEYS,
        successMessage: '저장 한도를 바꿨습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '저장 한도를 바꾸지 못했습니다.'),
        ...feedback,
    })

export const useSetUserRoles = (feedback?: ConsoleMutationFeedback<UserRolesInput, void>) =>
    useConsoleMutation({
        mutationFn: setUserRoles,
        invalidate: USER_AND_SESSION_KEYS,
        successMessage: '역할을 바꿨습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '역할을 바꾸지 못했습니다.', ROLE_ERROR_MESSAGE),
        ...feedback,
    })

export const useBanUser = (feedback?: ConsoleMutationFeedback<UserBanInput, void>) =>
    useConsoleMutation({
        mutationFn: banUser,
        invalidate: USER_AND_SESSION_KEYS,
        successMessage: '사용자를 차단했습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '차단하지 못했습니다.', BAN_ERROR_MESSAGE),
        ...feedback,
    })

/** Takes the user ID. */
export const useUnbanUser = (feedback?: ConsoleMutationFeedback<string, void>) =>
    useConsoleMutation({
        mutationFn: unbanUser,
        invalidate: USER_AND_SESSION_KEYS,
        successMessage: '차단을 해제했습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '차단을 해제하지 못했습니다.'),
        ...feedback,
    })
