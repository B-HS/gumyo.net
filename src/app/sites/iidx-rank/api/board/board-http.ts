import { z } from 'zod'
import { requireWriter } from '@entities/iidx-rank/auth/require-writer'
import type { BoardFailureReason } from '@entities/iidx-rank/board/board.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { parseJsonInput } from '@shared/iidx-rank/server/parse-json-input'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'
import { parsePageParam } from '@shared/lib/pagination'
import { errorResponse } from '@shared/server/route-handler'

const BOARD_FAILURE_RESPONSES: Record<Exclude<BoardFailureReason, 'NOT_FOUND'>, { code: string; message: string; status: number }> = {
    FORBIDDEN: { code: 'FORBIDDEN', message: '이 작업을 수행할 권한이 없습니다.', status: HTTP_STATUS.FORBIDDEN },
    RATE_LIMITED: { code: 'RATE_LIMITED', message: '작성이 너무 잦습니다. 잠시 후 다시 시도해 주세요.', status: HTTP_STATUS.TOO_MANY_REQUESTS },
    INVALID_CONTENT: { code: 'INVALID_CONTENT', message: '본문 형식이 올바르지 않습니다.', status: HTTP_STATUS.BAD_REQUEST },
}

export const postNotFoundResponse = () => errorResponse('POST_NOT_FOUND', '게시글을 찾을 수 없습니다.', HTTP_STATUS.NOT_FOUND)

export const commentNotFoundResponse = () => errorResponse('COMMENT_NOT_FOUND', '댓글을 찾을 수 없습니다.', HTTP_STATUS.NOT_FOUND)

export const validationErrorResponse = () => errorResponse('VALIDATION_ERROR', '입력값이 올바르지 않습니다.', HTTP_STATUS.BAD_REQUEST)

export const failBoardRequest = (error: unknown, message: string) =>
    failWithLog(error, { code: 'INTERNAL_ERROR', message, status: HTTP_STATUS.INTERNAL_SERVER_ERROR })

export const boardFailureResponse = (reason: BoardFailureReason, notFoundResponse: () => Response) => {
    if (reason === 'NOT_FOUND') return notFoundResponse()

    const { code, message, status } = BOARD_FAILURE_RESPONSES[reason]

    return errorResponse(code, message, status)
}

export const requireBoardWriter = async (request: Request) => {
    const { session, response } = await requireWriter(request)

    return session ? { viewer: { id: session.user.id, role: session.user.role } } : { response }
}

export const parseBoardInput = async <Output>(request: Request, schema: z.ZodType<Output>, maxBytes?: number) => {
    const parsed = await parseJsonInput(request, z.unknown(), maxBytes)

    if (parsed.response) return { response: parsed.response }

    const input = schema.safeParse(parsed.input)

    return input.success ? { input: input.data } : { response: validationErrorResponse() }
}

export const readPage = (request: Request) => parsePageParam(new URL(request.url).searchParams.get('page'))
