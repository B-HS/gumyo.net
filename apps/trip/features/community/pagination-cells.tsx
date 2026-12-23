import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type { FC } from 'react'
import { CellButton } from '@/shared/ui/cell-button'

const FIRST_PAGE = 1
const SINGLE_PAGE_COUNT = 1
const PAGE_STEP = 1

export type PaginationCellsProps = {
    page: number
    pageCount: number
    buildHref: (page: number) => string
}

export const PaginationCells: FC<PaginationCellsProps> = ({ page, pageCount, buildHref }) => {
    const t = useTranslations('community.pagination')
    if (pageCount <= SINGLE_PAGE_COUNT) return null

    return (
        <nav className='flex gap-px bg-seam' aria-label={t('aria')}>
            {page <= FIRST_PAGE ? (
                <CellButton disabled>{t('prev')}</CellButton>
            ) : (
                <CellButton asChild>
                    <Link href={buildHref(page - PAGE_STEP)}>{t('prev')}</Link>
                </CellButton>
            )}
            <p className='flex min-h-10 items-center bg-card px-4 font-mono text-xs text-muted-foreground tabular-nums'>
                {page} / {pageCount}
            </p>
            {page >= pageCount ? (
                <CellButton disabled>{t('next')}</CellButton>
            ) : (
                <CellButton asChild>
                    <Link href={buildHref(page + PAGE_STEP)}>{t('next')}</Link>
                </CellButton>
            )}
        </nav>
    )
}
