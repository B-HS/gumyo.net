import type { ImageListItem } from '@widgets/gumyo/image-list/image-list.type'
import { formatCount } from '@shared/ui/format-count'

const MIME_TYPE_PREFIX = 'image/'

export const getResolutionText = ({ width, height }: Pick<ImageListItem, 'width' | 'height'>) =>
    width === null || height === null ? '알 수 없음' : `${width}×${height}`

export const getFormatText = (mimeType: string) => mimeType.replace(MIME_TYPE_PREFIX, '').toUpperCase()

/** Tells how many posts and messages show an image, such as `글 2개, 기록 1개`. */
export const getUsageText = ({ posts, messageCount }: Pick<ImageListItem, 'posts' | 'messageCount'>) =>
    [...(posts.length > 0 ? [`글 ${formatCount(posts.length)}개`] : []), ...(messageCount > 0 ? [`기록 ${formatCount(messageCount)}개`] : [])].join(
        ', ',
    ) || '안 씀'
