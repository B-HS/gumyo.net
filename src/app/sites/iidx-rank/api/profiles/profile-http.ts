import { HandleSchema } from '@entities/iidx-rank/profile/user-summary.dto'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { errorResponse } from '@shared/server/route-handler'

const PROFILE_FAILURE = { code: 'PROFILE_UNAVAILABLE', status: HTTP_STATUS.SERVICE_UNAVAILABLE }

export const PROFILE_READ_FAILURE_MESSAGE = '프로필을 불러오지 못했습니다.'

export type ProfileRouteContext = { params: Promise<{ handle: string }> }

export const readHandle = async ({ params }: ProfileRouteContext) => HandleSchema.safeParse((await params).handle).data ?? null

export const profileNotFoundResponse = () => errorResponse('PROFILE_NOT_FOUND', '프로필을 찾을 수 없습니다.', HTTP_STATUS.NOT_FOUND)

export const profileUnavailableResponse = (message: string) => errorResponse(PROFILE_FAILURE.code, message, PROFILE_FAILURE.status)

export const failProfileRequest = (error: unknown, message: string) => failWithLog(error, { ...PROFILE_FAILURE, message })
