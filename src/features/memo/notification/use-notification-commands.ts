'use client'

import { type InfiniteData, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { notificationApi } from '@entities/memo/notification/notification.api'
import type { MemoNotification, MemoNotificationList, NotificationShelf } from '@entities/memo/notification/notification.schema'
import { getErrorMessage } from '@shared/api/api-error'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

type Pages = InfiniteData<MemoNotificationList, string>

const SHELVES: readonly NotificationShelf[] = ['inbox', 'unread', 'archived']

/** What the user can do with notifications and with what is still to ring. The hub keeps both, so it needs a connection. Each resolves to whether it worked. */
export const useNotificationCommands = () => {
    const queryClient = useQueryClient()
    const t = useTranslations('memo')

    /** Shows at once what the hub has done. The other shelves are read again when they are opened. */
    const show = (change: (item: MemoNotification) => MemoNotification | null, unreadCount: number | null) =>
        SHELVES.forEach((shelf) => {
            queryClient.setQueryData<Pages>(MEMO_QUERY_KEY.NOTIFICATIONS_OF(shelf), (former) =>
                former === undefined
                    ? former
                    : {
                          ...former,
                          pages: former.pages.map((page) => ({
                              ...page,
                              unreadCount: unreadCount ?? page.unreadCount,
                              items: page.items.flatMap((item) => change(item) ?? []),
                          })),
                      },
            )
            void queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.NOTIFICATIONS_OF(shelf), refetchType: 'none' })
        })

    const run = async (task: () => Promise<unknown>) => {
        try {
            await task()
            return true
        } catch (error) {
            toast.error(getErrorMessage(error, {}, t('notificationFailed')))
            return false
        }
    }

    const isChosen = (ids: readonly number[] | undefined, { id }: MemoNotification) => ids === undefined || ids.includes(id)

    const finishSchedule = async (scheduleId: string, task: () => Promise<unknown>) => {
        await task()
        show((item) => (item.scheduleId === scheduleId ? null : item), null)
        await Promise.all([
            queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.SCHEDULES }),
            queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.NOTIFICATIONS }),
        ])
    }

    return {
        /** Without `ids` all of them. */
        read: (ids?: readonly number[], value = true) =>
            run(async () => {
                const { unreadCount } = await notificationApi.read({ ids, value })
                const readAt = value ? new Date().toISOString() : null
                show((item) => (isChosen(ids, item) ? { ...item, readAt: value ? (item.readAt ?? readAt) : null } : item), unreadCount)
            }),
        archive: (ids?: readonly number[], value = true) =>
            run(async () => {
                const { unreadCount } = await notificationApi.archive({ ids, value })
                show((item) => (isChosen(ids, item) ? null : item), unreadCount)
            }),
        complete: (scheduleId: string) => run(() => finishSchedule(scheduleId, () => notificationApi.complete(scheduleId))),
        snooze: (scheduleId: string, until: Date) =>
            run(() => finishSchedule(scheduleId, () => notificationApi.snooze(scheduleId, until.toISOString()))),
    }
}
