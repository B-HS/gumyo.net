import { BoardIdSchema, CommentCreateInputSchema } from '@entities/iidx-rank/board/board.dto'
import { addBoardComment, getBoardCommentList, getBoardViewer } from '@entities/iidx-rank/board/board.server'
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

type CommentsRouteContext = { params: Promise<{ postId: string }> }

export const GET = async (request: Request, { params }: CommentsRouteContext) => {
    try {
        const postId = BoardIdSchema.safeParse((await params).postId)
        const page = readPage(request)

        if (!postId.success || page === null) return validationErrorResponse()

        const comments = await getBoardCommentList(await getBoardViewer(), postId.data, page)

        return comments ? successResponse(comments) : postNotFoundResponse()
    } catch (error) {
        return failBoardRequest(error, '댓글을 불러오지 못했습니다.')
    }
}

export const POST = async (request: Request, { params }: CommentsRouteContext) => {
    try {
        const writer = await requireBoardWriter(request)

        if (writer.response) return writer.response

        const postId = BoardIdSchema.safeParse((await params).postId)

        if (!postId.success) return validationErrorResponse()

        const parsed = await parseBoardInput(request, CommentCreateInputSchema)

        if (parsed.response) return parsed.response

        const result = await addBoardComment(writer.viewer, postId.data, parsed.input)

        return result.ok ? successResponse(result.comment) : boardFailureResponse(result.reason, postNotFoundResponse)
    } catch (error) {
        return failBoardRequest(error, '댓글을 작성하지 못했습니다.')
    }
}
