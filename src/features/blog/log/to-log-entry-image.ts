import type { MessageImage } from '@entities/blog-message/blog-message.schema'
import type { AttachmentImage } from '@features/attachment-images/attachment-images'
import { LOG_THUMBNAIL_IMAGE_SIZES } from '@shared/blog/lib/image/image-sizes.constant'
import { getImageSource } from '@shared/lib/image/get-image-source'

const LIGHTBOX_IMAGE_WIDTH = 1920

const toLightboxHeight = ({ width, height }: MessageImage) =>
    width && height ? Math.round((LIGHTBOX_IMAGE_WIDTH * height) / width) : LIGHTBOX_IMAGE_WIDTH

export const toLogEntryImage = (image: MessageImage, index: number): AttachmentImage => ({
    id: image.id,
    url: getImageSource(image.url, { width: LIGHTBOX_IMAGE_WIDTH, height: toLightboxHeight(image) }).src,
    name: `첨부 이미지 ${index + 1}`,
    thumbnail: getImageSource(image.url, { sizes: LOG_THUMBNAIL_IMAGE_SIZES }),
})
