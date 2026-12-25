import { requireWriter } from '@entities/iidx-rank/auth/require-writer'
import { setProfileFollow } from '@entities/iidx-rank/profile/profile.server'
import { errorResponse, successResponse } from '@shared/server/route-handler'
import { failProfileRequest, profileNotFoundResponse, readHandle, type ProfileRouteContext } from '@app/sites/iidx-rank/api/profiles/profile-http'

const createFollowRoute = (shouldFollow: boolean) => async (request: Request, context: ProfileRouteContext) => {
    try {
        const writer = await requireWriter(request)
        if (writer.response) return writer.response

        const handle = await readHandle(context)
        if (handle === null) return profileNotFoundResponse()

        const result = await setProfileFollow(writer.session.user.id, handle, shouldFollow)
        if (result.status === 'NOT_FOUND') return profileNotFoundResponse()
        if (result.status === 'SELF') return errorResponse('CANNOT_FOLLOW_SELF', '자기 자신은 팔로우할 수 없습니다.')

        return successResponse(result.profile)
    } catch (error) {
        return failProfileRequest(error, '팔로우 상태를 변경하지 못했습니다.')
    }
}

export const PUT = createFollowRoute(true)

export const DELETE = createFollowRoute(false)
