import { z } from 'zod'
import { postListItemSchema } from '@entities/trip/community/community.schema'
import { publicTripCardSchema } from '@entities/trip/trip/trip.schema'

/** What the first page shows to somebody who is not signed in. */
export const introHomeSchema = z.object({ recent: z.array(publicTripCardSchema), posts: z.array(postListItemSchema) })

export const communityHomeSchema = introHomeSchema.extend({
    thisWeek: z.array(publicTripCardSchema),
    thisMonth: z.array(publicTripCardSchema),
    popular: z.array(publicTripCardSchema),
    reviews: z.array(postListItemSchema),
})
