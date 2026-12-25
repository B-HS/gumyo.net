import type { AdminBlogImage } from '@entities/blog-image/blog-image-admin.schema'
import type { getImageSource } from '@shared/lib/image/get-image-source'

export type ImagePostLink = AdminBlogImage['usedBy']['posts'][number] & { href: string }

/** An image with the addresses that only the server can build. */
export type ImageListItem = Omit<AdminBlogImage, 'usedBy'> & {
    name: string
    thumbnail: ReturnType<typeof getImageSource>
    fullUrl: string
    posts: readonly ImagePostLink[]
    messageCount: number
}

export type ImageItemHandlers = {
    onOpen: (image: ImageListItem) => void
    onQuickView: (image: ImageListItem) => void
    /** Missing when the viewer may not delete images. */
    onDelete?: (image: ImageListItem) => void
}
