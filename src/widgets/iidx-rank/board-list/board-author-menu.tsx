'use client'

import type { FC } from 'react'
import { useAuthorBlock } from '@entities/iidx-rank/block/use-author-block'
import type { Author } from '@entities/iidx-rank/board/board.dto'
import { UserNameMenu } from '@features/iidx-rank/user-name-menu/user-name-menu'

type BoardAuthorMenuProps = {
    author: Author
    viewerId: string | null
}

export const BoardAuthorMenu: FC<BoardAuthorMenuProps> = ({ author, viewerId }) => {
    const { canBlock, isBlocking, block } = useAuthorBlock(viewerId)

    return <UserNameMenu user={author} canBlock={canBlock(author)} isBlocking={isBlocking} onBlock={() => block(author.handle)} />
}
