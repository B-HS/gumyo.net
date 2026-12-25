import { z } from 'zod'
import { parsePostId } from '@entities/post/parse-post-id'
import { getPostDetail } from '@entities/post/post'
import { drawOgArticleImage } from '@features/blog/og/draw-og-article-image'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { OG_IMAGE_VARIANTS } from '@shared/lib/og/og-image-size.constant'

const CACHE_CONTROL = 'public, s-maxage=60'

export const revalidate = 3600
export const generateStaticParams = () => []

const variantSchema = z.enum(OG_IMAGE_VARIANTS)

const createNotFoundResponse = () => new Response(null, { status: HTTP_STATUS.NOT_FOUND })

export const GET = async (_request: Request, { params }: RouteContext<'/sites/blog/og/article/[id]/[variant]'>) => {
    const { id, variant: variantParam } = await params
    const postId = parsePostId(id)
    const { data: variant } = variantSchema.safeParse(variantParam)
    if (!postId || !variant) return createNotFoundResponse()

    const detail = await getPostDetail(postId)
    if (!detail || detail.post.status !== 'published' || detail.post.isHide) return createNotFoundResponse()

    return drawOgArticleImage(detail.post, { variant, cacheControl: CACHE_CONTROL })
}
