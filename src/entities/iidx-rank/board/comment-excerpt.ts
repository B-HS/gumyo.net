import { BOARD_COMMENT_EXCERPT_MAX_LENGTH } from '@entities/iidx-rank/board/board.dto'
import { truncateText } from '@shared/lib/truncate-text'

export const getCommentExcerpt = (content: string) => truncateText(content, BOARD_COMMENT_EXCERPT_MAX_LENGTH)
