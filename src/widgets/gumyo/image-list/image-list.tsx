import 'server-only'
import type { FC } from 'react'
import { getAdminBlogImageList } from '@entities/blog-image/blog-image-admin'
import type { AdminBlogImage } from '@entities/blog-image/blog-image-admin.schema'
import { getImageSource } from '@shared/lib/image/get-image-source'
import { getSiteOrigin } from '@shared/server/site-origin'
import { ImageBrowser } from '@widgets/gumyo/image-list/image-browser.client'
import type { ImageListQuery } from '@widgets/gumyo/image-list/image-list-query'
import type { ImageListItem } from '@widgets/gumyo/image-list/image-list.type'

type ImageListProps = {
    query: ImageListQuery
    /** Whether the viewer has `image:delete`. */
    canDelete: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const THUMBNAIL_SIZES = { grid: '(min-width: 640px) 200px, 50vw', table: '28px' } as const
const FULL_IMAGE_WIDTH = 1920

const getFullHeight = ({ width, height }: AdminBlogImage) => (width && height ? Math.round((FULL_IMAGE_WIDTH * height) / width) : FULL_IMAGE_WIDTH)

const toListItem = ({ usedBy, ...image }: AdminBlogImage, sizes: string, blogOrigin: string): ImageListItem => ({
    ...image,
    name: image.r2Key.split('/').at(-1) || image.r2Key,
    thumbnail: getImageSource(image.url, { sizes }),
    fullUrl: getImageSource(image.url, { width: FULL_IMAGE_WIDTH, height: getFullHeight({ ...image, usedBy }) }).src,
    posts: usedBy.posts.map((post) => ({ ...post, href: `${blogOrigin}/${post.isDraft ? 'edit' : 'article'}/${post.postId}` })),
    messageCount: usedBy.messageCount,
})

export const ImageList: FC<ImageListProps> = async ({ query, canDelete, canOpenUsers }) => {
    const { page, q, usage, view } = query
    const { data, pagination } = await getAdminBlogImageList({ page, q, usage })

    const blogOrigin = getSiteOrigin('blog')
    const images = data.map((image) => toListItem(image, THUMBNAIL_SIZES[view ?? 'grid'], blogOrigin))

    return <ImageBrowser query={query} images={images} pagination={pagination} canDelete={canDelete} canOpenUsers={canOpenUsers} />
}
