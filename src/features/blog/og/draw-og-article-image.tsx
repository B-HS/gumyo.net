import type { PostDetail } from '@entities/post/post.schema'
import { OgArticleCard } from '@features/blog/og/og-article-card'
import { removeEmoji } from '@features/blog/og/remove-emoji'
import { createOgImageResponse } from '@shared/lib/og/create-og-image-response'
import { OG_IMAGE_SIZE, type OgImageVariant } from '@shared/lib/og/og-image-size.constant'

type OgArticleImageOptions = { variant: OgImageVariant; cacheControl: string }

const removePostEmoji = (post: PostDetail): PostDetail => ({
    ...post,
    title: removeEmoji(post.title),
    excerpt: removeEmoji(post.excerpt),
    categoryName: removeEmoji(post.categoryName ?? '').trim() || null,
    tags: post.tags.map((tag) => ({ ...tag, tag: removeEmoji(tag.tag) })).filter(({ tag }) => tag.trim() !== ''),
})

/** Draws the share image of a post. Emoji come from an external server, so when the drawing fails the image is drawn once more without them. */
export const drawOgArticleImage = async (post: PostDetail, { variant, cacheControl }: OgArticleImageOptions) => {
    const drawCard = (shownPost: PostDetail) =>
        createOgImageResponse(<OgArticleCard post={shownPost} variant={variant} />, { size: OG_IMAGE_SIZE[variant], cacheControl })

    const response = drawCard(post)
    try {
        return new Response(await response.arrayBuffer(), response)
    } catch (error) {
        console.error(error)
        return drawCard(removePostEmoji(post))
    }
}
