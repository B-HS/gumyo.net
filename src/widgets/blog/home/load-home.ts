import 'server-only'
import { getMessageTimeline } from '@entities/blog-message/blog-message'
import { getCategoryList } from '@entities/category/category'
import { getPostList } from '@entities/post/post'
import { getTagList } from '@entities/tag/tag'
import { HOME_LATEST_LIMIT, HOME_LOG_MAX_LIMIT, HOME_NOTICE_LIMIT, HOME_TAG_LIMIT } from '@widgets/blog/home/home-layout.constant'

export const loadHome = async () => {
    const [notices, recent, categories, tags, timeline] = await Promise.all([
        getPostList({ limit: HOME_NOTICE_LIMIT, isNotice: 'true' }),
        getPostList({ limit: HOME_LATEST_LIMIT, isNotice: 'false' }),
        getCategoryList(),
        getTagList(),
        getMessageTimeline({ limit: HOME_LOG_MAX_LIMIT }),
    ])

    return {
        notices,
        recent,
        topics: categories.filter((category) => category.postCount > 0).toSorted((a, b) => b.postCount - a.postCount || a.categoryId - b.categoryId),
        tags: tags
            .filter((tag) => tag.postCount > 0)
            .toSorted((a, b) => b.postCount - a.postCount || a.tagId - b.tagId)
            .slice(0, HOME_TAG_LIMIT),
        logs: timeline.content,
        logTotal: timeline.totalElements,
    }
}
