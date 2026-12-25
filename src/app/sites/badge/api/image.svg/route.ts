import { respondWithBadgeImage } from '@entities/badge/badge-image/badge-image.server'

export const GET = (request: Request) => respondWithBadgeImage(request, `format=svg&${new URL(request.url).search.slice(1)}`)
