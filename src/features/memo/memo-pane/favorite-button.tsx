'use client'

import { Star } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { BarIconButton } from '@shared/ui/bar-icon-button'

/** Marks the open page as one of the favorites, or takes the mark away. */
export const FavoriteButton: FC<{ page: MemoPage }> = ({ page }) => {
    const t = useTranslations('memo')
    const { toggleFavorite } = useMemoCommands()

    const isFavorite = page.favoritePosition !== null

    return (
        <BarIconButton
            isWide
            label={t(isFavorite ? 'favoriteRemove' : 'favoriteAdd')}
            onClick={() => toggleFavorite(page)}
            className={cn(isFavorite && 'text-foreground')}>
            <Star aria-hidden='true' className={cn(isFavorite && 'fill-current')} />
        </BarIconButton>
    )
}
