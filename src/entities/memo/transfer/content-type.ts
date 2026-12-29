import { getExtension } from '@entities/memo/transfer/archive-path'

const TYPE_OF = new Map([
    ['png', 'image/png'],
    ['jpg', 'image/jpeg'],
    ['jpeg', 'image/jpeg'],
    ['gif', 'image/gif'],
    ['webp', 'image/webp'],
    ['avif', 'image/avif'],
    ['svg', 'image/svg+xml'],
    ['bmp', 'image/bmp'],
    ['heic', 'image/heic'],
    ['heif', 'image/heif'],
    ['mp4', 'video/mp4'],
    ['m4v', 'video/mp4'],
    ['mov', 'video/quicktime'],
    ['webm', 'video/webm'],
    ['mp3', 'audio/mpeg'],
    ['m4a', 'audio/mp4'],
    ['wav', 'audio/wav'],
    ['ogg', 'audio/ogg'],
    ['flac', 'audio/flac'],
    ['aac', 'audio/aac'],
    ['pdf', 'application/pdf'],
    ['zip', 'application/zip'],
    ['json', 'application/json'],
    ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    ['pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
])
const ANY_TYPE = 'application/octet-stream'

/** Archives do not say what their files are, but the names do. */
export const getContentType = (path: string) => TYPE_OF.get(getExtension(path)) ?? ANY_TYPE

export const isPictureType = (type: string) => type.startsWith('image/')
