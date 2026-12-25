import { getServerMessage, isApiError } from '@shared/api/api-error'

const FALLBACK = { title: 'Could not load the picture', description: 'Try again in a moment.' } as const

/** Returns the words for a picture that `badgeImageOptions` or `downloadBadgeImage` could not get. */
export const describeImageError = (error: unknown): { title: string; description: string } => {
    if (!isApiError(error)) return FALLBACK
    if (error.code === 'RATE_LIMITED') return { title: 'Too many requests', description: 'Wait a minute and try again.' }
    if (error.code === 'VALIDATION_ERROR')
        return { title: 'This badge cannot be drawn', description: getServerMessage(error) ?? FALLBACK.description }

    return FALLBACK
}
