import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { getBadgeImagePath, type ImageFormat } from '@entities/badge/badge-image/badge-image-path'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { ApiError, toNetworkError } from '@shared/api/api-error'
import { sendBrowserRequest } from '@shared/api/client-fetch'
import { parseApiResponse } from '@shared/api/parse-api-response'
import { downloadBlob } from '@shared/lib/download-blob'

const STAND_IN_STALE_TIME_MS = 5 * 60_000
const COMPLETE_CACHE_DIRECTIVE = 'immutable'
const DOWNLOAD_FILE_NAME = 'badge.png'

const invalidImageSchema = z.object({ details: z.array(z.object({ message: z.string() })).min(1) })

const readInvalidReason = async (response: Response) => {
    try {
        const { data } = invalidImageSchema.safeParse(await response.json())
        return data ? [...new Set(data.details.map(({ message }) => message))].join('. ') : null
    } catch {
        return null
    }
}

const throwImageError = async (response: Response): Promise<never> => {
    const reason = await readInvalidReason(response.clone())
    if (reason !== null) throw new ApiError('VALIDATION_ERROR', reason, { status: response.status })
    return parseApiResponse(response, z.never())
}

const fetchImage = async (path: string, signal?: AbortSignal) => {
    const response = await sendBrowserRequest(path, { signal })
    if (!response.ok) return throwImageError(response)

    try {
        const blob = await response.blob()
        return { blob, isComplete: response.headers.get('Cache-Control')?.includes(COMPLETE_CACHE_DIRECTIVE) ?? false }
    } catch (error) {
        throw toNetworkError(error)
    }
}

/**
 * Loads the picture into the browser cache, so an `<img>` with the returned `path` shows at once. While a new path loads, the data still holds the previous one.
 * A refused picture rejects with `VALIDATION_ERROR`, whose message is the reason sent by our route, and too many requests with `RATE_LIMITED`.
 */
export const badgeImageOptions = (path: string) =>
    queryOptions({
        queryKey: ['badge', 'image', path],
        queryFn: async ({ signal }) => {
            const { isComplete } = await fetchImage(path, signal)
            return { path, isComplete }
        },
        staleTime: ({ state }) => (state.data?.isComplete === false ? STAND_IN_STALE_TIME_MS : Infinity),
        placeholderData: keepPreviousData,
        retry: false,
    })

/** Saves the PNG in the chosen scale, or in 1x while SVG is chosen. Rejects without saving when the picture cannot be made. */
export const downloadBadgeImage = async (badge: Badge, format: ImageFormat) => {
    const { blob } = await fetchImage(getBadgeImagePath(badge, format === 'svg' ? 'png-1' : format))
    downloadBlob(blob, DOWNLOAD_FILE_NAME)
}
