'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'
import { getHubSession } from '@entities/auth/session.server'
import { TRENDER_CACHE_TAG } from '@entities/trender/trender-cache-tag.constant'
import { entityIdSchema } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import { runAction } from '@shared/api/run-action'

const refreshTargetSchema = z.object({ type: z.enum(['articles', 'reports']), id: entityIdSchema.optional() })

const createRefreshTag = ({ type, id }: z.infer<typeof refreshTargetSchema>) => {
    if (type === 'articles') return id === undefined ? TRENDER_CACHE_TAG.ARTICLES : TRENDER_CACHE_TAG.ARTICLE(id)
    return id === undefined ? TRENDER_CACHE_TAG.REPORTS : TRENDER_CACHE_TAG.REPORT(id)
}

/** Drops the saved lists, or one saved article or report, so the next read asks the hub again. Only signed-in visitors may call it. */
export const refreshTrender = async (target: z.input<typeof refreshTargetSchema>) =>
    runAction(async () => {
        if ((await getHubSession()) === null) throw new ApiError('UNAUTHORIZED')
        updateTag(createRefreshTag(refreshTargetSchema.parse(target)))
    })
