import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { findPublicTripPage } from '@/entities/trip/trip.repository.explore'
import { PaginationCells } from '@/features/community/pagination-cells'
import { PublicTripGrid } from '@/features/community/public-trip-grid'
import { EXPLORE_SORTS, PAGE_PARAM, SORT_PARAM, type ExploreSort } from '@/shared/constant/community'
import { CellButton } from '@/shared/ui/cell-button'
import { PageBar } from '@/shared/ui/page-bar'
import { SubBar } from '@/shared/ui/sub-bar'

export type ExploreListProps = {
    sort: ExploreSort
    page: number
}

export const ExploreList = async ({ sort, page }: ExploreListProps) => {
    const t = await getTranslations('community.explore')
    const tEmpty = await getTranslations('community.empty')
    const trips = await findPublicTripPage({ sort, page })

    return (
        <div className='flex flex-1 flex-col gap-px bg-seam'>
            <PageBar title={t('title')} description={t('description')} />
            <SubBar>
                <nav className='flex items-stretch gap-px bg-seam' aria-label={t('sortAria')}>
                    {EXPLORE_SORTS.map((item) => (
                        <CellButton key={item} asChild>
                            <Link href={`?${SORT_PARAM}=${item}`} aria-current={item === sort ? 'page' : undefined}>
                                {t(item)}
                            </Link>
                        </CellButton>
                    ))}
                </nav>
            </SubBar>
            <PublicTripGrid trips={trips.items} emptyLabel={tEmpty('trip')} />
            <PaginationCells
                page={trips.page}
                pageCount={trips.pageCount}
                buildHref={(nextPage) => `?${SORT_PARAM}=${sort}&${PAGE_PARAM}=${nextPage}`}
            />
            <div aria-hidden className='min-h-0 flex-1 bg-background' />
        </div>
    )
}
