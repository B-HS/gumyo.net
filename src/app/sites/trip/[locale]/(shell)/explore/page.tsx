import type { FC } from 'react'
import { getLocale, getTranslations } from 'next-intl/server'
import { exploreSearchSchema } from '@entities/trip/community/community.validate'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { EXPLORE_PATH } from '@shared/trip/constants/route'
import { ExploreList } from '@widgets/trip/community/explore-list'

type ExplorePageProps = Pick<PageProps<'/sites/trip/[locale]/explore'>, 'searchParams'>

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.explore')
    return createPageMetadata('trip', { locale: await getLocale(), path: EXPLORE_PATH, title: t('title'), description: t('description') })
}

const ExplorePage: FC<ExplorePageProps> = async ({ searchParams }) => {
    const { sort, page } = exploreSearchSchema.parse(await searchParams)

    return <ExploreList sort={sort} page={page} />
}

export default ExplorePage
