import { keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { AiSwitchStatus } from '@entities/ai/ai.type'
import { deleteAiConnection, getAiConnections, getAiPrompts, getAiSessions, switchAiConnection } from '@entities/gumyo/ai-admin/ai-admin.api'
import type { AiConnectionListQuery, AiPromptListQuery, AiSessionListQuery } from '@entities/gumyo/ai-admin/ai-admin.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { QUERY_KEY } from '@shared/query/query-key'

const ERROR_MESSAGE_BY_CODE = {
    AI_PROVIDER_NEEDS_REAUTH: '사용자가 다시 연결해야 합니다.',
    AI_PROVIDER_NOT_FOUND: '이미 없는 연결입니다.',
}

/** @param request - the server passes `fetchAsViewer` to fill the first screen */
export const aiConnectionListQueryOptions = (query: AiConnectionListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.AI_CONNECTIONS.LIST(query),
        queryFn: () => getAiConnections(query, request),
        placeholderData: keepPreviousData,
    })

/** @param request - the server passes `fetchAsViewer` to fill the first screen */
export const aiSessionListQueryOptions = (query: AiSessionListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.AI_SESSIONS.LIST(query),
        queryFn: () => getAiSessions(query, request),
        placeholderData: keepPreviousData,
    })

/** @param request - the server passes `fetchAsViewer` to fill the first screen */
export const aiPromptListQueryOptions = (query: AiPromptListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.AI_PROMPTS.LIST(query),
        queryFn: () => getAiPrompts(query, request),
        placeholderData: keepPreviousData,
    })

const useInvalidateConnections = () => {
    const queryClient = useQueryClient()

    return () => Promise.all([CONSOLE_QUERY_KEY.AI_CONNECTIONS.ALL, QUERY_KEY.AI.ALL].map((queryKey) => queryClient.invalidateQueries({ queryKey })))
}

/** Switches the connection of any user on or off. The list is read again after a failure too, because the connection may have changed or gone. */
export const useSwitchAiConnection = () => {
    const invalidateConnections = useInvalidateConnections()

    return useMutation({
        mutationFn: ({ id, status }: { id: number; status: AiSwitchStatus }) => switchAiConnection(id, status),
        networkMode: 'always',
        onSuccess: (_result, { status }) => toast.success(status === 'active' ? '다시 사용하게 했습니다.' : '사용을 중지했습니다.'),
        onError: (error) => toast.error(getConsoleErrorMessage(error, '상태를 바꾸지 못했습니다.', ERROR_MESSAGE_BY_CODE)),
        onSettled: invalidateConnections,
    })
}

/** Deletes the connection of any user. Its conversations stay. The list is read again after a failure too. */
export const useDeleteAiConnection = () => {
    const invalidateConnections = useInvalidateConnections()

    return useMutation({
        mutationFn: (id: number) => deleteAiConnection(id),
        networkMode: 'always',
        onSuccess: () => toast.success('연결을 삭제했습니다.'),
        onError: (error) => toast.error(getConsoleErrorMessage(error, '삭제하지 못했습니다.', ERROR_MESSAGE_BY_CODE)),
        onSettled: invalidateConnections,
    })
}
