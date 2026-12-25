import { revalidateTag } from 'next/cache'
import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { requireWriter } from '@entities/iidx-rank/auth/require-writer'
import { createAuthRequiredResponse } from '@entities/iidx-rank/auth/with-session.server'
import { DisplayPreferencesInputSchema } from '@entities/iidx-rank/preferences/preferences.dto'
import { getDisplayPreferences, saveDisplayPreferences } from '@entities/iidx-rank/preferences/preferences.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { userPreferencesTag } from '@shared/iidx-rank/server/cache-tags'
import { parseJsonInput } from '@shared/iidx-rank/server/parse-json-input'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { successResponse } from '@shared/server/route-handler'

const PREFERENCES_FAILURE = { code: 'PREFERENCES_UNAVAILABLE', status: HTTP_STATUS.SERVICE_UNAVAILABLE }

export const GET = async () => {
    try {
        const session = await getSession()
        return session === null ? createAuthRequiredResponse() : successResponse(await getDisplayPreferences(session.user.id))
    } catch (error) {
        return failWithLog(error, { ...PREFERENCES_FAILURE, message: '표시 설정을 불러오지 못했습니다.' })
    }
}

export const PATCH = async (request: Request) => {
    try {
        const writer = await requireWriter(request)
        if (writer.response) return writer.response

        const parsed = await parseJsonInput(request, DisplayPreferencesInputSchema)
        if (parsed.response) return parsed.response

        const { id } = writer.session.user
        const preferences = await saveDisplayPreferences(id, parsed.input)
        revalidateTag(userPreferencesTag(id), { expire: 0 })
        return successResponse(preferences)
    } catch (error) {
        return failWithLog(error, { ...PREFERENCES_FAILURE, message: '표시 설정을 저장하지 못했습니다.' })
    }
}
