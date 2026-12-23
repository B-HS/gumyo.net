import { HeartIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type { FC } from 'react'
import { CellButton } from '@/shared/ui/cell-button'

export type LikeCellProps = {
    count: number
    isLiked: boolean
    isPending: boolean
    loginHref: string | null
    onToggle: () => void
}

export const LikeCell: FC<LikeCellProps> = ({ count, isLiked, isPending, loginHref, onToggle }) => {
    const t = useTranslations('community.counts')
    const label = (
        <>
            <HeartIcon aria-hidden />
            <span className='sr-only'>{t('like')}</span>
            <span className='font-mono tabular-nums'>{count}</span>
        </>
    )

    if (loginHref !== null)
        return (
            <CellButton asChild>
                <Link href={loginHref}>{label}</Link>
            </CellButton>
        )

    return (
        <CellButton type='button' aria-pressed={isLiked} disabled={isPending} onClick={onToggle}>
            {label}
        </CellButton>
    )
}
