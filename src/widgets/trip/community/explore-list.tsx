import { Compass } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import type { FC } from 'react'
import { findPublicTripPage } from '@entities/trip/trip/trip-explore.repository'
import { PageFrame } from '@features/app-shell/page-frame'
import { PublicTripGrid } from '@features/trip/community/public-trip-grid'
import { Link } from '@shared/i18n/navigation'
import { EXPLORE_SORTS, PAGE_PARAM, SORT_PARAM, type ExploreSort } from '@shared/trip/constants/community'
import { EXPLORE_PATH } from '@shared/trip/constants/route'
import { BarLinkGroup } from '@shared/ui/bar-link-group'
import { FilterBar } from '@shared/ui/filter-bar'
import { PageNav } from '@shared/ui/page-nav'

export type ExploreListProps = { sort: ExploreSort; page: number }

const PAGE_LABEL = '{page}'

const getExploreHref = (sort: ExploreSort, page?: number) =>
    `${EXPLORE_PATH}?${SORT_PARAM}=${sort}${page === undefined ? '' : `&${PAGE_PARAM}=${page}`}`

export const ExploreList: FC<ExploreListProps> = async ({ sort, page }) => {
    const [t, trips] = await Promise.all([getTranslations('community'), findPublicTripPage({ sort, page })])

    return (
        <PageFrame
            title={t('explore.title')}
            description={t('explore.description')}
            scrollKey={`${sort}-${trips.page}`}
            toolbar={
                <FilterBar className='print:hidden'>
                    <BarLinkGroup
                        label={t('explore.sortAria')}
                        value={sort}
                        items={EXPLORE_SORTS.map((value) => ({ value, label: t(`explore.${value}`), href: getExploreHref(value) }))}
                        linkComponent={Link}
                    />
                </FilterBar>
            }
            bottom={
                trips.total === 0 ? null : (
                    <PageNav
                        page={trips.page}
                        totalPages={trips.pageCount}
                        getHref={(targetPage) => getExploreHref(sort, targetPage)}
                        linkComponent={Link}
                        leading={<p className='min-w-0 truncate text-2xs text-muted-foreground'>{t('board.total', { count: trips.total })}</p>}
                        labels={{
                            nav: t('pagination.aria'),
                            previous: t('pagination.prev'),
                            previousShort: t('pagination.prev'),
                            next: t('pagination.next'),
                            nextShort: t('pagination.next'),
                            page: PAGE_LABEL,
                        }}
                    />
                )
            }>
            <PublicTripGrid
                trips={trips.items}
                label={t('explore.title')}
                headingTag='h2'
                empty={{ size: 'page', title: t('empty.trip'), description: t('explore.emptyDescription'), icon: <Compass /> }}
            />
        </PageFrame>
    )
}
