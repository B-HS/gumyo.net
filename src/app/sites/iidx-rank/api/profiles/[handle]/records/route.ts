import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { getProfileRecords } from '@entities/iidx-rank/profile/profile.server'
import { successResponse } from '@shared/server/route-handler'
import { failProfileRequest, profileNotFoundResponse, readHandle, type ProfileRouteContext } from '@app/sites/iidx-rank/api/profiles/profile-http'

export const GET = async (_request: Request, context: ProfileRouteContext) => {
    try {
        const handle = await readHandle(context)
        if (handle === null) return profileNotFoundResponse()

        const session = await getSession()
        const records = await getProfileRecords(handle, session?.user.id ?? null)
        return records === null ? profileNotFoundResponse() : successResponse(records)
    } catch (error) {
        return failProfileRequest(error, '플레이 기록을 불러오지 못했습니다.')
    }
}
