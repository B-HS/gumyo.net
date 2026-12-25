import { useQueryClient } from '@tanstack/react-query'
import { renameSubscription, reorderGroups } from '@entities/gumyo/own-calendar/own-calendar.api'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { QUERY_KEY } from '@shared/query/query-key'

const GROUPS_CHANGED_MESSAGE = '그룹 목록이 그사이 바뀌었습니다. 새 목록에서 다시 옮기세요.'

const REORDER_ERROR_MESSAGE = {
    CALENDAR_GROUP_NOT_FOUND: GROUPS_CHANGED_MESSAGE,
    VALIDATION_ERROR: GROUPS_CHANGED_MESSAGE,
} as const

/** Saves the order of the groups. The groups are read again after a failure too, because another window may have added or deleted one. */
export const useReorderGroups = () => {
    const queryClient = useQueryClient()

    return useToastMutation({
        mutationFn: async (groupIds: readonly string[]) => {
            try {
                return await reorderGroups(groupIds)
            } catch (error) {
                void queryClient.invalidateQueries({ queryKey: QUERY_KEY.HUB_CALENDAR.GROUPS })
                throw error
            }
        },
        toErrorMessage: (error) => getConsoleErrorMessage(error, '그룹 순서를 바꾸지 못했습니다.', REORDER_ERROR_MESSAGE),
        invalidate: [QUERY_KEY.HUB_CALENDAR.GROUPS],
        scope: { id: 'calendar-group-order' },
    })
}

export const useRenameSubscription = () =>
    useToastMutation({
        mutationFn: renameSubscription,
        successMessage: '구독 이름을 바꿨습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '구독 이름을 바꾸지 못했습니다.'),
        invalidate: [QUERY_KEY.HUB_CALENDAR.SUBSCRIPTION],
    })
