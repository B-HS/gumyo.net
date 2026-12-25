import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { getProfile } from '@entities/iidx-rank/profile/profile.server'
import { successResponse } from '@shared/server/route-handler'
import {
    PROFILE_READ_FAILURE_MESSAGE,
    failProfileRequest,
    profileNotFoundResponse,
    readHandle,
    type ProfileRouteContext,
} from '@app/sites/iidx-rank/api/profiles/profile-http'

export const GET = async (_request: Request, context: ProfileRouteContext) => {
    try {
        const handle = await readHandle(context)
        if (handle === null) return profileNotFoundResponse()

        const session = await getSession()
        const profile = await getProfile(handle, session?.user.id ?? null)
        return profile === null ? profileNotFoundResponse() : successResponse(profile)
    } catch (error) {
        return failProfileRequest(error, PROFILE_READ_FAILURE_MESSAGE)
    }
}
