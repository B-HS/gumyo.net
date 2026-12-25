import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getPostDetail } from '@entities/post/post'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'

export const revalidate = 300
export const dynamic = 'error'
export const generateStaticParams = () => []

const ArticleDetailLayout: FC<LayoutProps<'/sites/blog/article/[id]'>> = async ({ children, params }) => {
    const postId = parsePositiveInt((await params).id)
    if (postId === null || !(await getPostDetail(postId))) notFound()

    return children
}

export default ArticleDetailLayout
