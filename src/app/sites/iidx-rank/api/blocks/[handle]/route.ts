import { requireWriter } from '@entities/iidx-rank/auth/require-writer'
import { blockUser, unblockUser, type BlockFailureReason } from '@entities/iidx-rank/block/block.server'
import { HandleSchema } from '@entities/iidx-rank/profile/user-summary.dto'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { errorResponse, successResponse } from '@shared/server/route-handler'

type BlockRouteContext = { params: Promise<{ handle: string }> }

const BLOCK_FAILURES = {
    USER_NOT_FOUND: { code: 'USER_NOT_FOUND', message: '사용자를 찾을 수 없습니다.', status: HTTP_STATUS.NOT_FOUND },
    SELF_TARGET: { code: 'VALIDATION_ERROR', message: '자기 자신은 차단할 수 없습니다.', status: HTTP_STATUS.BAD_REQUEST },
} as const satisfies Record<BlockFailureReason, { code: string; message: string; status: number }>

const createBlockRoute =
    (change: typeof blockUser) =>
    async (request: Request, { params }: BlockRouteContext) => {
        try {
            const { session, response } = await requireWriter(request)
            if (response) return response

            const handle = HandleSchema.safeParse((await params).handle)
            if (!handle.success) return errorResponse('VALIDATION_ERROR', '핸들 형식이 올바르지 않습니다.')

            const result = await change(session.user.id, handle.data)
            if (result.ok) return successResponse(result.list)

            const { code, message, status } = BLOCK_FAILURES[result.reason]
            return errorResponse(code, message, status)
        } catch (error) {
            return failWithLog(error, {
                code: 'INTERNAL_ERROR',
                message: '차단 설정을 변경하지 못했습니다.',
                status: HTTP_STATUS.INTERNAL_SERVER_ERROR,
            })
        }
    }

export const PUT = createBlockRoute(blockUser)

export const DELETE = createBlockRoute(unblockUser)
