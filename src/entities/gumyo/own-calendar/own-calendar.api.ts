import { z } from 'zod'
import { calendarSubscriptionSchema } from '@entities/hub-calendar/hub-calendar.type'
import { calendarIdSchema } from '@entities/hub-calendar/hub-calendar.validate'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const GROUP_ORDER_PATH = '/api/calendar/groups/order'
const SUBSCRIPTION_PATH = '/api/calendar/subscription'
const SUBSCRIPTION_NAME_MAX_LENGTH = 255

const groupIdsSchema = z.array(calendarIdSchema)
const groupOrderApiSchema = createApiDataSchema(z.object({ updated: z.literal(true) }))
const subscriptionApiSchema = createApiDataSchema(calendarSubscriptionSchema)

/** Name of the calendar on the devices that subscribe to it. The hub refuses an empty one. */
export const subscriptionNameSchema = z
    .string()
    .trim()
    .min(1, '이름을 입력하세요.')
    .max(SUBSCRIPTION_NAME_MAX_LENGTH, `${SUBSCRIPTION_NAME_MAX_LENGTH}자 이하로 입력하세요.`)

/**
 * Saves the order of the groups.
 * @param groupIds - every group of the user once. The hub refuses the order when one is missing or was deleted meanwhile
 */
export const reorderGroups = async (groupIds: readonly string[]) =>
    clientFetch(createHubUrl(GROUP_ORDER_PATH), groupOrderApiSchema, { method: 'PUT', body: { groupIds: groupIdsSchema.parse(groupIds) } })

export const renameSubscription = async (name: string) =>
    clientFetch(createHubUrl(SUBSCRIPTION_PATH), subscriptionApiSchema, { method: 'PATCH', body: { name: subscriptionNameSchema.parse(name) } })
