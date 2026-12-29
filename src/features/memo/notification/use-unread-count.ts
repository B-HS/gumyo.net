'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { notificationsQueryOptions } from '@entities/memo/notification/notification.query'

/** How much the user has not seen yet. `0` until the hub has answered. */
export const useUnreadCount = () => useInfiniteQuery(notificationsQueryOptions('inbox')).data?.pages[0]?.unreadCount ?? 0
