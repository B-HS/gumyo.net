'use client'

import { useQuery } from '@tanstack/react-query'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import type { ListCondition } from '@features/gumyo/list-toolbar/list-toolbar'
import { isNotFoundError } from '@shared/api/api-error'

type UserConditionOptions = {
    /** `userId` in the address of the list. */
    userId: string | undefined
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
    /** Email in the first row of the list, for a viewer who may not read the user. */
    firstEmail?: string | null
}

const USER_CONDITION = { name: '사용자', params: ['userId'] } as const
const MISSING_USER_TEXT = '없는 사용자'
const UNKNOWN_USER_TEXT = '고른 사용자'

/**
 * Condition of a list that shows one user, or `null` without `userId`. It has the email even when the list is empty.
 * Prefetch `userDetailQueryOptions(userId, fetchAsViewer)` in the page, so that the first HTML has it too.
 */
export const useUserCondition = ({ userId, canOpenUsers, firstEmail }: UserConditionOptions): ListCondition | null => {
    const { data, error } = useQuery({ ...userDetailQueryOptions(userId ?? ''), enabled: canOpenUsers && userId !== undefined })

    if (userId === undefined) return null
    if (isNotFoundError(error)) return { ...USER_CONDITION, value: MISSING_USER_TEXT }
    return { ...USER_CONDITION, value: data?.user.email ?? firstEmail ?? UNKNOWN_USER_TEXT }
}
