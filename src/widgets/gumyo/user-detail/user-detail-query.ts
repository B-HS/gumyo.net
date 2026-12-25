import { z } from 'zod'
import type { RequestLogListQuery } from '@entities/gumyo/request-log/request-log.api'
import { createEnumParam, dateParam, pageParam, textParam } from '@shared/gumyo/lib/list-query'
import { KST_TIME_ZONE } from '@shared/lib/date'
import { addDaysToDateOnly, getTodayDateOnly } from '@shared/lib/date-only'

export const USER_LIST_PATH = '/admin/users'

export const USER_DETAIL_TABS = ['overview', 'requests'] as const

export type UserDetailTab = (typeof USER_DETAIL_TABS)[number]

export const DEFAULT_REQUEST_DAYS = 7

/** What the address of a user holds. `page` is the page of the requests, while `list` has the whole search of the list of users. */
export const userDetailAddressSchema = z.object({
    tab: createEnumParam(USER_DETAIL_TABS),
    list: textParam,
    from: dateParam,
    to: dateParam,
    page: pageParam,
})

export type UserDetailAddress = z.infer<typeof userDetailAddressSchema>

export const createUserPath = (userId: string | number) => `${USER_LIST_PATH}/${encodeURIComponent(userId)}`

/** Requests of the user in the period of the address, or in the last seven days in Korea without one. */
export const toUserRequestQuery = (userId: string, { from, to, page }: UserDetailAddress) => {
    const hasPeriod = from !== undefined || to !== undefined
    const defaultFrom = addDaysToDateOnly(getTodayDateOnly(KST_TIME_ZONE), 1 - DEFAULT_REQUEST_DAYS)

    return { userId, from: hasPeriod ? from : defaultFrom, to, page } satisfies RequestLogListQuery
}

/** The newest sessions of the user that still work. Its total is the number of devices that are signed in. */
export const createUserSessionQuery = (userId: string) => ({ userId, sort: 'updatedAt', order: 'desc', limit: 5 }) as const
