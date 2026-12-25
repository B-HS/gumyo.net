import { z } from 'zod'
import { getPostDetail } from '@entities/post/post'
import { OgArticleCard } from '@features/blog/og/og-article-card'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { createOgImageResponse } from '@shared/lib/og/create-og-image-response'
import { OG_IMAGE_SIZE, OG_IMAGE_VARIANTS } from '@shared/lib/og/og-image-size.constant'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'

const CACHE_CONTROL = 'public, s-maxage=60'

export const revalidate = 3600
export const generateStaticParams = () => []

const variantSchema = z.enum(OG_IMAGE_VARIANTS)

const createNotFoundResponse = () => new Response(null, { status: HTTP_STATUS.NOT_FOUND })

export const GET = async (_request: Request, { params }: RouteContext<'/sites/blog/og/article/[id]/[variant]'>) => {
    const { id, variant: variantParam } = await params
    const postId = parsePositiveInt(id)
    const { data: variant } = variantSchema.safeParse(variantParam)
    if (!postId || !variant) return createNotFoundResponse()

    const detail = await getPostDetail(postId)
    if (!detail || detail.post.status !== 'published' || detail.post.isHide) return createNotFoundResponse()

    return createOgImageResponse(<OgArticleCard post={detail.post} variant={variant} />, {
        size: OG_IMAGE_SIZE[variant],
        cacheControl: CACHE_CONTROL,
    })
}
