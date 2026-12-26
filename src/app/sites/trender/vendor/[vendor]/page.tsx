import { HydrationBoundary } from '@tanstack/react-query'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getArticleListState } from '@entities/trender/article/article'
import { loadScreenData } from '@entities/trender/load-screen-data'
import { ArticleConditionBar } from '@features/trender/article-filter-bar/article-condition-bar'
import { ArticleFilterBar } from '@features/trender/article-filter-bar/article-filter-bar.client'
import { isVendor, VENDOR_LABEL } from '@shared/trender/constants/vendor'
import { createArticleHref, parseArticleSearch } from '@shared/trender/lib/article-search'
import { ArticleList } from '@widgets/trender/article-list/article-list.client'
import { ListFrame } from '@widgets/trender/list-frame/list-frame'
import { ScreenLoadError } from '@widgets/trender/screen-load-error/screen-load-error.client'
import { VendorFrame } from '@widgets/trender/vendor-frame/vendor-frame'

type VendorPageProps = PageProps<'/sites/trender/vendor/[vendor]'>

const readVendor = async (params: VendorPageProps['params']) => {
    const { vendor } = await params
    return isVendor(vendor) ? vendor : notFound()
}

export const generateMetadata = async ({ params }: VendorPageProps): Promise<Metadata> => ({ title: VENDOR_LABEL[await readVendor(params)] })

const VendorPage: FC<VendorPageProps> = async ({ params, searchParams }) => {
    const vendor = await readVendor(params)
    const { period, q } = parseArticleSearch(await searchParams)
    const search = { period, q }
    const filter = { vendor, ...search }
    const path = `/vendor/${vendor}`
    const hasConditions = createArticleHref(path, search) !== path
    const result = await loadScreenData(() => getArticleListState(filter))

    return (
        <VendorFrame title={VENDOR_LABEL[vendor]} refreshTarget={{ type: 'articles' }}>
            <ListFrame
                filters={
                    <>
                        <ArticleFilterBar path={path} search={search} hasLang={false} />
                        <ArticleConditionBar path={path} search={search} />
                    </>
                }>
                {result.success ? (
                    <HydrationBoundary state={result.data}>
                        <ArticleList filter={filter} resetHref={hasConditions ? path : undefined} />
                    </HydrationBoundary>
                ) : (
                    <ScreenLoadError subject='article' status={result.error.status} details={result.error.details} />
                )}
            </ListFrame>
        </VendorFrame>
    )
}

export default VendorPage
