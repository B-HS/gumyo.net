import type { useTranslations } from 'next-intl'
import type { Board } from '@entities/trip/community/community.type'
import { DEFAULT_BOARDS } from '@shared/trip/constants/community'

type BoardsTranslator = ReturnType<typeof useTranslations<'community.boards'>>

/**
 * Name and description of a board in the language of `t`. A board without translations keeps the text of the database.
 */
export const getBoardLabel = (t: BoardsTranslator, board: Pick<Board, 'key' | 'name'> & Partial<Pick<Board, 'description'>>) => {
    const translatedBoard = DEFAULT_BOARDS.find(({ key }) => key === board.key)
    if (translatedBoard === undefined) return { name: board.name, description: board.description ?? undefined }

    return { name: t(`${translatedBoard.key}.name`), description: t(`${translatedBoard.key}.description`) }
}
