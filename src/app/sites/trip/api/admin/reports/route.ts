import { withRouteErrorHandling } from '@entities/trip/auth/route-handler.server'
import { withSession } from '@entities/trip/auth/with-session.server'
import { pageSchema } from '@entities/trip/community/community.validate'
import { findOpenReportPage } from '@entities/trip/report/report.repository'
import { ApiError } from '@shared/api/api-error'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { successResponse } from '@shared/server/route-handler'
import { PAGE_PARAM } from '@shared/trip/constants/community'

export const GET = withRouteErrorHandling(
    withSession(async (request, _context, { user }) => {
        if (!isAdminRole(user.role)) throw new ApiError('FORBIDDEN')

        const page = pageSchema.parse(new URL(request.url).searchParams.get(PAGE_PARAM))
        return successResponse(await findOpenReportPage(page))
    }),
)
