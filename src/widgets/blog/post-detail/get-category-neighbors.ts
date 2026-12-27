import { getPostList } from '@entities/post/post'

const SHOWN_LIMIT = 4
const FETCH_LIMIT = SHOWN_LIMIT + 1

/** The latest posts of a category without the open one, as the aside of the post shows them. */
export const getCategoryNeighbors = async (postId: number, categoryId: number) => {
    const { data, pagination } = await getPostList({ categoryId, limit: FETCH_LIMIT })

    return { posts: data.filter((item) => item.postId !== postId).slice(0, SHOWN_LIMIT), total: pagination.total }
}
