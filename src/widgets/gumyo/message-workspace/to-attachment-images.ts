import type { MessageImage } from '@entities/blog-message/blog-message.schema'
import type { AttachmentImage } from '@features/attachment-images/attachment-images'
import { getImageSource } from '@shared/lib/image/get-image-source'

const THUMBNAIL_SIZES = '(min-width: 1920px) 128px, (min-width: 640px) 96px, 25vw'

/** Names the images by their order and picks their thumbnails. Call it on the server, because the browser cannot read which hosts are optimized. */
export const toAttachmentImages = (images: readonly MessageImage[]): AttachmentImage[] =>
    images.map(({ id, url }, index) => ({ id, url, name: `그림 ${index + 1}`, thumbnail: getImageSource(url, { sizes: THUMBNAIL_SIZES }) }))
