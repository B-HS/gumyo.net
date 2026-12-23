import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type { FC } from 'react'
import { DEFAULT_BOARDS } from '@/shared/constant/community'
import { BOARDS_PATH } from '@/shared/constant/route'
import { cn } from '@/shared/lib/utils'
import { CellButton } from '@/shared/ui/cell-button'

export type BoardCellsProps = {
    className?: string
}

export const BoardCells: FC<BoardCellsProps> = ({ className }) => {
    const t = useTranslations('community.boardCells')
    const tBoards = useTranslations('community.boards')

    return (
        <nav className={cn('flex items-stretch gap-px bg-seam', className)} aria-label={t('aria')}>
            {DEFAULT_BOARDS.map((board) => (
                <CellButton key={board.id} asChild>
                    <Link href={`${BOARDS_PATH}/${board.key}`}>{tBoards(`${board.key}.name`)}</Link>
                </CellButton>
            ))}
        </nav>
    )
}
