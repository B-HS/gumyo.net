import type { FC } from 'react'
import { ThemeCycle } from '@features/blog/site-header/theme-cycle.client'
import { SiteNav } from '@features/site-header/site-nav.client'
import { ARTICLE_LIST_PATH } from '@shared/blog/constants/article-path'
import { LOG_PATH } from '@shared/blog/constants/log-path'
import { BRAND_LABEL } from '@shared/blog/constants/owner'
import { BrandLink } from '@shared/ui/brand-link'
import { SiteHeader } from '@shared/ui/site-header'
import { AccountCell } from '@widgets/blog/site-header/account-cell.client'
import { WriteCell } from '@widgets/blog/site-header/write-cell.client'

const NAV_ITEMS = [
    { label: '글', href: ARTICLE_LIST_PATH, shouldMatchPrefix: true },
    { label: '로그', href: LOG_PATH, shouldMatchPrefix: true },
] as const

export const BlogSiteHeader: FC = () => (
    <SiteHeader
        brand={<BrandLink name={BRAND_LABEL} />}
        end={
            <>
                <WriteCell />
                <ThemeCycle />
                <AccountCell />
            </>
        }>
        <SiteNav label='사이트 메뉴' items={NAV_ITEMS} />
    </SiteHeader>
)
