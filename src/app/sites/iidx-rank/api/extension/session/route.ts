import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { AUTH_UNAVAILABLE_FAILURE } from '@entities/iidx-rank/auth/auth-unavailable.constant'
import { ExtensionSessionSchema } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { getMyProfile } from '@entities/iidx-rank/profile/profile.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { errorResponse, successResponse } from '@shared/server/route-handler'

export const GET = async () => {
    try {
        const session = await getSession()
        if (session === null) return successResponse(ExtensionSessionSchema.parse({ user: null }))

        const profile = await getMyProfile(session.user.id)
        if (profile === null) return errorResponse('PROFILE_UNAVAILABLE', '프로필을 불러오지 못했습니다.', HTTP_STATUS.SERVICE_UNAVAILABLE)

        return successResponse(ExtensionSessionSchema.parse({ user: { id: profile.userId, name: profile.name, handle: profile.handle } }))
    } catch (error) {
        return failWithLog(error, AUTH_UNAVAILABLE_FAILURE)
    }
}
