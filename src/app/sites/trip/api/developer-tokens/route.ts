import { z } from 'zod'
import { withRouteErrorHandling } from '@entities/trip/auth/route-handler.server'
import { withSession } from '@entities/trip/auth/with-session.server'
import { parseJson } from '@entities/trip/developer-api/handler'
import { issueDeveloperApiToken, listDeveloperApiTokens } from '@entities/trip/developer-api/token'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { successResponse } from '@shared/server/route-handler'
import { API_TOKEN_LABEL_MAX_LENGTH } from '@shared/trip/constants/developer-api'

const createTokenSchema = z.object({
    label: z.string().trim().min(1).max(API_TOKEN_LABEL_MAX_LENGTH),
    scopes: z.array(z.string()).min(1),
    expiresAt: z.iso.datetime().nullable().optional(),
})

export const GET = withRouteErrorHandling(
    withSession(async (_request, _context, { user }) => successResponse({ items: await listDeveloperApiTokens(user.id) })),
)

export const POST = withRouteErrorHandling(
    withSession(async (request, _context, { user }) => {
        const { label, scopes, expiresAt } = createTokenSchema.parse(await parseJson(request))
        const issued = await issueDeveloperApiToken(user.id, { label, scopes, expiresAt: expiresAt ? new Date(expiresAt) : null })
        return successResponse(issued, HTTP_STATUS.CREATED)
    }),
)
