import { BOARD_POST_MAX_REQUEST_BYTES, PostCreateInputSchema } from '@entities/iidx-rank/board/board.dto'
import { getBoardPostList, getBoardViewer, publishBoardPost } from '@entities/iidx-rank/board/board.server'
import { successResponse } from '@shared/server/route-handler'
import {
    boardFailureResponse,
    failBoardRequest,
    parseBoardInput,
    postNotFoundResponse,
    readPage,
    requireBoardWriter,
    validationErrorResponse,
} from '@app/sites/iidx-rank/api/board/board-http'

export const GET = async (request: Request) => {
    try {
        const page = readPage(request)

        if (page === null) return validationErrorResponse()

        return successResponse(await getBoardPostList(await getBoardViewer(), page))
    } catch (error) {
        return failBoardRequest(error, '게시글 목록을 불러오지 못했습니다.')
    }
}

export const POST = async (request: Request) => {
    try {
        const writer = await requireBoardWriter(request)

        if (writer.response) return writer.response

        const parsed = await parseBoardInput(request, PostCreateInputSchema, BOARD_POST_MAX_REQUEST_BYTES)

        if (parsed.response) return parsed.response

        const result = await publishBoardPost(writer.viewer, parsed.input)

        return result.ok ? successResponse(result.post) : boardFailureResponse(result.reason, postNotFoundResponse)
    } catch (error) {
        return failBoardRequest(error, '게시글을 작성하지 못했습니다.')
    }
}
