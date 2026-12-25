import { getBoardViewer, getMyBoardActivity } from '@entities/iidx-rank/board/board.server'
import { createAuthRequiredResponse } from '@entities/iidx-rank/auth/with-session.server'
import { successResponse } from '@shared/server/route-handler'
import { failBoardRequest } from '@app/sites/iidx-rank/api/board/board-http'

export const GET = async () => {
    try {
        const viewer = await getBoardViewer()

        if (!viewer) return createAuthRequiredResponse()

        return successResponse(await getMyBoardActivity(viewer))
    } catch (error) {
        return failBoardRequest(error, '내 게시판 활동을 불러오지 못했습니다.')
    }
}
