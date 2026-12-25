import 'server-only'
import { getMessageTimeline } from '@entities/blog-message/blog-message'
import { getPostFacets } from '@entities/post/post'

const COUNT_ONLY_LIMIT = 1

export const getHomeStats = async () => {
    const [facets, timeline] = await Promise.all([getPostFacets(), getMessageTimeline({ limit: COUNT_ONLY_LIMIT })])

    return {
        postCount: facets.scopeTotal,
        logCount: timeline.totalElements,
        topicCount: facets.categories.filter(({ count }) => count > 0).length,
    }
}

export type HomeStats = Awaited<ReturnType<typeof getHomeStats>>
