export const ARTICLE_LIST_PATH = '/article'

export const WRITE_PATH = '/write'

export const createArticlePath = (postId: number) => `${ARTICLE_LIST_PATH}/${postId}`

export const createCategoryListPath = (categoryId: number) => `${ARTICLE_LIST_PATH}?categoryId=${categoryId}`

export const createEditPath = (postId: number) => `/edit/${postId}`

export const createPreviewPath = (postId: number) => `/preview/${postId}`
