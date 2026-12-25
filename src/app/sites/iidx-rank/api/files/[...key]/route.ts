import { FileKeySchema, ImageExtensionSchema } from '@entities/iidx-rank/file/file.dto'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { FILE_CACHE_CONTROL, getIidxStorage } from '@shared/iidx-rank/server/storage'
import { IMAGE_MIME_BY_EXTENSION } from '@shared/lib/image-file'
import { errorResponse } from '@shared/server/route-handler'

type FileRouteContext = { params: Promise<{ key: string[] }> }

const STORAGE_FAILURE = {
    code: 'FILE_STORAGE_UNAVAILABLE',
    message: '파일 저장소를 사용할 수 없습니다.',
    status: HTTP_STATUS.SERVICE_UNAVAILABLE,
}

const createNotFoundResponse = () => errorResponse('FILE_NOT_FOUND', '파일을 찾을 수 없습니다.', HTTP_STATUS.NOT_FOUND)

const readContentType = (key: string) => IMAGE_MIME_BY_EXTENSION[ImageExtensionSchema.parse(key.slice(key.lastIndexOf('.') + 1))]

export const GET = async (_request: Request, { params }: FileRouteContext) => {
    const key = FileKeySchema.safeParse((await params).key.join('/'))
    if (!key.success) return createNotFoundResponse()

    try {
        const storage = getIidxStorage()
        if (storage === null) return errorResponse(STORAGE_FAILURE.code, STORAGE_FAILURE.message, STORAGE_FAILURE.status)

        const stored = await storage.get(key.data)
        if (!stored.ok || stored.body === null) {
            await stored.arrayBuffer()
            if (stored.status === HTTP_STATUS.NOT_FOUND) return createNotFoundResponse()
            throw new Error(`The file storage answered ${stored.status}`)
        }

        const contentLength = stored.headers.get('content-length')
        return new Response(stored.body, {
            headers: {
                'Content-Type': readContentType(key.data),
                'Cache-Control': FILE_CACHE_CONTROL,
                'X-Content-Type-Options': 'nosniff',
                ...(contentLength === null ? {} : { 'Content-Length': contentLength }),
            },
        })
    } catch (error) {
        return failWithLog(error, STORAGE_FAILURE)
    }
}
