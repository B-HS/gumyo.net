import { revalidateTag } from 'next/cache'
import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { requireWriter } from '@entities/iidx-rank/auth/require-writer'
import { createAuthRequiredResponse } from '@entities/iidx-rank/auth/with-session.server'
import { HANDLE_TAKEN_ERROR_CODE, ProfileUpdateInputSchema } from '@entities/iidx-rank/profile/profile.dto'
import { getMyProfile, updateMyProfile } from '@entities/iidx-rank/profile/profile.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { RECENT_USERS_TAG } from '@shared/iidx-rank/server/cache-tags'
import { parseJsonInput } from '@shared/iidx-rank/server/parse-json-input'
import { errorResponse, successResponse } from '@shared/server/route-handler'
import { PROFILE_READ_FAILURE_MESSAGE, failProfileRequest, profileUnavailableResponse } from '@app/sites/iidx-rank/api/profiles/profile-http'

const SAVE_FAILURE_MESSAGE = '프로필을 저장하지 못했습니다.'

export const GET = async () => {
    try {
        const session = await getSession()
        if (session === null) return createAuthRequiredResponse()

        const profile = await getMyProfile(session.user.id)
        return profile === null ? profileUnavailableResponse(PROFILE_READ_FAILURE_MESSAGE) : successResponse(profile)
    } catch (error) {
        return failProfileRequest(error, PROFILE_READ_FAILURE_MESSAGE)
    }
}

export const PATCH = async (request: Request) => {
    try {
        const writer = await requireWriter(request)
        if (writer.response) return writer.response

        const parsed = await parseJsonInput(request, ProfileUpdateInputSchema)
        if (parsed.response) return parsed.response

        const result = await updateMyProfile(writer.session.user.id, parsed.input)
        if (result.status === 'HANDLE_TAKEN') return errorResponse(HANDLE_TAKEN_ERROR_CODE, '이미 사용 중인 핸들입니다.', HTTP_STATUS.CONFLICT)
        if (result.status === 'AVATAR_NOT_OWNED') return errorResponse('INVALID_AVATAR', '프로필 사진으로 사용할 수 없는 파일입니다.')
        if (result.status === 'PROFILE_MISSING') return profileUnavailableResponse(SAVE_FAILURE_MESSAGE)

        revalidateTag(RECENT_USERS_TAG, { expire: 0 })
        return successResponse(result.profile)
    } catch (error) {
        return failProfileRequest(error, SAVE_FAILURE_MESSAGE)
    }
}
