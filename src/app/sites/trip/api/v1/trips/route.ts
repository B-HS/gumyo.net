import { developerApiResponse, parseJson, parsePage, requireIdempotencyKey, withDeveloperApi } from '@entities/trip/developer-api/handler'
import { requestFingerprint, runIdempotentMutation } from '@entities/trip/developer-api/idempotency'
import { assertDeveloperApiScope } from '@entities/trip/developer-api/token'
import { createTripFromTemplateInTransaction } from '@entities/trip/trip/trip-template.repository'
import { countOwnedTripsForUser, createTripInTransaction, findTripSummariesForUser } from '@entities/trip/trip/trip.repository'
import { tripCreateSchema } from '@entities/trip/trip/trip.validate'
import { ApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { clampPage, getPageOffset } from '@shared/lib/pagination'
import { tripTemplateSchema } from '@shared/trip/lib/trip-template'

const API_TRIP_LOCALE = 'en'
const MIN_PAGE_COUNT = 1
const TEMPLATE_ONLY_FIELDS = ['sidebarNote', 'flights', 'lodgings', 'sidebarLinks', 'scheduleKinds', 'days', 'bookings', 'infoSections']

const parseTripInput = (body: unknown) => {
    if (typeof body !== 'object' || body === null) throw new ApiError('VALIDATION_ERROR', 'error.invalidInput')
    if (!TEMPLATE_ONLY_FIELDS.some((field) => Object.hasOwn(body, field))) return { basics: tripCreateSchema.parse(body) }
    if (!('destinations' in body) || !Array.isArray(body.destinations) || body.destinations.length === 0) {
        throw new ApiError('VALIDATION_ERROR', 'error.invalidInput')
    }
    return { template: tripTemplateSchema.parse(body) }
}

export const GET = (request: Request) =>
    withDeveloperApi(request, async ({ auth }) => {
        assertDeveloperApiScope(auth, 'trips:read')
        const { page: requestedPage, pageSize } = parsePage(request)
        const total = await countOwnedTripsForUser(auth.userId)
        const pageCount = Math.max(Math.ceil(total / pageSize), MIN_PAGE_COUNT)
        const page = clampPage(requestedPage, pageCount)
        const items = await findTripSummariesForUser(auth.userId, true, { page, pageSize })
        return { items, page, pageSize, total, pageCount, offset: getPageOffset(page, pageSize) }
    })

export const POST = (request: Request) =>
    withDeveloperApi(request, async ({ auth }) => {
        assertDeveloperApiScope(auth, 'trips:write')
        const key = requireIdempotencyKey(request)
        const body = await parseJson(request)
        const { response, status, headers } = await runIdempotentMutation(auth.tokenId, key, requestFingerprint(request, body), async (tx) => {
            const { template, basics: input } = parseTripInput(body)
            if (template) return { response: await createTripFromTemplateInTransaction(tx, auth.userId, template), status: HTTP_STATUS.CREATED }

            const { destinations, ...basics } = input
            return {
                response: await createTripInTransaction(tx, auth.userId, basics, destinations, API_TRIP_LOCALE),
                status: HTTP_STATUS.CREATED,
            }
        })
        return developerApiResponse(response, { status, headers })
    })
